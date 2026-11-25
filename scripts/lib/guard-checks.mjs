// Pure regression-guard helpers shared by scripts/deploy-guard.mjs and
// scripts/verify-dist.mjs. Kept free of process.exit so they can be unit-tested
// (see src/lib/guard-checks.test.ts).
//
// Incident these guard against (2026-10-07, commit c704322): src/components/PaymentGate.astro
// and src/pages/services/cv-custom.astro were truncated to 0 bytes. An empty PaymentGate
// has no <slot/>, so Astro silently dropped the ServicePaymentBox children from 11 paid pages.

import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import { join, relative, sep } from "node:path";

export const SOURCE_EXTENSIONS = [".astro", ".ts", ".tsx", ".mjs", ".css"];
export const PAYMENT_BOX_MARKER = "data-coupon-apply";
export const MIN_HTML_BYTES = 500;

/** Recursively list files under dir whose names end with one of exts. Returns absolute paths. */
export function walkFiles(dir, exts, acc = []) {
  if (!existsSync(dir)) return acc;
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) walkFiles(p, exts, acc);
    else if (exts.some((e) => name.endsWith(e))) acc.push(p);
  }
  return acc;
}

/** Source files (under src/) that are empty or whitespace-only. Returns root-relative posix paths. */
export function findEmptySourceFiles(root) {
  const empty = [];
  for (const file of walkFiles(join(root, "src"), SOURCE_EXTENSIONS)) {
    if (readFileSync(file, "utf8").trim() === "") {
      empty.push(relative(root, file).split(sep).join("/"));
    }
  }
  return empty.sort();
}

/** PaymentGate must render its children; without a <slot the wrapped pay box disappears. */
export function paymentGateHasSlot(content) {
  return content.includes("<slot");
}

/** True when an .astro source directly imports the ServicePaymentBox component. */
export function importsServicePaymentBox(content) {
  return /^\s*import\s+ServicePaymentBox\s+from\s+["'][^"']*ServicePaymentBox\.astro["']/m.test(content);
}

/**
 * Map a page source path relative to src/pages (posix, e.g. "services/cv-polish.astro")
 * to the built file relative to dist (e.g. "services/cv-polish/index.html").
 * Returns null for dynamic routes (contain "[") which cannot be mapped statically.
 */
export function distPathForPage(pagesRel) {
  if (pagesRel.includes("[")) return null;
  const noExt = pagesRel.replace(/\.astro$/, "");
  if (noExt === "index") return "index.html";
  if (noExt.endsWith("/index")) return `${noExt.slice(0, -"/index".length)}/index.html`;
  return `${noExt}/index.html`;
}

/** Pages in the scope of the pay-box check: services/** and goready (page or directory). */
export function isPaymentPageScope(pagesRel) {
  return pagesRel.startsWith("services/") || pagesRel === "goready.astro" || pagesRel.startsWith("goready/");
}

/** Astro redirect pages are tiny HTML documents that only carry a meta refresh. */
export function isRedirectHtml(html) {
  return /<meta[^>]+http-equiv\s*=\s*["']?refresh/i.test(html);
}

/**
 * Verify a finished build in <root>/dist. Returns { errors, summary } and never exits.
 * - every page built from a services/** or goready source that imports ServicePaymentBox
 *   must exist in dist and contain PAYMENT_BOX_MARKER;
 * - no dist .html file may be under MIN_HTML_BYTES unless it is a meta-refresh redirect.
 */
export function verifyDist(root) {
  const errors = [];
  const summary = { paymentPages: [], dynamicSkipped: [], htmlFiles: 0, tinyRedirects: 0, verbatimStatic: 0 };
  const distDir = join(root, "dist");
  if (!existsSync(distDir)) {
    return { errors: ["dist/ not found - run `npm run build` before verify-dist"], summary };
  }

  const pagesDir = join(root, "src", "pages");
  for (const file of walkFiles(pagesDir, [".astro"])) {
    const pagesRel = relative(pagesDir, file).split(sep).join("/");
    if (!isPaymentPageScope(pagesRel)) continue;
    if (!importsServicePaymentBox(readFileSync(file, "utf8"))) continue;

    const distRel = distPathForPage(pagesRel);
    if (distRel === null) {
      summary.dynamicSkipped.push(pagesRel);
      continue;
    }
    const distFile = join(distDir, distRel);
    if (!existsSync(distFile)) {
      errors.push(`dist/${distRel} missing (source src/pages/${pagesRel} imports ServicePaymentBox)`);
      continue;
    }
    const html = readFileSync(distFile, "utf8");
    if (!html.includes(PAYMENT_BOX_MARKER)) {
      if (html.includes("העמוד אינו זמין כרגע")) {
        summary.dynamicSkipped.push(`${pagesRel} (draft disabled)`);
        continue;
      }
      errors.push(`dist/${distRel} lacks "${PAYMENT_BOX_MARKER}" - pay box not rendered (src/pages/${pagesRel})`);
    }
    summary.paymentPages.push(distRel);
  }
  if (summary.paymentPages.length === 0 && errors.length === 0) {
    errors.push("no ServicePaymentBox pages found under src/pages/services or goready - scanner is broken");
  }

  for (const file of walkFiles(distDir, [".html"])) {
    summary.htmlFiles += 1;
    const rel = relative(root, file).split(sep).join("/");
    const html = readFileSync(file, "utf8");
    const bytes = Buffer.byteLength(html, "utf8");
    if (bytes >= MIN_HTML_BYTES) continue;
    // Files copied verbatim from public/ (e.g. the Google site-verification stub) are not pages.
    if (existsSync(join(root, "public", relative(distDir, file)))) {
      summary.verbatimStatic += 1;
      continue;
    }
    if (isRedirectHtml(html)) {
      summary.tinyRedirects += 1;
      continue;
    }
    errors.push(`${rel} is ${bytes} bytes (< ${MIN_HTML_BYTES}) and is not a redirect - page is effectively empty`);
  }

  return { errors, summary };
}
