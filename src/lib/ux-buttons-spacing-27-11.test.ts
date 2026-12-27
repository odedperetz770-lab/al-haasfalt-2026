// 27.11.2026: one action-button system and the spacing fixes from the UX pass. Source-level guards;
// the before/after measurements are in docs/audit-2026-11-26/ux-measure-*.json.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";

const root = join(import.meta.dirname, "..", "..");
const read = (p: string) => readFileSync(join(root, p), "utf8");
const css = read("src/styles/global.css");
const block = css.slice(css.indexOf("one action-button system across the site"));

test("buttons: one size, type and radius for every main action button", () => {
  assert.ok(block.length > 100, "block present");
  for (const rule of ["min-height: 48px !important;", "font-size: 16px !important;", "font-weight: 700 !important;", "border-radius: 12px !important;", "font-size: 15px !important;"]) {
    assert.ok(block.includes(rule), rule);
  }
  // covers the CTA families that used to differ, and leaves chips, tabs and option cards alone
  for (const cls of [".btn-lift", ".btn-submit", ".hp-btn", ".doc-entry-cta", ".svc-start", ".svc-cta-pill", ".sf-submit", ".min-h-12"]) assert.ok(block.includes(cls), cls);
  for (const not of [":not(.cf-cat-card)", ":not(.cv-tab-btn)", ":not(.home-tool-pill)", ':not([role="tab"])']) assert.ok(block.includes(not), not);
  assert.ok(!/\.min-h-11[,)]/.test(block), "filter chips (min-h-11) are not resized");
});

test("buttons: one hover (mouse only) and one press, none under reduced motion", () => {
  assert.match(block, /@media \(hover: hover\) and \(pointer: fine\) \{[\s\S]{0,700}:hover \{\s*transform: translateY\(-3px\) !important;/);
  assert.match(block, /:active \{\s*transform: translateY\(0\) scale\(0\.98\) !important;/);
  assert.match(block, /@media \(prefers-reduced-motion: reduce\) \{[\s\S]{0,900}html #main-content[\s\S]{0,700}transform: none !important;\s*\}/);
  assert.ok(block.includes("html.ah-stop-motion #main-content"), "site stop-motion switch also stops the lift");
});

test("buttons: compact actions share 44px and one radius", () => {
  assert.match(block, /#main-content :is\(\.share-btn, \[data-strip-pause\], \[data-strip-compare\]\) \{\s*min-height: 44px !important;\s*border-radius: 12px !important;/);
});

test("spacing: bordered card sections keep their own padding instead of the 40px page-band rule", () => {
  const parts = css.match(/:not\(\.compact-block\):not\(\[class\*="rounded-"\]\)/g) || [];
  assert.equal(parts.length, 8, "all selector parts of the page-band rules (incl. the last-block rule) skip rounded cards");
});

test("spacing: lecture page, related articles and the services hub drop doubled padding", () => {
  // 13.12.2026: the lecture page was rebuilt (lecture-command-v4) with its own section spacing.
  const lec = read("src/pages/services/lectures.astro");
  assert.ok(lec.includes('class="lp"'));
  assert.ok(!lec.includes("py-8 sm:py-12"));
  assert.ok(read("src/components/RelatedArticles.astro").includes('class="compact-block mt-6 sm:mt-8 pt-6 pb-2 border-t'));
  assert.ok(read("src/pages/services/index.astro").includes('<div class="mt-4 sm:mt-6">'));
});
