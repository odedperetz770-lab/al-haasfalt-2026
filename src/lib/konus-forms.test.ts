import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const read = (p: string) => readFileSync(p, "utf8");
const helper = read("src/components/FormHelper.astro");
const layout = read("src/layouts/BaseLayout.astro");

// Oded, 13.12.2026: Konus shows next to the active field the moment a field is clicked, on every form page,
// with a short tip for each step, and can be hidden.
test("konus: rendered once by the shared layout, not per page", () => {
  assert.ok(/<FormHelper \/>/.test(layout), "BaseLayout renders <FormHelper />");
  for (const p of [
    "src/components/CvServicePage.astro",
    "src/pages/services/driver-shield.astro",
    "src/pages/services/small-claim-filing.astro",
    "src/pages/services/demand-letter-response.astro",
    "src/pages/documents/letters/[kind].astro",
  ]) {
    assert.ok(!read(p).includes("<FormHelper"), `${p} no longer includes its own copy`);
  }
});

test("konus: attaches on focus to any form in <main> with 2+ fields, only when field has a dedicated tip (0.4)", () => {
  assert.ok(helper.includes('document.addEventListener("focusin"'), "one page-wide focus listener");
  assert.ok(helper.includes('form.closest("main")') && helper.includes(">= 2"), "forms in <main> with at least 2 fields");
  assert.ok(helper.includes("data-konus-off"), "opt-out exists");
  assert.ok(helper.includes(".svc-flow") && helper.includes("[data-service-feedback]"), "wizards without <form> are covered; the feedback box is not");
  assert.ok(helper.includes("classifyField(field, mode) || pageOwnSpec(field)") && helper.includes("if (!base && !own) return null;"), "untipped fields show no generic fallback");
  assert.ok(/textarea, select/.test(helper), "selects are covered too");
});

test("konus: in-flow next to the field, never a top bar or floating", () => {
  assert.ok(helper.includes('anchorFor(field).insertAdjacentElement("afterend", bubble)') && helper.includes(".adf-group"), "tip right after the field (or its row)");
  assert.ok(!helper.includes("konus-bar"), "no bar at the top of the form");
  assert.ok(!/position:\s*fixed/.test(helper), "never position: fixed");
});

test("konus: can be hidden and always brought back; old top-bar 'off' value is ignored", () => {
  assert.ok(helper.includes('aria-label="הסתרת העוזר קונוס">הסתרה<'), "hide button in each tip");
  assert.ok(helper.includes("הצגת טיפים"), "restore button under the active field while hidden");
  assert.ok(helper.includes('"alh_konus_hidden_v2"') && !helper.includes('getItem("alh_konus_enabled")'), "new storage key");
});

test("konus: one help per field (final round item 2)", () => {
  const hint = read("src/components/FieldHint.astro");
  assert.ok(hint.includes('data-field-hint={toKonus ? "konus" : undefined}'), "write hints are handed to Konus");
  assert.ok(hint.includes(".field-hint--konus[data-konus-linked] { display: none; }"), "hidden only once Konus linked it");
  assert.ok(/ספרות\|תווים/.test(hint), "a required format stays visible");
  assert.ok(helper.includes("html:not([data-konus-hidden]) .konus-help-btn { display: none; }"), "'מה לכתוב כאן?' only after hiding");
  assert.ok(helper.includes("const own = hintOf.get(field);"), "the field's own hint text becomes the tip");
});
