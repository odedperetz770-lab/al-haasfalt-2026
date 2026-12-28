import assert from "node:assert/strict";
import { SAMPLE_CV, SAMPLE_CV_AR, SAMPLE_CV_EN } from "../data/cv-sample.ts";
import { CV_TEMPLATE_CATALOG } from "../data/cv-template-catalog.ts";
import { CV_TEMPLATE_IDS, normalizeCvTemplateChoice, renderCvHtml } from "./cv-templates.ts";

// Six designs added 30.10.2026 (names and wording wait for Oded's approval).
const NEW = ["agency", "scorecard", "atelier", "care", "route", "rail"] as const;

for (const id of NEW) {
  assert.ok(CV_TEMPLATE_IDS.includes(id), `${id} has a theme`);
  const card = CV_TEMPLATE_CATALOG.find((c) => c.id === id);
  assert.ok(card, `${id} is in the catalog`);
  assert.ok(card.name && card.tagline && card.badge && card.description && card.bestFor, `${id} has full wording`);
  // The standalone preview keeps only [a-z] of the id when it links back to the picker.
  assert.match(id, /^[a-z]+$/);
  assert.deepEqual(normalizeCvTemplateChoice(id), { cvTemplate: id, cvVariant: "designed" });

  for (const cv of [SAMPLE_CV, SAMPLE_CV_EN, SAMPLE_CV_AR]) {
    const html = renderCvHtml(cv, { template: id });
    assert.ok(html.includes(`<p class="cv-name">${cv.basics.name}</p>`), `${id}/${cv.lang}: sample name`);
    // Real text for ATS: every job, the summary and each language are in the page, not in an image.
    for (const w of cv.work) assert.ok(html.includes(w.position), `${id}/${cv.lang}: job ${w.position}`);
    assert.ok(html.includes(cv.basics.summary), `${id}/${cv.lang}: summary`);
    for (const l of cv.languages ?? []) assert.ok(html.includes(l.language), `${id}/${cv.lang}: language ${l.language}`);
    // No contact details beyond the sample person's own.
    const emails = html.match(/[\w.+-]+@[\w-]+\.[\w.]+/g) ?? [];
    assert.deepEqual([...new Set(emails)], [cv.basics.email], `${id}/${cv.lang}: only the sample email`);
    const phones = html.replace(/<style>[\s\S]*?<\/style>|<svg[\s\S]*?<\/svg>|<script>[\s\S]*?<\/script>|src="data:[^"]*"/g, "").match(/\+?\d[\d -]{7,}\d/g) ?? [];
    assert.ok(phones.every((p) => p.replace(/\D/g, "").endsWith("501234567")), `${id}/${cv.lang}: only the sample phone (${phones.join(", ")})`);
    assert.ok(!/wa\.me|tel:|mailto:/.test(html), `${id}/${cv.lang}: no contact links`);
    // Long content flows to a second page instead of being cut; the old designs keep FIT_SCRIPT.
    assert.ok(html.includes("d.dataset.fit='flow'"), `${id}: flow script`);
    assert.ok(html.includes('html[data-fit="flow"] .page { height: auto'), `${id}: flow css`);
    // Arabic letters stay joined.
    assert.ok(html.includes('html[lang="ar"] .page * { letter-spacing: 0 !important }'), `${id}: no letter-spacing in Arabic`);
  }

  // Warm palette only: no navy, gold or light blue in the theme.
  const html = renderCvHtml(SAMPLE_CV, { template: id });
  const css = html.slice(html.indexOf("<style>"), html.indexOf("</style>"));
  assert.ok(!/#(0a192f|d4af37|1b2436|1f3a5f|2563eb|22344f|2c5c99|f4a236|b8962e)/i.test(css.slice(css.indexOf(":root"))), `${id}: no cold or gold colours`);
}

// Existing designs do not get the new markup or styling (keyed side sections, accent list markers, the flow designs' script).
// 22.11.2026: they do get the page-growth rule, used only when a CV does not fit one A4 page even at 88%
// (before, the end of the CV was cut off in the PDF: summit / ledger / atlas / junior with a long CV).
const classic = renderCvHtml(SAMPLE_CV, { template: "classic" });
assert.ok(!classic.includes('class="s-skills"') && !classic.includes(".job li::marker") && !classic.includes("f=Math.round((f-0.03)*100)/100"), "classic unchanged");
assert.ok(classic.includes('html[data-fit="flow"] .page { height: auto') && classic.includes("steps=[1,0.94,0.88]"), "classic: same 100/94/88 steps, then a second page instead of a cut");

// Scorecard: each figure becomes a big number with its caption; text without a figure stays whole.
const score = renderCvHtml(SAMPLE_CV, { template: "scorecard" });
assert.ok(score.includes('<li><b class="n">9.4 מיליון ₪</b> <span class="d">מחזור שנתי בטריטוריה</span></li>'));
assert.ok(score.includes('<li><b class="n">140</b> <span class="d">לקוחות פעילים</span></li>'));
assert.ok(score.includes('<li class="t"><span class="d">סוכן השנה במחוז 2019</span></li>'));
assert.ok(score.indexOf('class="achv"') < score.indexOf('class="summary"'), "scorecard: figures before the summary");
assert.ok(renderCvHtml(SAMPLE_CV_EN, { template: "scorecard" }).includes('<b class="n">9.4M ILS</b>'));

// Agency: the summary has its own heading (a row like every other section).
assert.ok(renderCvHtml(SAMPLE_CV, { template: "agency" }).includes('<section class="summary"><h2>תקציר מקצועי</h2>'));

// Route: the extras move to the facts strip, once.
const route = renderCvHtml(SAMPLE_CV, { template: "route" });
assert.ok(route.includes('<section class="facts"><h2>פרטים נוספים</h2>'));
assert.equal(route.split("פרטים נוספים").length - 1, 1, "route: extras heading once");
assert.ok(!renderCvHtml({ ...SAMPLE_CV, extras: [] }, { template: "route" }).includes('class="facts"'), "no strip without extras");

// Care: languages and skills are keyed so the theme can put them first.
assert.ok(renderCvHtml(SAMPLE_CV, { template: "care" }).includes('<section class="s-languages">'));



// Review fixes: a bare leading year is not a figure; Route's top bar sits on the hero (kept on page 1 of a 2-page print).
assert.ok(renderCvHtml({ ...SAMPLE_CV, achievements: ["2019 סוכן השנה"] }, { template: "scorecard" }).includes('<li class="t"><span class="d">2019 סוכן השנה</span></li>'));
assert.ok(renderCvHtml({ ...SAMPLE_CV, achievements: ["+31% במחזור"] }, { template: "scorecard" }).includes('<b class="n">+31%</b>'));
assert.ok(renderCvHtml(SAMPLE_CV, { template: "route" }).includes(".hero { border-top: 3mm solid var(--band)"));
console.log("cv-templates-more tests passed");
