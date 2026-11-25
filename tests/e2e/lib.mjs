// Shared helpers for the core-services E2E suite. Local Worker only (never production).
import { readFileSync, mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { createRequire } from "node:module";

const here = dirname(fileURLToPath(import.meta.url));
const require = createRequire(import.meta.url);
export const BASE = process.env.E2E_BASE || "http://127.0.0.1:8797";
export const ART = join(here, "artifacts");
mkdirSync(ART, { recursive: true });

if (!/^https?:\/\/(127\.0\.0\.1|localhost)(:\d+)?$/.test(BASE)) throw new Error("E2E runs against the local Worker only: " + BASE);

/** The bypass code: env first, then the launch.json arg. Never printed. */
export function bypassCode() {
  if (process.env.E2E_BYPASS_CODE) return process.env.E2E_BYPASS_CODE;
  const candidates = [
    join(here, "../../../../launch.json"),
    "C:/Users/USER/al-haasfalt/.claude/launch.json",
  ];
  for (const f of candidates) {
    try {
      const m = readFileSync(f, "utf8").match(/PAYMENT_TEST_BYPASS_CODE:([^"\s]+)/);
      if (m) return m[1];
    } catch {}
  }
  throw new Error("No bypass code: set E2E_BYPASS_CODE");
}

export const VIEWPORTS = {
  mobile: { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 },
  desktop: { viewport: { width: 1280, height: 800 } },
};

export const BAD_TEXT = [/\bundefined\b/, /\bnull\b/, /\bNaN\b/, /\[object Object\]/, /\?\?\?/, /\uFFFD/];

export const reverseStr = (s) => [...s].reverse().join("");

/** Hebrew text check: the logical word must appear as-is and the reversed form must not. */
export function hebrewChecks(text, words, { perWord = false } = {}) {
  const problems = [];
  const flat = text.replace(new RegExp("\\s+", "g"), " ");
  const lower = flat.toLowerCase();
  // perWord: PDF text layers of RTL lines come out in visual order (right-to-left word order), so a phrase is checked word by word
  // (each word intact, none reversed). Plain text (DOM, DOCX, HTML) is checked as a whole phrase in logical order.
  const splitter = new RegExp("[\\s\\-\"\\u05F4]+");
  const units = perWord ? words.flatMap((w) => w.split(splitter).filter((x) => x.length >= 3)) : words;
  for (const w of units) {
    if (!lower.includes(w.toLowerCase())) problems.push("missing \"" + w + "\"");
    const r = reverseStr(w);
    if (r !== w && flat.includes(r)) problems.push("reversed \"" + w + "\" present");
  }
  if (flat.includes(String.fromCharCode(0xfffd))) problems.push("U+FFFD present");
  if (flat.includes("???")) problems.push("run of ? present");
  return problems;
}

export async function pdfText(buf) {
  const pdfjs = await import("pdfjs-dist/legacy/build/pdf.mjs");
  const doc = await pdfjs.getDocument({ data: new Uint8Array(buf), useSystemFonts: true, verbosity: 0 }).promise;
  let text = "";
  for (let i = 1; i <= doc.numPages; i++) {
    const page = await doc.getPage(i);
    const c = await page.getTextContent();
    text += c.items.map((it) => it.str).join(" ") + "\n";
  }
  return { pages: doc.numPages, text };
}

export async function docxText(buf) {
  const mammoth = require("mammoth");
  const r = await mammoth.extractRawText({ buffer: Buffer.from(buf) });
  return { text: r.value };
}

/** Real Hebrew CV fixtures (docx + pdf), generated at runtime. */
export async function makeCvFixtures(person) {
  const { Document, Packer, Paragraph, TextRun, HeadingLevel } = require("docx");
  const rtl = (t, opts = {}) => new Paragraph({ bidirectional: true, children: [new TextRun({ text: t, rightToLeft: true, ...opts })] });
  const lines = person.cvLines;
  const doc = new Document({
    sections: [{ children: [
      new Paragraph({ bidirectional: true, heading: HeadingLevel.HEADING_1, children: [new TextRun({ text: person.name, rightToLeft: true, bold: true })] }),
      rtl(`טלפון: ${person.phone} | דוא"ל: ${person.email}`),
      ...lines.map((l) => rtl(l)),
    ] }],
  });
  const docxBuf = Buffer.from(await Packer.toBuffer(doc));
  const docxPath = join(ART, "fixture-cv.docx");
  writeFileSync(docxPath, docxBuf);

  // PDF with Latin-safe text only (pdf-lib standard fonts cannot draw Hebrew); used for the "PDF accepted" path.
  const { PDFDocument, StandardFonts } = require("pdf-lib");
  const pdf = await PDFDocument.create();
  const font = await pdf.embedFont(StandardFonts.Helvetica);
  const page = pdf.addPage([595, 842]);
  const en = [
    "Field sales agent CV", "Experience: Field sales agent 2019-2024, B2B accounts, 25 new accounts opened,",
    "monthly quota reached 11 of 12 months. Education: Sales diploma 2018. Skills: CRM, Excel, negotiation.",
    "Languages: Hebrew (native), English (good). Driving license B, company car.",
  ];
  en.forEach((l, i) => page.drawText(l, { x: 40, y: 780 - i * 22, size: 11, font }));
  const pdfPath = join(ART, "fixture-cv.pdf");
  writeFileSync(pdfPath, Buffer.from(await pdf.save()));
  return { docxPath, pdfPath };
}

/** Tiny valid PNG/JPEG-like ticket image (white page with some text drawn via canvas is not available): use pdf-lib PDF as the ticket. */
export async function makeTicketPdf() {
  const { PDFDocument, StandardFonts } = require("pdf-lib");
  const pdf = await PDFDocument.create();
  const font = await pdf.embedFont(StandardFonts.Helvetica);
  const page = pdf.addPage([595, 842]);
  ["Traffic ticket (test fixture)", "Ticket no: 123456789", "Plate: 12345678", "Fine: 500 NIS", "Date: 12.03.2026 08:40"]
    .forEach((l, i) => page.drawText(l, { x: 40, y: 780 - i * 24, size: 13, font }));
  const p = join(ART, "fixture-ticket.pdf");
  writeFileSync(p, Buffer.from(await pdf.save()));
  return p;
}

export async function makePhotoPng(name, size = 480) {
  // Solid PNG, big enough (>=300px) for the CV photo box.
  const zlib = require("node:zlib");
  const w = size, h = size;
  const raw = Buffer.alloc((w * 3 + 1) * h);
  for (let y = 0; y < h; y++) { raw[y * (w * 3 + 1)] = 0; for (let x = 0; x < w; x++) { const o = y * (w * 3 + 1) + 1 + x * 3; raw[o] = 180; raw[o + 1] = 150 + (y % 60); raw[o + 2] = 120; } }
  const crc = (buf) => { let c, crcv = 0xffffffff; for (let n = 0; n < buf.length; n++) { c = (crcv ^ buf[n]) & 0xff; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; crcv = (crcv >>> 8) ^ c; } return (crcv ^ 0xffffffff) >>> 0; };
  const chunk = (type, data) => { const len = Buffer.alloc(4); len.writeUInt32BE(data.length); const td = Buffer.concat([Buffer.from(type), data]); const c = Buffer.alloc(4); c.writeUInt32BE(crc(td)); return Buffer.concat([len, td, c]); };
  const ihdr = Buffer.alloc(13); ihdr.writeUInt32BE(w, 0); ihdr.writeUInt32BE(h, 4); ihdr[8] = 8; ihdr[9] = 2;
  const png = Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk("IHDR", ihdr), chunk("IDAT", zlib.deflateSync(raw)), chunk("IEND", Buffer.alloc(0))]);
  const p = join(ART, name);
  writeFileSync(p, png);
  return p;
}

export function sleep(ms) { return new Promise((r) => setTimeout(r, ms)); }

/** One second of silence as a valid 8 kHz mono WAV (an audio evidence fixture). */
export function makeWav(name = "fixture-audio.wav") {
  const sr = 8000, n = sr, data = Buffer.alloc(n * 2);
  const h = Buffer.alloc(44);
  h.write("RIFF", 0); h.writeUInt32LE(36 + data.length, 4); h.write("WAVEfmt ", 8); h.writeUInt32LE(16, 16); h.writeUInt16LE(1, 20); h.writeUInt16LE(1, 22);
  h.writeUInt32LE(sr, 24); h.writeUInt32LE(sr * 2, 28); h.writeUInt16LE(2, 32); h.writeUInt16LE(16, 34); h.write("data", 36); h.writeUInt32LE(data.length, 40);
  const p = join(ART, name);
  writeFileSync(p, Buffer.concat([h, data]));
  return p;
}
