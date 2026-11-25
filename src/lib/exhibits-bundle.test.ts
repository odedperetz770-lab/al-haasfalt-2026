import { readFileSync } from "node:fs";
import { PDFDocument, StandardFonts } from "pdf-lib";
import { buildExhibitsBundle, exhibitTitleFromFilename, visualRtl } from "./exhibits-bundle.ts";

function assert(cond: unknown, message: string) {
  if (!cond) throw new Error(message);
}

// fontkit reverses Hebrew lines as a whole, so only digit/Latin runs are pre-reversed.
assert(visualRtl("שלום") === "שלום", "hebrew stays in logical order");
assert(visualRtl("נספח 12") === "נספח 21", "digit runs pre-reversed inside Hebrew lines");
assert(visualRtl("invoice 12") === "invoice 12", "pure LTR untouched");
assert(visualRtl("אישור (PDF)") === "אישור )FDP(", "brackets mirrored, Latin run pre-reversed");
assert(visualRtl("מ-1.9.2025 עד") === "מ-5202.9.1 עד", "edge hyphen stays outside the number run");
assert(visualRtl("מילים like this one כאן") === "מילים eno siht ekil כאן", "multi-word Latin run kept as one run");
assert(exhibitTitleFromFilename("צילום_חשבונית-מרץ.pdf") === "צילום חשבונית מרץ", "title from filename");

const fonts = {
  regular: new Uint8Array(readFileSync(new URL("../../public/fonts/LiberationSans-Regular.ttf", import.meta.url))),
  bold: new Uint8Array(readFileSync(new URL("../../public/fonts/LiberationSans-Bold.ttf", import.meta.url))),
};

// A 2-page customer PDF.
const src = await PDFDocument.create();
const f = await src.embedFont(StandardFonts.Helvetica);
for (let i = 0; i < 2; i++) src.addPage([595, 842]).drawText(`invoice page ${i + 1}`, { x: 50, y: 700, font: f, size: 20 });
const pdfBytes = new Uint8Array(await src.save());
// 1x1 PNG.
const png = Uint8Array.from(atob("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg=="), (c) => c.charCodeAt(0));

const out = await buildExhibitsBundle(
  { role: "plaintiff", claimantName: "ישראל ישראלי", respondentName: "מוסך הדוגמה בע״מ", generatedAtHe: "29.9.2026" },
  [
    { title: "חשבונית המוסך", filename: "invoice.pdf", mimeType: "application/pdf", bytes: pdfBytes },
    { title: "צילום הנזק", filename: "damage.png", mimeType: "image/png", bytes: png },
    { title: "הקלטת שיחה", filename: "call.m4a", mimeType: "audio/mp4", bytes: new Uint8Array([1, 2, 3]) },
    { title: "קובץ פגום", filename: "broken.pdf", mimeType: "application/pdf", bytes: new Uint8Array([1, 2, 3]) },
  ],
  fonts,
);
const bundle = await PDFDocument.load(out);
// cover 1 + toc 1 + (divider+2) + (divider+1) + divider + divider = 9
assert(bundle.getPageCount() === 9, `expected 9 pages, got ${bundle.getPageCount()}`);
if (process.env.EXHIBITS_OUT) (await import("node:fs")).writeFileSync(process.env.EXHIBITS_OUT, out);
console.log("exhibits-bundle tests passed");
