// Every design and every step button of /services/cv-custom/ exists in English and Arabic, and the quick buttons name real designs.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { cvPageText } from "../data/cv-page-i18n.ts";
import { CV_TEMPLATE_CATALOG } from "../data/cv-template-catalog.ts";

const root = join(import.meta.dirname, "..", "..");
const read = (f: string) => readFileSync(join(root, f), "utf8");
const page = read("src/components/CvServicePage.astro");
const HEB = /[\u05d0-\u05ea]/;

test("step buttons, step titles and the pay button are translated", () => {
  const titles = [...page.matchAll(/"[123]": "(חלק [^"]+)"/g)].map((m) => m[1]);
  assert.equal(titles.length, 3);
  for (const t of [...titles, "חזרה", "מסך מלא", "חזרה לבחירת מסלול", "הבא: ניסיון תעסוקתי", "הבא: השכלה וכישורים", "המשך לתשלום מאובטח (49 ₪ כולל מע״מ) ←", "6 בנובמבר 2026"])
    for (const ui of ["en", "ar"] as const) {
      const out = cvPageText(t, ui);
      assert.ok(out && !HEB.test(out), `${ui}: ${t}`);
    }
});

test("quick template buttons point at real designs and are translated", () => {
  const quick = [...page.matchAll(/\{ id: "([a-z]+)", label: "([^"]+)" \}/g)];
  assert.equal(quick.length, 4);
  for (const [, id, label] of quick) {
    assert.ok(CV_TEMPLATE_CATALOG.some((t) => t.id === id), id);
    assert.ok(cvPageText(label, "ar") && cvPageText(label, "en"), label);
  }
});

test("design names are translated, and every design has both thumbnails", () => {
  const i18n = JSON.parse(read("src/data/cv-catalog-i18n.json"));
  for (const t of CV_TEMPLATE_CATALOG) {
    for (const ui of ["en", "ar"]) assert.ok(i18n[t.id][ui].name && !HEB.test(JSON.stringify(i18n[t.id][ui])), t.id + ui);
    for (const v of ["none", "upload"]) assert.ok(readFileSync(join(root, `public/images/cv-thumbs/${t.id}-${v}.webp`)).length > 1000, t.id);
  }
});

test("choosing a photo shows its place, never in the paid document", () => {
  const p = read("src/components/CvFullPreview.astro");
  assert.ok(p.includes("cv.photo = paid ? undefined : SAMPLE_CV.photo"));
  assert.ok(/paid = true;\s*render\(\);/.test(p));
});
