// Pre-delivery CV check and preview <-> file parity (22.11.2026).
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import JSZip from "jszip";
import { PDFDocument } from "pdf-lib";
import { SAMPLE_CV, SAMPLE_CV_EN } from "../data/cv-sample.ts";
import type { CvData } from "./cv-model.ts";
import { cvToDocx } from "./cv-docx.ts";
import { renderCvHtml, normalizeCvFit, cvFitCss, CV_TEMPLATE_IDS } from "./cv-templates.ts";
import { restoreCvOmissions, checkCvContent, checkCvPdf, checkCvDocx } from "./cv-deliverable-check.ts";

const root = join(import.meta.dirname, "..", "..");
const read = (p: string) => readFileSync(join(root, p), "utf8");
const clone = (cv: CvData): CvData => structuredClone(cv);
const unzip = (b: Uint8Array) => JSZip.loadAsync(b);

test("restoreCvOmissions: a job, an education line and the languages the tailoring dropped come back; nothing new", () => {
  const tailored = clone(SAMPLE_CV);
  tailored.work = tailored.work.slice(0, 1);
  tailored.education = [];
  tailored.languages = [];
  const { cv, restored } = restoreCvOmissions(SAMPLE_CV, tailored);
  assert.equal(cv.work.length, SAMPLE_CV.work.length);
  assert.deepEqual(cv.work.map((w) => w.position), SAMPLE_CV.work.map((w) => w.position), "newest first, same order as the original");
  assert.equal(cv.education.length, 1);
  assert.equal(cv.languages?.length, 3);
  assert.equal(restored.length, 4);
  // nothing that is not in the original
  for (const w of cv.work) assert.ok(SAMPLE_CV.work.some((o) => o.name === w.name && o.position === w.position));
  // the tailored wording of a kept job stays
  const t2 = clone(SAMPLE_CV); t2.work[0].highlights = ["שורה מותאמת"];
  assert.deepEqual(restoreCvOmissions(SAMPLE_CV, t2).cv.work[0].highlights, ["שורה מותאמת"]);
  // another language: left to verifyCvLanguageIntegrity
  const en = clone(SAMPLE_CV_EN); en.work = [];
  assert.equal(restoreCvOmissions(SAMPLE_CV, en).cv.work.length, 0);
});

test("checkCvContent: clean sample passes; placeholders, duplicates, impossible dates and changed contact fail", () => {
  const contact = { email: SAMPLE_CV.basics.email, phone: "+972 50-123-4567" };
  assert.deepEqual(checkCvContent(SAMPLE_CV, contact, new Date("2026-11-22")), []);
  const bad = clone(SAMPLE_CV);
  bad.work[0].highlights.push("גידול של [__]% במכירות", bad.work[0].highlights[0]);
  bad.work[1].endDate = "2010-01";
  bad.basics.email = "other@example.com";
  bad.skills.push(bad.skills[0]);
  bad.work.push(structuredClone(bad.work[2]));
  const codes = checkCvContent(bad, contact, new Date("2026-11-22")).map((i) => i.code).sort();
  for (const c of ["placeholder", "duplicate", "date_order", "contact_mismatch"]) assert.ok(codes.includes(c as never), c);
  const future = clone(SAMPLE_CV); future.work[0].startDate = "2027-06";
  assert.ok(checkCvContent(future, {}, new Date("2026-11-22")).some((i) => i.code === "date_order"));
  const noName = clone(SAMPLE_CV); noName.basics.name = " ";
  assert.ok(checkCvContent(noName).some((i) => i.code === "no_name"));
  // the bilingual partner page is checked too
  const bi = clone(SAMPLE_CV); bi.bilingualPartner = clone(SAMPLE_CV_EN); bi.bilingualPartner.basics.summary = "TODO";
  assert.ok(checkCvContent(bi).some((i) => i.code === "placeholder" && i.detail.startsWith("[en]")));
});

test("checkCvPdf: a real PDF passes; missing, cut or too many pages fail", async () => {
  // Enough text per page that even a one-page file is over the 2000-byte floor (a real CV PDF is far bigger).
  const make = async (pages: number) => {
    const doc = await PDFDocument.create();
    doc.setSubject("sample ".repeat(300)); // uncompressed bytes, so the fixture is the size of a real file
    for (let i = 0; i < pages; i++) {
      const pg = doc.addPage([595, 842]);
      for (let l = 0; l < 60; l++) pg.drawText(`Page ${i + 1} line ${l}: sample text for the size of a real page, ${"abcdefghij".repeat(4)}`, { x: 20, y: 820 - l * 13, size: 7 });
    }
    return new Uint8Array(await doc.save({ useObjectStreams: false }));
  };
  const one = await make(1);
  assert.ok(one.byteLength >= 2000, `fixture size ${one.byteLength}`);
  assert.deepEqual(checkCvPdf(one, 2), []);
  assert.deepEqual(checkCvPdf(await make(2), 2), []);
  assert.deepEqual(checkCvPdf(await make(3), 2).map((i) => i.code), ["pdf_pages"]);
  assert.equal(checkCvPdf(null, 2)[0].code, "pdf_invalid");
  assert.equal(checkCvPdf(new Uint8Array(3000), 2)[0].code, "pdf_invalid");
  assert.equal(checkCvPdf(one.subarray(0, one.byteLength - 40), 2)[0].code, "pdf_invalid", "cut file (no %%EOF)");
});

test("checkCvDocx: the delivered Word file opens and has the name, employers and roles (both languages)", async () => {
  const bi = clone(SAMPLE_CV); bi.bilingualPartner = clone(SAMPLE_CV_EN);
  const bytes = await cvToDocx(bi);
  assert.deepEqual(await checkCvDocx(bytes, bi, unzip), []);
  const other = clone(bi); other.work[0].name = "מעסיק שלא נכתב לקובץ";
  assert.equal((await checkCvDocx(bytes, other, unzip))[0].code, "docx_missing_text");
  assert.equal((await checkCvDocx(new Uint8Array(5000), bi, unzip))[0].code, "docx_invalid");
  assert.equal((await checkCvDocx(null, bi, unzip))[0].code, "docx_invalid");
});

test("preview = file: layout options are part of the document, never only injected into the preview", () => {
  assert.equal(normalizeCvFit({ density: "normal", fontSize: "100%" }), undefined);
  assert.equal(normalizeCvFit({ density: "huge", fontSize: "7%" }), undefined, "whitelist");
  assert.deepEqual(normalizeCvFit({ density: "compact", fontSize: "94%" }), { density: "compact", fontSize: "94%" });
  assert.equal(cvFitCss(undefined), "");
  const fit = { density: "compact", fontSize: "94%" } as const;
  for (const variant of ["designed", "ats"] as const) {
    const html = renderCvHtml(SAMPLE_CV, { template: "classic", variant, fit });
    assert.ok(html.includes("font-size: 94% !important") && html.includes("line-height: 1.3 !important"), variant);
    assert.ok(!renderCvHtml(SAMPLE_CV, { template: "classic", variant }).includes("!important; }\nsection"), `${variant}: default adds nothing`);
  }
  const preview = read("src/components/CvFullPreview.astro");
  assert.ok(preview.includes("fit: currentFit()") && preview.includes("cvPreviewFit = currentFit"));
  assert.ok(!preview.includes("section { margin-bottom: ${density"), "no layout CSS injected only into the preview");
  // the order carries the choice to the file
  const page = read("src/components/CvServicePage.astro");
  assert.ok(/cvFit:\s*\(\s*window\s+as\s+unknown\s+as\s+\{\s*cvPreviewFit\?:\s*\(\)\s*=>\s*unknown\s*\}\s*\)\.cvPreviewFit\?\.\(\)/.test(page));
  assert.ok(read("src/components/CvPolishForm.astro").includes('formData.set("cv_fit_density", previewFit.density)'));
  assert.ok(read("src/lib/cv-intake-fields.ts").includes("cvFitDensity: fit?.density"));
});

test("long CVs continue on a second page instead of being cut; every page is measured (bilingual)", () => {
  for (const id of CV_TEMPLATE_IDS) {
    const html = renderCvHtml({ ...SAMPLE_CV, bilingualPartner: SAMPLE_CV_EN }, { template: id });
    assert.ok(html.includes('html[data-fit="flow"] .page { height: auto'), `${id}: page can grow`);
    assert.ok(html.includes("querySelectorAll('.page')") && html.includes("d.dataset.fit='flow'"), `${id}: all pages, flow fallback`);
    assert.ok(!html.includes("'over'"), `${id}: no cut-off state`);
  }
  const ats = renderCvHtml({ ...SAMPLE_CV, bilingualPartner: SAMPLE_CV_EN }, { template: "classic", variant: "ats" });
  assert.ok(ats.includes(SAMPLE_CV_EN.basics.name) && ats.includes('lang="en" dir="ltr"'), "ATS keeps the second language");
});

test("order page: when automatic production gave up, the customer sees that (not 'still being prepared' forever)", async () => {
  const { renderOrderPage, accessState } = await import("./order-page.ts");
  const base = { orderNo: "AS-000001", serviceName: "קורות חיים", statusLabel: "שולם", createdAt: "2026-11-22T00:00:00Z", access: accessState(null), documentUrl: null, footer: "" };
  const stalled = renderOrderPage({ ...base, productionStalled: true });
  assert.ok(stalled.includes("הכנת המסמך מתעכבת") && stalled.includes("אין צורך לשלם שוב") && stalled.includes('href="/contact/"'));
  assert.ok(!stalled.includes("המסמך עדיין בהכנה"));
  assert.ok(renderOrderPage(base).includes("המסמך עדיין בהכנה"), "normal waiting state unchanged");
  assert.ok(!renderOrderPage({ ...base, productionStalled: true, access: accessState("2026-11-21T00:00:00Z", Date.parse("2026-11-22")) }).includes("מתעכבת"), "a delivered order never shows it");
  assert.ok(read("src/worker.ts").includes("productionStalled: !sr.delivered_at &&"));
});

test("worker: files are checked before delivery; the ATS choice and the layout reach the file", () => {
  const w = read("src/worker.ts");
  const produce = w.slice(w.indexOf("async function produceCvCustomFiles"), w.indexOf("/** CV builder: three measurable rewrites"));
  assert.ok(!produce.includes("if (pdf) await store("), "a missing PDF is never skipped quietly");
  assert.ok(produce.includes("checkCvContent(cv, { email: sr.contact_email, phone: sr.contact_phone })"));
  assert.ok(produce.includes("checkCvPdf(pdf, maxPages)") && produce.includes("checkCvDocx(docx, cv,"));
  assert.ok(produce.includes("fit: normalizeCvFit(p.cvFit)"));
  assert.ok(w.includes("const { cv: tailored, restored } = restoreCvOmissions(base, stripped);"));
  assert.ok(w.includes("const cvFit = normalizeCvFit(body.cvFit);") && w.includes("photoKey, mode, cvFit,"));
  const polish = w.slice(w.indexOf("const langIntegrity = verifyCvLanguageIntegrity"), w.indexOf("// Reconcile order status & delivered_at"));
  assert.ok(polish.includes('const chosenVariant = String(p.cvVariant ?? "") === "ats" ? "ats" : "designed";'));
  assert.ok(polish.includes('cvHtmlToPdf(env, cvHtml, chosenVariant === "designed")'), "ATS has no data-fit to wait for");
  assert.ok(polish.includes("quality_check_failed") && polish.includes("checkCvDocx(docxBytes, cvData,"));
});
