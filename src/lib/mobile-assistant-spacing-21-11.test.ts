// 21.11.2026: phone spacing on CV / before-you-sign / right-timing, the "העוזר החכם" launcher, and no old
// "from 5 ₪" promise in the documents menu strip. Source-level guards; the browser measurements are in the round's package.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";

const root = join(import.meta.dirname, "..", "..");
const read = (p: string) => readFileSync(join(root, p), "utf8");

test("spacing: only the three pages carry data-mobile-tight on their family wrapper", () => {
  assert.ok(read("src/pages/services/cv.astro").includes('data-pilot-family="cv" data-mobile-tight>'));
  assert.ok(read("src/pages/services/before-you-sign.astro").includes('data-pilot-family="legal" data-mobile-tight>'));
  assert.ok(read("src/pages/services/right-timing.astro").includes('data-pilot-family="timing" data-mobile-tight>'));
});

test("spacing: on phones every pilot family wrapper ends with 16px (no bar-sized reserve); desktop rule unchanged", () => {
  // 27.11.2026: the 151px bar reserve was applied to every [data-pilot-family] page except the three data-mobile-tight ones, and
  // read as a ~300px empty band before the byline row. The footer clears the fixed bar, so the wrapper itself ends with 16px.
  const css = read("src/styles/pilot-theme.css");
  assert.match(css, /border-top: 4px solid var\(--fam\);[\s\S]{0,400}padding-bottom: 16px;\s*\}/);
  assert.ok(!css.includes("padding-bottom: calc(var(--mobile-bar-h, 56px) + 5.5rem);"), "the bar-sized reserve is gone");
  assert.match(css, /@media \(min-width: 768px\) \{[\s\S]{0,400}\[data-pilot-family\] \{ padding-bottom: 1\.5rem; \}/);
  assert.match(css, /@media \(max-width: 639px\) \{[\s\S]{0,200}\[data-pilot-family\] section\.pilot-strip-wrap\[data-pilot-strip\] \{ padding-top: 10px !important; padding-bottom: 10px !important; \}/);
  // the broad section rule itself is not touched
  assert.ok(read("src/styles/global.css").includes(":is(section, .section, .container):not(.compact-block)"));
});

test("spacing: in the active flow on a phone (footer hidden) the bar clearance is kept once, after the last content", () => {
  const css = read("src/styles/pilot-theme.css");
  // 27.11.2026: room for the floating a11y/assistant buttons + cookie banner (the bottom bar itself is hidden in focus mode).
  assert.ok(css.includes("html.svc-focus:has([data-pilot-family]) body { padding-bottom: calc(var(--mobile-float-bottom, 0px) + 80px); }"));
  // ServiceStartShell hides the footer in focus mode on phones; the FAQ bar renders after #main-content
  assert.ok(read("src/components/ServiceStartShell.astro").includes("html.svc-focus footer,"));
  const layout = read("src/layouts/BaseLayout.astro");
  assert.ok(layout.indexOf("<ServiceFaqBar") > 0 && layout.indexOf("<ServiceFaqBar") < layout.indexOf("<ShareBar"));
});

test("spacing: the CV shell collapses only in the intro state, only on phones; the element stays", () => {
  const cv = read("src/pages/services/cv.astro");
  const m = cv.match(/@media \(max-width: 639px\) \{([\s\S]*?)\n  \}/);
  assert.ok(m, "phone block");
  assert.ok(m[1].includes('section[data-svc-shell][data-state="intro"]') && m[1].includes("padding-top: 0 !important; padding-bottom: 0 !important;"));
  assert.ok(!m[1].includes("display: none") && !m[1].includes('data-state="started"'), "never hides the shell or the started flow");
  assert.ok(cv.includes("<ServiceStartShell"), "shell still rendered");
  assert.ok(cv.includes('<div class="mt-8 cv-strip-gap">'));
  assert.ok(m[1].includes(".cv-strip-gap { margin-top: 24px; }"));
});

test("assistant: one pill named 'העוזר החכם', no standalone X, no hiding on the home page", () => {
  const w = read("src/components/LegalConciergeWidget.astro");
  assert.ok(!w.includes('id="legal-concierge-dismiss"'), "standalone X removed");
  assert.ok(/<span class="concierge-label[^"]*">העוזר החכם<\/span>/.test(w), "accessible/visible name");
  assert.ok(/id="legal-concierge-trigger"[\s\S]{0,60}class="[^"]*min-h-\[48px\][^"]*min-w-\[48px\]/.test(w));
  assert.ok(!/const isHiddenOnMobile =\s*currentPath === "\/" \|\|/.test(w), "home not in the phone-hide list");
  assert.ok(!w.includes('const shouldHideMobile = p === "/" ||'), "home not in the client-side hide list");
  const css = read("src/styles/pilot-theme.css");
  assert.ok(!css.includes("#legal-concierge-trigger { width: 48px"), "round 48px icon rule removed");
  assert.ok(!css.includes("#legal-concierge-dismiss"));
});

test("assistant: an old concierge_dismissed value no longer hides the launcher", () => {
  const w = read("src/components/LegalConciergeWidget.astro");
  assert.ok(w.includes('sessionStorage.removeItem("concierge_dismissed")'));
  assert.ok(!w.includes('sessionStorage.getItem("concierge_dismissed")'));
  assert.ok(!w.includes('sessionStorage.setItem("concierge_dismissed"'));
});

test("assistant: close inside the panel header, 48x48, spaced from the title; user close returns focus to the launcher", () => {
  const w = read("src/components/LegalConciergeWidget.astro");
  assert.ok(/id="concierge-close-btn"\s*class="shrink-0 w-12 h-12 min-w-\[48px\] min-h-\[48px\]/.test(w));
  assert.ok(!/id="concierge-close-btn"\s*class="[^"]*-m-2/.test(w), "no negative margin eating the spacing");
  assert.ok(w.includes("flex items-center justify-between gap-3 border-b"), "gap between title and close");
  assert.ok(w.includes("function closeToLauncher()") && w.includes("triggerBtn?.focus();"));
  assert.ok(w.includes('closeBtn?.addEventListener("click", closeToLauncher);'));
});

test("assistant: smart assistant (not Konus) in the bottom-left corner, hidden while cookie banner is open, desktop pill intact", () => {
  const w = read("src/components/LegalConciergeWidget.astro");
  assert.ok(w.includes('aria-label="העוזר החכם"'), "accessible name: the smart assistant, not Konus (13.12.2026)");
  assert.ok(!w.includes("קונוס"), "Konus is only the form helper (FormHelper.astro), never the site assistant");
  assert.ok(!/@media \(max-width: 767px\) \{\s*#legal-concierge-trigger-wrap \{\s*top:/.test(w), "not in the mobile header (PR #9 placement undone)");
  assert.ok(w.includes("html.alh-cookie-open #legal-concierge-trigger-wrap"), "hidden while cookie banner is open");
  assert.ok(/<span class="concierge-label[^"]*">העוזר החכם<\/span>/.test(w), "label in the launcher");
  assert.ok(!read("src/styles/global.css").includes("#legal-concierge-trigger-wrap"), "global.css must never hide #legal-concierge-trigger-wrap on mobile");
  assert.ok(w.includes("bg-[var(--color-sign-blue)]") || w.includes("bg-[#1F5FBF]"), "fixed --color-sign-blue (#1F5FBF) logo-blue color");
  assert.ok(!w.includes("is-compact"), "no compact circle state");
  assert.ok(!w.includes("is-waiting"), "no waiting/hidden state");
  assert.ok(!w.includes("wrap.style.translate"), "no vertical jumping");
  const css = read("src/styles/pilot-theme.css");
  assert.ok(!css.includes(".is-compact"), "no compact circle CSS");
  assert.ok(!css.includes(".is-waiting"), "no waiting/hidden CSS");
  const stack = read("src/lib/mobile-float-stack.ts");
  assert.ok(!/querySelectorAll[\s\S]{0,160}#legal-concierge-trigger-wrap/.test(stack), "never hidden on scroll");
  assert.ok(stack.includes('#legal-concierge-panel'), "concierge modal focus does not slide bottom bar");
  assert.ok(!read("src/pages/services/small-claim-filing.astro").includes("#legal-concierge-trigger-wrap"), "no top override on small-claim-filing");
  assert.ok(!read("src/pages/services/statement-of-defense.astro").includes("#legal-concierge-trigger-wrap"), "no top override on statement-of-defense");
});

test("documents menu strip: no 'from 5 ₪' / full-scan promise in the shared strip or the menus", () => {
  const sources = [read("src/lib/documents-hub.ts"), read("src/components/Header.astro"), read("src/components/MobileMenu.astro")].join("\n");
  assert.ok(!/סריקה מלאה/.test(sources));
  assert.ok(!/(החל\s*מ[-־]?\s*5\s*₪|מ[-־]5\s*₪)/.test(sources));
});

test("spacing: the shell, the empty next-step wrapper and the feedback card reserve no extra space before the byline row on phones", () => {
  const shell = read("src/components/ServiceStartShell.astro");
  assert.match(shell, /@media \(max-width: 767px\) \{\s*section\.svc-shell\[data-svc-shell\]\[data-state\] \{\s*padding-top: 0 !important;\s*padding-bottom: 0 !important;/);
  const layout = read("src/layouts/BaseLayout.astro");
  assert.ok(layout.includes("getRecommendationsForService(nextStepService") && layout.includes(".length > 0"), "wrapper only when the banner has items");
  assert.ok(layout.includes("{hasNextStep && ("));
  assert.ok(read("src/components/ServiceFeedback.astro").includes('class="compact-block max-w-4xl'));
});
