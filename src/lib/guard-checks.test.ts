// Regression guards for the 2026-10-07 incident (commit c704322): empty source files
// silently removed the ServicePaymentBox from 11 paid pages. Logic lives in
// scripts/lib/guard-checks.mjs; these tests exercise it on temporary fixture trees.
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import {
  distPathForPage,
  findEmptySourceFiles,
  importsServicePaymentBox,
  isRedirectHtml,
  paymentGateHasSlot,
  verifyDist,
} from "../../scripts/lib/guard-checks.mjs";

function assert(cond: unknown, message: string) {
  if (!cond) throw new Error(message);
}

function write(root: string, rel: string, content: string) {
  const p = join(root, rel);
  mkdirSync(dirname(p), { recursive: true });
  writeFileSync(p, content);
}

const PAY_IMPORT = `---\nimport ServicePaymentBox from "../../components/ServicePaymentBox.astro";\n---\n`;
const PAGE_BODY = "<html><body>" + "x".repeat(600) + "</body></html>";
const PAY_PAGE = "<html><body><div data-coupon-apply>" + "x".repeat(600) + "</div></body></html>";
const REDIRECT = '<!doctype html><meta http-equiv="refresh" content="0;url=/services/">';

// --- empty / whitespace-only source detection ---
{
  const root = mkdtempSync(join(tmpdir(), "guard-empty-"));
  try {
    write(root, "src/components/Ok.astro", "<div>ok</div>");
    write(root, "src/components/Blank.astro", "");
    write(root, "src/lib/spaces.ts", " \n\t\n");
    write(root, "src/lib/notes.md", ""); // not a source extension, ignored
    write(root, "src/styles/a.css", "body{}");
    const empty = findEmptySourceFiles(root);
    assert(empty.length === 2, `expected 2 empty sources, got ${JSON.stringify(empty)}`);
    assert(empty.includes("src/components/Blank.astro"), "0-byte .astro detected");
    assert(empty.includes("src/lib/spaces.ts"), "whitespace-only .ts detected");
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
}

// --- PaymentGate must render its slot ---
assert(paymentGateHasSlot("<div><slot /></div>"), "<slot /> accepted");
assert(paymentGateHasSlot('<slot name="x" />'), "named slot accepted");
assert(!paymentGateHasSlot(""), "empty PaymentGate rejected");
assert(!paymentGateHasSlot("<div>no children</div>"), "slotless PaymentGate rejected");

// --- import detection and dist mapping ---
assert(importsServicePaymentBox(PAY_IMPORT), "ServicePaymentBox import detected");
assert(!importsServicePaymentBox('import PaymentGate from "../../components/PaymentGate.astro";'), "other import ignored");
assert(distPathForPage("services/cv-polish.astro") === "services/cv-polish/index.html", "service page mapping");
assert(distPathForPage("services/legal-tech/index.astro") === "services/legal-tech/index.html", "index mapping");
assert(distPathForPage("goready.astro") === "goready/index.html", "goready mapping");
assert(distPathForPage("services/[slug].astro") === null, "dynamic route skipped");
assert(isRedirectHtml(REDIRECT), "meta refresh is a redirect");
assert(!isRedirectHtml(PAGE_BODY), "normal page is not a redirect");

// --- dist verification on a fixture tree ---
function fixture(opts: { payMarker: boolean; tinyPage?: boolean; omitDist?: boolean }) {
  const root = mkdtempSync(join(tmpdir(), "guard-dist-"));
  write(root, "src/pages/services/cv-polish.astro", PAY_IMPORT + "<main />");
  write(root, "src/pages/goready.astro", PAY_IMPORT + "<main />");
  write(root, "src/pages/services/plain.astro", "<main />");
  write(root, "src/pages/services/[slug].astro", PAY_IMPORT + "<main />");
  write(root, "src/pages/about.astro", PAY_IMPORT + "<main />"); // out of scope
  write(root, "dist/index.html", PAGE_BODY);
  write(root, "dist/about/index.html", PAGE_BODY);
  write(root, "dist/services/old/index.html", REDIRECT);
  // Verification stub copied verbatim from public/ is legitimately tiny.
  write(root, "public/verify123.html", "google-site-verification: verify123.html");
  write(root, "dist/verify123.html", "google-site-verification: verify123.html");
  if (!opts.omitDist) {
    write(root, "dist/services/cv-polish/index.html", opts.payMarker ? PAY_PAGE : PAGE_BODY);
    write(root, "dist/goready/index.html", opts.payMarker ? PAY_PAGE : PAGE_BODY);
  }
  if (opts.tinyPage) write(root, "dist/services/empty/index.html", "<html></html>");
  return root;
}

{
  const root = fixture({ payMarker: true });
  try {
    const { errors, summary } = verifyDist(root);
    assert(errors.length === 0, `healthy build passes, got ${JSON.stringify(errors)}`);
    assert(summary.paymentPages.length === 2, `two pay pages checked, got ${summary.paymentPages.length}`);
    assert(summary.dynamicSkipped.includes("services/[slug].astro"), "dynamic route reported as skipped");
    assert(summary.tinyRedirects === 1, "meta-refresh redirect allowed");
    assert(summary.verbatimStatic === 1, "tiny public/ stub allowed");
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
}

{
  const root = fixture({ payMarker: false });
  try {
    const { errors } = verifyDist(root);
    assert(errors.some((e) => e.includes("data-coupon-apply")), `missing marker is reported, got ${JSON.stringify(errors)}`);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
}

{
  const root = fixture({ payMarker: true, omitDist: true });
  try {
    const { errors } = verifyDist(root);
    assert(errors.some((e) => e.includes("dist/services/cv-polish/index.html missing")), "missing built page reported");
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
}

{
  const root = fixture({ payMarker: true, tinyPage: true });
  try {
    const { errors } = verifyDist(root);
    assert(errors.some((e) => e.includes("services/empty/index.html")), "tiny non-redirect page reported");
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
}

{
  const root = mkdtempSync(join(tmpdir(), "guard-nodist-"));
  try {
    const { errors } = verifyDist(root);
    assert(errors.length === 1 && errors[0].includes("dist/ not found"), "missing dist/ is an error");
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
}
