// 21.11.2026 finishing: (1) the desktop "השירותים" dropdown links the two home families that were missing;
// (2) the hub's proofreading/articles buttons use explicit light text (text-amber-300/400 resolve to neutral greys
// #BDBAB2/#7E7B74 in global.css: the arrow was 3.81:1 on #222120 and the text 4.41:1 on the hover blue).
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";

const root = join(import.meta.dirname, "..", "..");
const read = (p: string) => readFileSync(join(root, p), "utf8");

test("desktop dropdown quick row: both families, approved names, right targets, existing links kept", () => {
  const h = read("src/components/Header.astro");
  // 19.12.2026: the quick row is rendered from QUICK_LINKS, grouped by world (only the chosen world is shown).
  const list = h.slice(h.indexOf("const QUICK_LINKS = ["), h.indexOf("const RIGHTS_LINKS"));
  const row = h.slice(h.indexOf("גישה מהירה:"), h.indexOf("זכויות ופיצויים:"));
  assert.ok(row.includes("QUICK_GROUPS.map") && row.includes('class="fc-quick-link">{l.label}</a>'), "row renders the quick links");
  assert.ok(list.includes('{ href: "/services/before-you-sign/", label: "לפני שחותמים · בדיקת חוזה" }'));
  assert.ok(list.includes('{ href: "/documents/", label: "כל מסמך ומסמך: מכתבים והסכמים" }'));
  for (const kept of ["/services/small-claim-filing/", "/services/driver-shield/", "/tools/ats-check/", "/tools/deadlines/", "/documents/proofreading/", "/documents/articles/", "/services/lectures/"])
    assert.ok(list.includes(`href: "${kept}"`), `quick link ${kept} must stay`);
});

test("keyboard path into the open services dropdown: Tab from the button, Shift+Tab back, Tab out of the last link", () => {
  const h = read("src/components/Header.astro");
  const i = h.indexOf("Keyboard path into the open \"השירותים\" dropdown");
  assert.ok(i > 0, "keyboard handler present");
  const block = h.slice(i, h.indexOf("})();", i));
  assert.ok(block.includes('btn.addEventListener("keydown"') && block.includes("f[0].focus()"), "Tab from the open button focuses the first link");
  assert.ok(block.includes("ev.shiftKey && document.activeElement === f[0]") && block.includes("btn.focus()"), "Shift+Tab on the first link returns to the button");
  assert.ok(block.includes("setFlagshipOpen(false)"), "Tab out of the last link closes the panel");
});

test("hub buttons 'להגהה וליטוש' and 'למחולל מאמרים': explicit white text and arrow, no amber text classes", () => {
  const s = read("src/pages/services/index.astro");
  for (const label of ["להגהה וליטוש", "למחולל מאמרים"]) {
    const i = s.indexOf(`<span class="text-white">${label}</span>`);
    assert.ok(i > 0, `${label}: white label`);
    const pill = s.slice(s.lastIndexOf("<span class=", i - 1), s.indexOf("</span>\n            </span>", i));
    assert.ok(pill.includes("text-white") && !/text-amber-\d+/.test(pill), `${label}: no amber text class in the pill`);
    assert.ok(s.slice(i, i + 200).includes('<span class="text-white" aria-hidden="true">←</span>'), `${label}: white arrow`);
  }
});

test("no global fix: the amber tokens in global.css are unchanged", () => {
  const css = read("src/styles/global.css");
  assert.ok(css.includes("--color-amber-300: #BDBAB2;") && css.includes("--color-amber-400: #7E7B74;"));
});
