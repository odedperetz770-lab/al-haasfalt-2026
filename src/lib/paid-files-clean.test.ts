import assert from "node:assert/strict";
import fs from "node:fs";
import JSZip from "jszip";
import { PDFDocument } from "pdf-lib";
import { htmlToBlocks, blocksToDocx, blocksToPdf } from "./doc-render.ts";
import { draftPdfDocument, DRAFT_WATERMARK_TEXT } from "./draft-pdf.ts";
import { FILE_FOOTER_NOTICE } from "../content/disclaimers.ts";

// 1. Preview PDF keeps the diagonal "על האספלט" watermark.
const previewHtml = draftPdfDocument({
  bodyHtml: "<p>תוכן תביעה לדוגמה</p>",
  title: "תצוגה מקדימה",
  lang: "he",
  stylesheets: [],
  fontCss: "",
  watermark: DRAFT_WATERMARK_TEXT,
});
assert.ok(previewHtml.includes("draft-watermark"), "preview includes watermark div");
assert.ok(previewHtml.includes("על האספלט"), "preview watermark carries על האספלט");

// 2. Paid Word (.docx) has NO watermark and NO "על האספלט" header/footer/creator branding.
const blocks = htmlToBlocks("<h1>כתב תביעה</h1><p>גוף המסמך המלא לאחר תשלום.</p>");
const docxBytes = await blocksToDocx(blocks, { title: "כתב תביעה", orderNo: "AS-123456", notice: FILE_FOOTER_NOTICE });
const zip = await JSZip.loadAsync(docxBytes);
const headerFiles = Object.keys(zip.files).filter((n) => /^word\/header\d*\.xml$/.test(n));
const headerXml = (await Promise.all(headerFiles.map((n) => zip.file(n)!.async("string")))).join("");
const footerXml = (await Promise.all(Object.keys(zip.files).filter((n) => /^word\/footer\d*\.xml$/.test(n)).map((n) => zip.file(n)!.async("string")))).join("");
const coreXml = zip.file("docProps/core.xml") ? await zip.file("docProps/core.xml")!.async("string") : "";
const bodyXml = await zip.file("word/document.xml")!.async("string");

assert.equal(headerFiles.length, 0, "paid docx has no branded page header");
assert.ok(!headerXml.includes("על האספלט"), "paid docx header has no על האספלט");
assert.ok(!footerXml.includes("על האספלט") && !footerXml.includes("al-haasfalt.com"), "paid docx footer has no site branding");
assert.ok(!coreXml.includes("על האספלט"), "paid docx creator metadata has no על האספלט");
for (const wm of ["טיוטה לסקירה", "DEMONSTRATION DRAFT", "draft-watermark"]) {
  assert.ok(!bodyXml.includes(wm) && !headerXml.includes(wm) && !footerXml.includes(wm), `paid docx has no watermark (${wm})`);
}

// 3. Paid PDF has NO watermark and NO "על האספלט" creator/header/footer branding.
const font = (n: string) => fs.readFileSync(new URL(`../../public/fonts/${n}`, import.meta.url)).buffer;
const pdfBytes = await blocksToPdf(blocks, { title: "כתב תביעה", orderNo: "AS-123456", notice: FILE_FOOTER_NOTICE }, {
  regular: font("LiberationSans-Regular.ttf"),
  bold: font("LiberationSans-Bold.ttf"),
});
const pdfDoc = await PDFDocument.load(pdfBytes);
assert.notEqual(pdfDoc.getCreator(), "על האספלט", "paid PDF creator has no על האספלט");

const docRenderSrc = fs.readFileSync(new URL("./doc-render.ts", import.meta.url), "utf8");
assert.ok(!docRenderSrc.includes("doc.setCreator("), "blocksToPdf does not set site creator");
assert.ok(!docRenderSrc.includes("BUSINESS_FOOTER_TEXT"), "doc-render does not stamp BUSINESS_FOOTER_TEXT on paid files");

const workerSrc = fs.readFileSync(new URL("../worker.ts", import.meta.url), "utf8");
const start = workerSrc.indexOf("async function renderDeliveryFile(");
const end = workerSrc.indexOf("\nasync function ", start + 10);
const renderDeliverySrc = workerSrc.slice(start, end);
assert.ok(!renderDeliverySrc.includes("generateWatermarkedLegalPdf"), "paid delivery never calls watermark generator");
assert.ok(!renderDeliverySrc.includes("draftPdfDocument"), "paid delivery never calls draftPdfDocument");
assert.ok(!renderDeliverySrc.includes("al-haasfalt-"), "paid delivery filename has no al-haasfalt- prefix");

console.log("paid-files-clean tests passed");
