// CV preview <-> final file parity (22.11.2026). For every gallery card (24: 23 themes + "ats") x 5 sample CVs:
// renders the HTML the preview and the PDF pipeline both use (renderCvHtml), prints it the way cvHtmlToPdf does
// (Chrome, A4, printBackground, preferCSSPageSize, after html[data-fit]) and checks, on the DOM and on the PDF itself:
// every field the customer gave is there (name, label, phone, email, location, employers, roles, date ranges,
// highlights, education, skills, tools, languages, service, extras), jobs keep their order, nothing is clipped,
// no empty page, no page beyond what the layout allows, phone digits stay together, no "undefined"/"null"/"[__]".
// The Word file (cvToDocx, template-independent) is checked per sample for the same fields and job order.
// Fictional data only (src/data/cv-sample.ts + made-up variants). Nothing leaves the machine.
// Usage: node --experimental-strip-types --import <test-resolve-hook register> scripts/cv-parity-check.mts <out-dir> [--images]
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { chromium } from "playwright-core";
import JSZip from "jszip";
import { execFileSync } from "node:child_process";
import { getDocumentProxy, renderPageAsImage } from "unpdf";
import { SAMPLE_CV, SAMPLE_CV_AR, SAMPLE_CV_EN } from "../src/data/cv-sample.ts";
import { cvFontCss } from "../src/lib/cv-fonts.ts";
import { formatCvPhone, formatCvRange, type CvData } from "../src/lib/cv-model.ts";
import { renderCvHtml, normalizeCvTemplateChoice, CV_TEMPLATE_IDS, type CvFit } from "../src/lib/cv-templates.ts";
import { cvToDocx } from "../src/lib/cv-docx.ts";

const out = path.resolve(process.argv[2] || "docs/round-2026-11-22/cv-parity");
const wantImages = process.argv.includes("--images");
fs.mkdirSync(out, { recursive: true });
const fonts = cvFontCss(pathToFileURL(path.resolve("public/fonts/cv")).href);
const CARDS = [...CV_TEMPLATE_IDS, "ats"];
// (flow designs grow to a second page by design; since 22.11 every design does when 88% is not enough)

// --- samples -------------------------------------------------------------------------------------------
const longJobs = (lang: "he" | "en") =>
  [1, 2, 3].map((n) => ({
    name: lang === "he" ? `חברת הפצה ${n} (חברת דוגמה)` : `Distribution Co ${n} (sample)`,
    position: lang === "he" ? `סוכן הפצה ${n}` : `Route sales rep ${n}`,
    location: lang === "he" ? "השרון" : "Sharon",
    startDate: `201${n}-0${n}`,
    endDate: `201${n + 1}-1${n - 1}`,
    summary: lang === "he" ? "אחריות על קו חלוקה קבוע של 40 נקודות, הזמנות, גבייה ושירות שוטף." : "Owned a fixed route of 40 outlets: orders, collection and day-to-day service.",
    highlights: Array.from({ length: 5 }, (_, i) =>
      lang === "he" ? `הישג ${n}.${i + 1}: שיפור זמני אספקה ושימור לקוחות לאורך כל תקופת העבודה באזור` : `Result ${n}.${i + 1}: faster deliveries and kept customers across the whole territory`,
    ),
  }));
const HE_LONG: CvData = {
  ...SAMPLE_CV,
  photo: undefined,
  work: [...SAMPLE_CV.work, ...longJobs("he")],
  skills: [...SAMPLE_CV.skills, "גבייה", "הדרכת צוות", "ניהול מלאי", "שירות לקוחות", "הצגת מוצר"],
  extras: [...(SAMPLE_CV.extras ?? []), "רישיון מלגזה", "זמינות למשמרות"],
};
// Hebrew CV with English names, a URL, percentages and currency: the mixed-direction case.
const HE_MIXED: CvData = {
  ...SAMPLE_CV,
  basics: { ...SAMPLE_CV.basics, url: "linkedin.com/in/sample-profile", label: "Key Account Manager · B2B" },
  work: [
    { name: "Strauss Group (sample)", position: "KAM צפון", location: "Haifa", startDate: "2022-01", highlights: ["עמידה של 115% ביעד 2023", "ניהול תקציב של ₪1.2M בשנה", "פתיחת 12 לקוחות ב-SAP"] },
    ...SAMPLE_CV.work.slice(1),
  ],
};
const EN_PHOTO: CvData = { ...SAMPLE_CV_EN, photo: SAMPLE_CV.photo };
// he + en bilingual (second page), and the long CV with the preview's "auto-fit" layout (compact / 94%).
const HE_EN_BI: CvData = { ...SAMPLE_CV, bilingualPartner: SAMPLE_CV_EN };
const SAMPLES: Array<[string, CvData, CvFit?]> = [["he-short-photo", SAMPLE_CV], ["he-long", HE_LONG], ["he-mixed", HE_MIXED], ["en-photo", EN_PHOTO], ["ar-photo", { ...SAMPLE_CV_AR, photo: SAMPLE_CV.photo }], ["he-en-bilingual", HE_EN_BI], ["he-long-fit", HE_LONG, { density: "compact", fontSize: "94%" }]];

// --- tokens the customer gave ---------------------------------------------------------------------------
type Tok = { kind: string; text: string };
function tokens(cv: CvData): Tok[] {
  const t: Tok[] = [];
  const add = (kind: string, v?: string) => { if (v && v.trim()) t.push({ kind, text: v.trim() }); };
  add("name", cv.basics.name); add("label", cv.basics.label); add("phone", formatCvPhone(cv.basics.phone, cv.lang));
  add("email", cv.basics.email); add("location", cv.basics.location); add("url", cv.basics.url); add("summary", cv.basics.summary);
  for (const w of cv.work) {
    add("employer", w.name); add("role", w.position); add("dates", formatCvRange(w.startDate, w.endDate, cv.lang));
    add("job-summary", w.summary); w.highlights.forEach((h) => add("highlight", h));
  }
  for (const e of cv.education) { add("institution", e.institution); add("study", [e.studyType].filter(Boolean).join("")); }
  cv.skills.forEach((s) => add("skill", s)); cv.tools?.forEach((s) => add("tool", s));
  cv.languages?.forEach((l) => add("language", l.language)); add("service", cv.service); cv.extras?.forEach((s) => add("extra", s));
  if (cv.bilingualPartner) t.push(...tokens(cv.bilingualPartner).map((x) => ({ ...x, kind: "partner-" + x.kind })));
  return t;
}
const norm = (s: string) => s.normalize("NFKC").toLowerCase().replace(/[‎‏‪-‮⁦-⁩­]/g, "").replace(/[״"]/g, '"').replace(/[׳']/g, "'").replace(/[‐-―−־]/g, "-").replace(/\s+/g, "");
const rev = (s: string) => [...s].reverse().join("");
// Whole-string match is used for the DOM (logical order). For PDF text, extractors reorder neutral characters
// (·, brackets, dashes) inside mixed Hebrew/Latin runs, so a field counts as present when every one of its words
// (letters / digits) is in the page text as written; a word found only reversed is reported for a visual check.
// Combining marks (Arabic shadda / tanween, Hebrew niqqud) are dropped or moved by text extraction: compare without them.
const words = (s: string) => (s.normalize("NFKD").replace(/\p{M}/gu, "").normalize("NFKC").toLowerCase().match(/[\p{L}\p{N}]+/gu) ?? []);
// pdftotext also splits Arabic words where Chrome places glyphs one by one ("ف تح"), so a word also counts
// when it is a substring of the page's letters with the spaces removed (hayCompact).
function findTok(hay: string, tok: string, hayWords?: Set<string>, hayCompact?: string): "ok" | "reversed" | "missing" {
  if (hayWords) {
    const w = words(tok);
    const has = (x: string) => hayWords.has(x) || (!!hayCompact && x.length > 1 && hayCompact.includes(x));
    if (w.every(has)) return "ok";
    if (w.every((x) => has(x) || has(rev(x)))) return "reversed";
    return "missing";
  }
  const n = norm(tok);
  if (hay.includes(n)) return "ok";
  if (hay.includes(rev(n))) return "reversed";
  return "missing";
}
const BAD = /\b(undefined|null|NaN)\b|\[__\]|\{\{|TODO|lorem ipsum/i;

// --- run -----------------------------------------------------------------------------------------------
const browser = await chromium.launch({ channel: "chrome", headless: true });
const ctx = await browser.newContext({ viewport: { width: 794, height: 1123 } });
const rows: Array<Record<string, unknown>> = [];
const problems: string[] = [];
const tmp = path.join(out, "_tmp"); fs.mkdirSync(tmp, { recursive: true });
const IMAGE_SET = new Set(["summit|he-long", "ledger|he-long", "atlas|he-long", "junior|he-long", "classic|he-en-bilingual", "sidebar|he-long-fit", "classic|he-short-photo", "sidebar|ar-photo", "executive|he-long", "ats|en-photo", "agency|he-long", "compact|he-mixed", "hybrid|he-mixed", "timeline|en-photo", "boardroom|ar-photo", "rail|he-short-photo", "junior|en-photo", "scorecard|ar-photo"]);

for (const card of CARDS) {
  const { cvTemplate, cvVariant } = normalizeCvTemplateChoice(card);
  for (const [sname, cv, fit] of SAMPLES) {
    const id = `${card}|${sname}`;
    const html = renderCvHtml(cv, { template: cvTemplate, variant: cvVariant, fontCss: fonts, fit });
    if (fit && !html.includes(`font-size: ${fit.fontSize} !important`)) problems.push(`${id}: fit CSS missing from the rendered document`);
    const file = path.join(tmp, `${card}-${sname}.html`); fs.writeFileSync(file, html);
    const page = await ctx.newPage();
    await page.goto(pathToFileURL(file).href);
    if (cvVariant === "designed") await page.waitForSelector("html[data-fit]", { timeout: 15000 }).catch(() => {});
    await page.evaluate(() => document.fonts.ready);
    const dom = await page.evaluate(() => {
      const pg = document.querySelector(".page") as HTMLElement | null;
      // Clipped text: a text element whose box spills out of an ancestor that hides overflow.
      const clipped: string[] = [];
      document.querySelectorAll("body *").forEach((el) => {
        if (!(el as HTMLElement).innerText?.trim() || el.children.length) return;
        const r = el.getBoundingClientRect(); if (!r.width || !r.height) return;
        for (let a = el.parentElement; a; a = a.parentElement) {
          const st = getComputedStyle(a);
          if (/(hidden|clip)/.test(st.overflow + st.overflowX + st.overflowY)) {
            const b = a.getBoundingClientRect();
            if (r.bottom > b.bottom + 2 || r.right > b.right + 2 || r.left < b.left - 2) clipped.push(((el as HTMLElement).innerText || "").trim().slice(0, 50));
            break;
          }
        }
      });
      return { fit: document.documentElement.dataset.fit ?? null, text: document.body.innerText, clipped: [...new Set(clipped)].slice(0, 6), pageScroll: pg ? pg.scrollHeight - pg.clientHeight : 0 };
    });
    const pdf = await page.pdf({ format: "A4", printBackground: true, preferCSSPageSize: true });
    await page.close();
    const doc = await getDocumentProxy(new Uint8Array(pdf));
    // pdftotext keeps the logical (reading) order of Hebrew / Arabic; pdf.js returns visual order. Pages split on .
    const pdfFile = path.join(tmp, `${card}-${sname}.pdf`); fs.writeFileSync(pdfFile, pdf);
    const pagesText = execFileSync("pdftotext", ["-enc", "UTF-8", pdfFile, "-"], { encoding: "utf8" }).split("").slice(0, doc.numPages);
    fs.unlinkSync(pdfFile);
    const pdfAll = norm((pagesText as string[]).join(""));
    const domAll = norm(dom.text);
    const toks = tokens(cv);
    // Photo is not rendered on English CVs and the ATS variant has no photo, by design (cv-templates.ts).
    const missingDom = toks.filter((t) => findTok(domAll, t.text) === "missing").map((t) => `${t.kind}:${t.text.slice(0, 30)}`);
    const pdfWords = new Set(words((pagesText as string[]).join(" ").replace(/[‎‏‪-‮⁦-⁩]/g, " ")));
    const pdfCompact = [...pdfWords].length ? words((pagesText as string[]).join(" ").replace(/[‎‏‪-‮⁦-⁩]/g, " ")).join("") : "";
    const pdfRes = toks.map((t) => ({ t, r: findTok(pdfAll, t.text, pdfWords, pdfCompact) }));
    const missingPdf = pdfRes.filter((x) => x.r === "missing").map((x) => `${x.t.kind}:${x.t.text.slice(0, 30)}`);
    const reversedPdf = pdfRes.filter((x) => x.r === "reversed").map((x) => `${x.t.kind}:${x.t.text.slice(0, 30)}`);
    // Job order in reading order (DOM), using the role titles.
    const roleIdx = cv.work.map((w) => domAll.indexOf(norm(w.position)));
    const orderOk = roleIdx.every((v, i) => v >= 0 && (i === 0 || v > roleIdx[i - 1]));
    const emptyPages = (pagesText as string[]).map((t, i) => (norm(t).length < 5 ? i + 1 : 0)).filter(Boolean);
    const phoneDigits = (cv.basics.phone ?? "").replace(/\D/g, "").replace(/^972/, "0");
    const phoneTogether = !phoneDigits || pdfAll.replace(/[-+()]/g, "").includes(phoneDigits.replace(/^0/, "")) ;
    const maxPages = (cvVariant === "ats" ? 3 : 2) * (cv.bilingualPartner ? 2 : 1);
    const bad = BAD.test(dom.text) || BAD.test((pagesText as string[]).join(" "));
    const row = { card, sample: sname, fit: dom.fit, pdfPages: doc.numPages, missingDom: missingDom.length, missingPdf: missingPdf.length, reversedPdf: reversedPdf.length, orderOk, clipped: dom.clipped.length, emptyPages: emptyPages.length, phoneTogether, bad };
    rows.push(row);
    const issues: string[] = [];
    if (missingDom.length) issues.push(`missing in preview/DOM: ${missingDom.join(" | ")}`);
    if (missingPdf.length) issues.push(`missing in PDF: ${missingPdf.join(" | ")}`);
    if (reversedPdf.length) issues.push(`only reversed in PDF text (inspect visually): ${reversedPdf.join(" | ")}`);
    if (!orderOk) issues.push(`job order changed: ${JSON.stringify(roleIdx)}`);
    if (dom.clipped.length) issues.push(`clipped: ${dom.clipped.join(" | ")}`);
    if (dom.fit === "over") issues.push("data-fit=over (content cut at the end of the page)");
    if (emptyPages.length) issues.push(`empty PDF page(s): ${emptyPages.join(",")}`);
    if (doc.numPages > maxPages) issues.push(`${doc.numPages} pages (layout allows ${maxPages})`);
    if (!phoneTogether) issues.push("phone digits split in the PDF text");
    if (bad) issues.push("placeholder / undefined text");
    if (issues.length) problems.push(`${id}: ${issues.join(" ;; ")}`);
    if (wantImages && IMAGE_SET.has(id)) {
      for (let p = 1; p <= Math.min(doc.numPages, 2); p++) {
        const png = await renderPageAsImage(new Uint8Array(pdf), p, { canvasImport: () => import("@napi-rs/canvas"), scale: 1.3 });
        fs.writeFileSync(path.join(out, `pdf-${card}-${sname}-p${p}.png`), Buffer.from(png));
      }
      fs.writeFileSync(path.join(out, `pdf-${card}-${sname}.pdf`), pdf);
    }
    fs.unlinkSync(file);
  }
}
await browser.close();
fs.rmSync(tmp, { recursive: true, force: true });

// --- Word ----------------------------------------------------------------------------------------------
const docxRows: Array<Record<string, unknown>> = [];
for (const [sname, cv] of SAMPLES) {
  if (sname === "he-long-fit") continue; // same content as he-long; the Word file has no layout options
  const bytes = await cvToDocx(cv);
  const zip = await JSZip.loadAsync(bytes);
  const xml = (await zip.file("word/document.xml")?.async("string")) ?? "";
  const text = [...xml.matchAll(/<w:t(?:\s[^>]*)?>([^<]*)<\/w:t>/g)].map((m) => m[1].replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&apos;/g, "'")).join("");
  const all = norm(text);
  const missing = tokens(cv).filter((t) => findTok(all, t.text) === "missing").map((t) => `${t.kind}:${t.text.slice(0, 30)}`);
  const idx = cv.work.map((w) => all.indexOf(norm(w.position)));
  const orderOk = idx.every((v, i) => v >= 0 && (i === 0 || v > idx[i - 1]));
  const rtl = cv.lang !== "en" ? /<w:bidi\/>|<w:bidi w:val="(1|true)"\/>|<w:rtl\/>/.test(xml) : true;
  const row = { sample: sname, bytes: bytes.byteLength, zipOk: !!zip.file("word/document.xml"), missing: missing.length, orderOk, rtl, bad: BAD.test(text) };
  docxRows.push(row);
  if (missing.length || !orderOk || !rtl || row.bad || !row.zipOk) problems.push(`docx|${sname}: missing ${missing.join(" | ")}; order ${orderOk}; rtl ${rtl}; bad ${row.bad}`);
}

fs.writeFileSync(path.join(out, "parity-report.json"), JSON.stringify({ cards: CARDS.length, samples: SAMPLES.map((s) => s[0]), rows, docx: docxRows, problems }, null, 1));
console.log(`cards ${CARDS.length} x samples ${SAMPLES.length} = ${rows.length} renders; docx ${docxRows.length}; problems ${problems.length}`);
for (const p of problems) console.log("  - " + p);
