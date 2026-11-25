import assert from "node:assert/strict";
import { SAMPLE_CV } from "../data/cv-sample.ts";
import { CV_TEMPLATE_CATALOG } from "../data/cv-template-catalog.ts";
import { CV_TEMPLATE_IDS, renderCvHtml } from "./cv-templates.ts";

// Stage 3: the Junior and Hybrid designs exist in both the catalog and the renderer.
for (const id of ["junior", "hybrid"] as const) {
  assert.ok(CV_TEMPLATE_IDS.includes(id), `${id} has a theme`);
  assert.ok(CV_TEMPLATE_CATALOG.some((c) => c.id === id), `${id} is in the catalog`);
}
assert.equal(CV_TEMPLATE_CATALOG.find((c) => c.id === "junior")?.name, "ג'וניור");
assert.equal(CV_TEMPLATE_CATALOG.find((c) => c.id === "hybrid")?.name, "Hybrid");

// Warm palette only: no navy / gold / light blue in the two new themes.
for (const id of ["junior", "hybrid"] as const) {
  const html = renderCvHtml(SAMPLE_CV, { template: id });
  const css = html.slice(html.indexOf("<style>"), html.indexOf("</style>"));
  const themeCss = css.slice(css.indexOf(":root"));
  assert.ok(!/#(0a192f|d4af37|1b2436|1f3a5f|2563eb)/i.test(themeCss), `${id}: no cold colours`);
}

// Hybrid mirrors the English heading under the Hebrew one (Hebrew CVs only).
const hybridHe = renderCvHtml(SAMPLE_CV, { template: "hybrid" });
assert.ok(hybridHe.includes('<h2>ניסיון תעסוקתי<span class="mir">Experience</span></h2>'), "hybrid work heading mirrored");
assert.ok(hybridHe.includes('<span class="mir">Education</span>'), "hybrid education heading mirrored");
const hybridEn = renderCvHtml({ ...SAMPLE_CV, lang: "en" }, { template: "hybrid" });
assert.ok(!hybridEn.includes('class="mir"'), "no mirror in an English CV");

// Existing designs are unchanged: no mirror markup.
assert.ok(!renderCvHtml(SAMPLE_CV, { template: "classic" }).includes('class="mir"'));

// Junior: the side blocks (education, skills) come before the experience in the same column.
assert.ok(renderCvHtml(SAMPLE_CV, { template: "junior" }).includes(".body .side { order: -1"));
