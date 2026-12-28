#!/usr/bin/env node
import { readFileSync, existsSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { findEmptySourceFiles, paymentGateHasSlot } from "./lib/guard-checks.mjs";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");

function fail(msg) {
  console.error("deploy-guard:", msg);
  process.exit(1);
}

function read(rel) {
  const p = join(root, rel);
  if (!existsSync(p)) fail(`missing ${rel}`);
  return readFileSync(p, "utf8");
}

const stack = spawnSync(process.execPath, [join(root, "scripts/verify-stack.mjs")], { stdio: "inherit" });
if (stack.status !== 0) process.exit(stack.status ?? 1);

// Regression guard for the 2026-10-07 incident (c704322): empty source files silently
// dropped pay boxes from 11 paid pages. Any 0-byte or whitespace-only source is fatal.
const emptySources = findEmptySourceFiles(root);
if (emptySources.length) {
  fail(`empty or whitespace-only source file(s), refusing to ship: ${emptySources.join(", ")}`);
}
if (!paymentGateHasSlot(read("src/components/PaymentGate.astro"))) {
  fail('src/components/PaymentGate.astro must contain "<slot" or the wrapped ServicePaymentBox disappears');
}

// 28.12.2026: an edit deleted a function header in worker.ts. The build passed and the endpoint answered 500 on the
// live site. Type errors in the worker stop the deploy.
const tsc = spawnSync(process.execPath, [join(root, "node_modules/typescript/bin/tsc"), "--noEmit", "-p", root, "--pretty", "false"], { encoding: "utf8" });
const typeErrors = `${tsc.stdout || ""}`.split("\n").filter((l) => /^src[\\/]worker\.ts.*error TS/.test(l));
if (tsc.error || typeErrors.length) fail(`worker.ts has type errors:\n${tsc.error ? tsc.error.message : typeErrors.join("\n")}`);

const header = read("src/components/Header.astro");
if (/ניהול CRM|Backoffice/.test(header)) fail("public Header still links CRM Backoffice");
if (/NASA/.test(header)) fail("NASA must not appear in public Header");
// Role buttons open the services portal instead of long dropdown menus.
if (!header.includes("openServicesModal")) fail("Header role buttons must open the services portal");
if (!read("src/layouts/BaseLayout.astro").includes("<ServicesPortalModal")) fail("BaseLayout must render ServicesPortalModal");

const nav = read("src/consts.ts");
if (!nav.includes('label: "המחלקה המשפטית"') && !nav.includes('label: "כלים והסדרת הסכמים מסחריים"') && !nav.includes('label: "כלים משפטיים והגנה"') && !nav.includes('label: "חוזים, זכויות ותביעות"') && !nav.includes('label: "עזרה משפטית בלי עורך דין"')) fail("Legal Department must be a top-level NAV_LINKS item");

const footer = read("src/components/Footer.astro");
// Command 12.11, stage 4.5 (Oded): the footer no longer links to the admin login. Admin is reached at /admin/login directly.
if (footer.includes("/admin/login") || footer.includes(">MAN<")) {
  fail("Footer must not link to /admin/login (command 12.11, stage 4.5)");
}

const adminLogin = read("src/lib/cv-polish-html.ts");
if (adminLogin.includes("Op2026!!")) {
  fail("admin login page must not display the access code");
}

if (!existsSync(join(root, "src/components/MatchComparisonTable.astro"))) {
  fail("MatchComparisonTable.astro must remain (filename is load-bearing)");
}
for (const page of ["src/pages/services/match.astro", "src/pages/services/match-employer.astro"]) {
  const src = read(page);
  if (src.includes("MatchComparisonTable")) {
    fail(`${page} must not remount MatchComparisonTable after MATCH simplify`);
  }
}

const matchHub = read("src/pages/services/match.astro");
if (!matchHub.includes("MatchLiveFeed") && !matchHub.includes("MatchSystemDemo")) {
  fail("MATCH hub must mount MatchLiveFeed or MatchSystemDemo");
}

// Prices live in src/config/prices.ts (X4 stage 9); service-prices.ts reads them by id.
const prices = read("src/config/prices.ts");
const catalog = read("src/lib/service-prices.ts");
if (!/\bmatch_candidate: 35,/.test(prices) || !catalog.includes('serviceId: "match_candidate", labelHe: "MATCH — מחפש עבודה", amountIls: PRICES.match_candidate')) {
  fail("MATCH candidate default price must be 35");
}
if (!/\bmatch_employer: 50,/.test(prices) || !catalog.includes('serviceId: "match_employer", labelHe: "MATCH — מעסיק (חשבונית)", amountIls: PRICES.match_employer')) {
  fail("MATCH employer default price must be 50");
}

const matchTable = read("src/components/MatchComparisonTable.astro");
if (/database_counts|נקודות מכירה מאומת/.test(matchTable)) {
  fail("MATCH comparison must not cite a frozen sales-points count");
}

const engine = read("src/lib/match-engine.ts");
if (/goready_verified/.test(engine)) fail("MATCH engine still scores GoReady — isolation broken");

const conversion = read("src/lib/conversion-architecture.ts");
if (!conversion.includes('slug: "goready"') || !conversion.includes("offers: []")) {
  fail("GoReady must remain a MATCH-isolated conversion node");
}

const joinModal = read("src/components/JoinDatabaseModal.astro");
if (joinModal.includes("fixed bottom-6 right-6") || joinModal.includes("paypal.Buttons") || joinModal.includes("combinations * 8")) {
  fail("JoinDatabaseModal must stay a free listing form (no floating 8-shekel PayPal join)");
}

const wrangler = read("wrangler.jsonc");
if (!wrangler.includes('"/driver-shield/letter/*"')) {
  fail("run_worker_first must include /driver-shield/letter/* or letter pages 404 as static");
}
if (wrangler.includes("test -f dist/index.html")) {
  fail("wrangler build must always run npm run build (stale dist shipped charcoal CSS)");
}

const globalCss = read("src/styles/global.css");
// Palette (Oded, 19.12.2026, replaces 14.11/21.11): the exit-sign blue #1F5FBF leaves the site; primary dark olive
// #3F4A28, field accent terracotta #B5533C, legal accent olive #5B6B3A, cream #FFFBF4, neutral base #F2F1EE / #FCFCFA,
// ink #222120. Never navy #12294B, the light-blue background #F3F7FC, or gold (CLAUDE.md rule 3).
if (
  !globalCss.includes("#3F4A28") ||
  !globalCss.includes("#5B6B3A") ||
  !globalCss.includes("#222120") ||
  /#1F5FBF|#12294B|#F3F7FC/i.test(globalCss)
) {
  fail("global.css must reflect the approved palette (19.12.2026): #3F4A28, #5B6B3A, #222120; no sign blue #1F5FBF, navy #12294B or light blue #F3F7FC");
}
// One hue per service family (approved 21.11.2026), loaded on every page through BaseLayout.
// Unified primary across all service families: dark olive #3F4A28 (19.12.2026, replaces the 08.12 logo blue).
const pilotTheme = read("src/styles/pilot-theme.css");
const FAMILY_HUES = { legal: "#3F4A28", documents: "#3F4A28", cv: "#3F4A28", timing: "#3F4A28", database: "#3F4A28", article: "#3F4A28" };
for (const [fam, hue] of Object.entries(FAMILY_HUES)) {
  if (!new RegExp(`\\[data-pilot-family="${fam}"\\][^}]*--fam:\\s*${hue}`, "i").test(pilotTheme)) {
    fail(`pilot-theme.css must keep the approved ${fam} family hue ${hue}`);
  }
}
if (!read("src/layouts/BaseLayout.astro").includes('import "../styles/pilot-theme.css"')) {
  fail("BaseLayout must import styles/pilot-theme.css (family hues)");
}

if (existsSync(join(root, "src/components/ArabicGoReadyNote.astro"))) {
  fail("ArabicGoReadyNote must stay deleted; each service has its own /ar/ page");
}

const goreadyOnlySentence = "אין דפי /ar/ מאושרים לשאר השירותים המשפטיים";
const legalHePages = [
  ["src/pages/services/contract-construction.astro", "/ar/services/contract-construction/"],
  ["src/pages/services/small-claim-filing.astro", "/ar/services/small-claim-filing/"],
  ["src/pages/services/statement-of-defense.astro", "/ar/services/statement-of-defense/"],
  ["src/pages/services/employer-claim.astro", "/ar/services/employer-claim/"],
  ["src/pages/services/driver-shield.astro", "/ar/services/driver-shield/"],
  ["src/pages/services/before-you-sign.astro", "/ar/services/before-you-sign/"],
  ["src/pages/services/cv.astro", "/ar/services/cv-polish/"],
];
for (const [page, arHref] of legalHePages) {
  const src = read(page);
  if (src.includes(goreadyOnlySentence) || src.includes("ArabicGoReadyNote")) {
    fail(`${page} still points other services at GoReady Arabic`);
  }
  if (!src.includes(arHref)) fail(`${page} must link ${arHref}`);
  if (/href=["']\/ar\/goready\/?["']/.test(src)) {
    fail(`${page} must not link /ar/goready/`);
  }
}

const goreadyHe = read("src/pages/goready.astro");
const headerSrc = read("src/components/Header.astro");
if (!existsSync(join(root, "src/pages/ar/goready.astro")) || !headerSrc.includes('"/goready"')) {
  fail("GoReady Hebrew page keeps Arabic header link to /ar/goready/");
}
if (goreadyHe.includes("<ArabicServiceCta")) {
  fail("GoReady must not duplicate العربية link in page body (header only)");
}

const slaCopy = read("src/lib/sla.ts");
if (!slaCopy.includes("הפקה אוטומטית אחרי אימות התשלום") || !slaCopy.includes("שליחה למייל") || slaCopy.includes("2 ימי עסקים")) {
  fail("shared SLA copy must reflect automated generation after payment and email delivery (no 2 business days promise)");
}
const bys = read("src/pages/services/before-you-sign.astro");
if (bys.includes("מענה תוך יום עסקים") || bys.includes("גישה מיידית לדו")) {
  fail("before-you-sign must not promise one business day or instant report");
}

const processSteps = read("src/components/ProcessSteps.astro");
if (!processSteps.includes("bg-white") || !processSteps.includes("process-steps")) {
  fail("ProcessSteps must sit on a white card so navy 01/02/03 markers are not orphaned on dark pages");
}
if (!processSteps.includes("data-process-jump")) {
  fail("ProcessSteps jump must keep data-process-jump for login gating");
}
if (!processSteps.includes("HashScroll")) {
  fail("ProcessSteps must keep HashScroll for same-hash form jumps");
}

// Post-build assertions. Fresh dist/ build must exist and pass verification.
if (!existsSync(join(root, "dist"))) {
  fail("dist/ directory is missing or not built - run `npm run build` before deploy-guard");
}

const dist = spawnSync(process.execPath, [join(root, "scripts/verify-dist.mjs")], { stdio: "inherit" });
if (dist.status !== 0) process.exit(dist.status ?? 1);

// Decisions that must never be lost again (27.12.2026).
const locked = spawnSync(process.execPath, [join(root, "scripts/locked-features.mjs")], { stdio: "inherit" });
if (locked.status !== 0) process.exit(locked.status ?? 1);

const seo = spawnSync(process.execPath, [join(root, "scripts/pre-deploy-seo-check.mjs")], { stdio: "inherit" });
if (seo.status !== 0) process.exit(seo.status ?? 1);

// Hallmark Overflow Guard: verify no button text clipping across responsive viewports
const overflow = spawnSync(process.execPath, [join(root, "scripts/hallmark-button-overflow-guard.mjs")], { stdio: "inherit" });
if (overflow.status !== 0) process.exit(overflow.status ?? 1);

console.log("deploy-guard: ok");
