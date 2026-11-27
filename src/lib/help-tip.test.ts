import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { FIELD_HELP, HELP_ID_TO_KEY } from "../data/field-help";
import { helpTipHtml, placeBubble } from "./help-tip";

const read = (p: string) => readFileSync(new URL(p, import.meta.url), "utf8");
const markupSrc = read("./help-tip.ts");
const runtimeSrc = read("./help-tip-runtime.ts");
const componentSrc = read("../components/HelpTip.astro");
const assetsSrc = read("../components/HelpTipAssets.astro");
const hearingSrc = read("../components/HearingPrep.astro");

test("help tip markup: type=button, aria-expanded, aria-controls, aria-label", () => {
  const html = helpTipHtml({ label: "מספר הנספח (אם יש)", text: "טקסט", lang: "he", id: "ht-x" });
  assert.match(html, /<button type="button" class="ht-btn"/);
  assert.match(html, /aria-expanded="false"/);
  assert.match(html, /aria-controls="ht-x"/);
  assert.match(html, /aria-label="הסבר על השדה: מספר הנספח \(אם יש\)"/);
  assert.match(html, /id="ht-x"[^>]* hidden/);
  assert.doesNotMatch(html, /role="tooltip"/);
  assert.match(markupSrc, /type="button"/);
  assert.match(componentSrc, /helpTipHtml/);
});

test("help tip: Escape closes and returns focus, outside click closes, one delegated listener", () => {
  assert.match(runtimeSrc, /e\.key === "Escape"/);
  assert.match(runtimeSrc, /close\(true\)/);
  assert.match(runtimeSrc, /btn\?\.focus\(\)/);
  assert.match(runtimeSrc, /click outside/);
  assert.match(runtimeSrc, /another tip opens/);
  assert.equal((runtimeSrc.match(/document\.addEventListener\("click"/g) || []).length, 1);
  assert.match(runtimeSrc, /aria-expanded/);
});

test("help tip: styles respect touch target, reduced motion, no dark mode, no tooltip role", () => {
  assert.match(assetsSrc, /width: 44px; height: 44px/);
  assert.match(assetsSrc, /prefers-reduced-motion: no-preference/);
  assert.doesNotMatch(assetsSrc, /prefers-color-scheme/);
  assert.match(assetsSrc, /max-width: min\(320px, calc\(100vw - 16px\)\)/);
  assert.match(assetsSrc, /#24282C/);
  assert.match(assetsSrc, /#D8E4E0/);
});

test("bubble is clamped inside a 390px viewport (LTR and RTL edges) and the arrow keeps pointing at the button", () => {
  const vw = 390;
  const w = 320;
  for (const centerX of [20, 60, 195, 330, 370]) {
    const p = placeBubble({ centerX, dotTop: 300, dotBottom: 324, width: w, height: 90, viewportWidth: vw, viewportHeight: 800 });
    assert.ok(p.left >= 8, `left ${p.left} >= 8 for ${centerX}`);
    assert.ok(p.left + w <= vw - 8, `right edge inside for ${centerX}`);
    assert.ok(Math.abs(p.left + p.arrowX - centerX) < 0.5 || p.arrowX === 14 || p.arrowX === w - 14);
    assert.ok(p.arrowX >= 14 && p.arrowX <= w - 14);
  }
  const edge = placeBubble({ centerX: 370, dotTop: 300, dotBottom: 324, width: w, height: 90, viewportWidth: vw, viewportHeight: 800 });
  assert.equal(edge.left, vw - w - 8);
  assert.ok(Math.abs(edge.left + edge.arrowX - 370) <= 12, "arrow still under the 24px circle");
  const flip = placeBubble({ centerX: 100, dotTop: 700, dotBottom: 724, width: 280, height: 120, viewportWidth: vw, viewportHeight: 760 });
  assert.equal(flip.side, "above");
  assert.ok(flip.top >= 8);
});

test("hearing-prep annex field label, remove button label and help text", () => {
  assert.match(hearingSrc, /ANNEX_LABEL = "מספר הנספח \(אם יש\)"/);
  assert.match(hearingSrc, /class="hp-x" aria-label="הסרת האירוע והנספח שלו"/);
  assert.equal(
    FIELD_HELP["annex-number"].he,
    "זה שדה לכתיבת מספר בלבד, לא העלאת קובץ. כתוב את המספר שמופיע על המסמך שצירפת לתיק, למשל נספח 3. אם אין, השאר ריק.",
  );
});

test("every field-help entry has non-empty he/ar/en, valid ids, and no contact details", () => {
  for (const [key, e] of Object.entries(FIELD_HELP)) {
    for (const lang of ["he", "ar", "en"] as const) {
      assert.ok(typeof e[lang] === "string" && e[lang].trim().length > 10, `${key}.${lang}`);
      assert.doesNotMatch(e[lang], /wa\.me|@|https?:|\d{3}-\d{7}/, `${key}.${lang} has no contact details`);
    }
    assert.match(e.ar, /[؀-ۿ]/, `${key}.ar is Arabic`);
    assert.match(e.he, /[֐-׿]/, `${key}.he is Hebrew`);
    assert.doesNotMatch(e.he, /משפטי/);
  }
  const ids = Object.keys(HELP_ID_TO_KEY);
  assert.equal(new Set(ids).size, ids.length, "an id maps to one key only");
});

test("runtime links label and control BEFORE wrapping, keeps tip outside wrapping labels, guards Escape for modals", () => {
  const link = runtimeSrc.indexOf("htmlFor = el.id");
  const wrap = runtimeSrc.indexOf('row.className = "ht-row"');
  assert.ok(link > 0 && wrap > link, "label.htmlFor is set before the label is moved into the row");
  assert.match(runtimeSrc, /getAttribute\("for"\)/); // an existing for= is kept
  assert.match(runtimeSrc, /holder\.appendChild\(wrapping\)/); // wrapping label stays intact, tip is a sibling
  assert.match(runtimeSrc, /stopImmediatePropagation/);
  assert.match(runtimeSrc, /addEventListener\("keydown", onKey, true\)/);
  assert.match(markupSrc, /aria-describedby="\$\{id\}"/);
  assert.doesNotMatch(assetsSrc, /margin: -\d+px/, "no negative vertical margin over the field below");
});
