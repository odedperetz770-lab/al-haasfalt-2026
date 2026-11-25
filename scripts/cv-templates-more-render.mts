// Six new CV designs (30.10.2026): renders each with the sample person in he/en/ar and a long
// two-page CV, saves a screenshot and a PDF (Chrome, same print options as the PDF pipeline),
// and reports data-fit and the PDF page count.
// Usage: node --experimental-strip-types --import <test-resolve-hook register> scripts/cv-templates-more-render.mts <out-dir>
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { chromium } from "playwright-core";
import { SAMPLE_CV, SAMPLE_CV_AR, SAMPLE_CV_EN } from "../src/data/cv-sample.ts";
import { cvFontCss } from "../src/lib/cv-fonts.ts";
import type { CvData } from "../src/lib/cv-model.ts";
import { renderCvHtml, type CvTemplate } from "../src/lib/cv-templates.ts";

const out = path.resolve(process.argv[2] || "docs/design/cv-templates-more");
fs.mkdirSync(out, { recursive: true });
const fonts = cvFontCss(pathToFileURL(path.resolve("public/fonts/cv")).href);
const IDS: CvTemplate[] = ["agency", "scorecard", "atelier", "care", "route", "rail"];

// Long content: two more jobs with many lines, more skills and extras.
const LONG: CvData = {
  ...SAMPLE_CV,
  work: [
    ...SAMPLE_CV.work,
    ...[1, 2].map((n) => ({
      name: `חברת הפצה ${n} (חברת דוגמה)`,
      position: "סוכן הפצה",
      location: "השרון",
      startDate: `201${n}-01`,
      endDate: `201${n + 2}-12`,
      summary: "אחריות על קו חלוקה קבוע של 40 נקודות, הזמנות, גבייה ושירות שוטף ללקוחות עסקיים בכל האזור.",
      highlights: Array.from({ length: 6 }, (_, i) => `הישג מספר ${i + 1}: שיפור זמני אספקה ושימור לקוחות לאורך כל תקופת העבודה באזור`),
    })),
  ],
  skills: [...SAMPLE_CV.skills, "גבייה", "הדרכת צוות", "ניהול מלאי", "שירות לקוחות"],
  extras: [...(SAMPLE_CV.extras ?? []), "רישיון מלגזה", "זמינות למשמרות"],
};

const cases: Array<[string, CvData]> = [["he", SAMPLE_CV], ["en", SAMPLE_CV_EN], ["ar", SAMPLE_CV_AR], ["long", LONG]];
const report: Array<Record<string, unknown>> = [];
const browser = await chromium.launch({ channel: "chrome", headless: true });
const ctx = await browser.newContext({ viewport: { width: 794, height: 1123 }, deviceScaleFactor: 1.5 });
for (const id of IDS) {
  for (const [name, cv] of cases) {
    const html = renderCvHtml(cv, { template: id, fontCss: fonts });
    const file = path.join(out, `_tmp-${id}-${name}.html`);
    fs.writeFileSync(file, html);
    const page = await ctx.newPage();
    await page.goto(pathToFileURL(file).href);
    await page.waitForSelector("html[data-fit]");
    const fit = await page.evaluate(() => document.documentElement.dataset.fit);
    await page.screenshot({ path: path.join(out, `${id}-${name}.png`), fullPage: true });
    const pdf = await page.pdf({ format: "A4", printBackground: true, preferCSSPageSize: true });
    fs.writeFileSync(path.join(out, `${id}-${name}.pdf`), pdf);
    const pages = (Buffer.from(pdf).toString("latin1").match(/\/Type\s*\/Page[^s]/g) || []).length;
    report.push({ id, case: name, fit, pdfPages: pages });
    await page.close();
    fs.unlinkSync(file);
  }
}
await browser.close();
fs.writeFileSync(path.join(out, "render-report.json"), JSON.stringify(report, null, 2));
console.table(report);
