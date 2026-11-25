/**
 * ספר נספחים — one court-ready PDF for a small claim / statement of defense:
 * cover, table of contents with page numbers, a "נספח N" divider before each
 * exhibit, the customer's own PDFs and images merged in, and "עמוד X מתוך Y"
 * on every page. Files that cannot go into a PDF (audio, video, unsupported
 * images) get a divider that says they are filed separately.
 *
 * Hebrew: pdf-lib neither shapes nor reorders RTL text, so strings are turned
 * into visual order by visualRtl() and drawn right-aligned with an embedded
 * Hebrew-capable font (Liberation Sans, SIL OFL - public/fonts).
 */
import { PDFDocument, rgb, type PDFFont, type PDFPage } from "pdf-lib";
import fontkit from "@pdf-lib/fontkit";

export interface ExhibitInput {
  /** Display name, e.g. the original filename without extension. */
  title: string;
  filename: string;
  mimeType: string;
  bytes: Uint8Array | null;
}

export interface BundleMeta {
  role: "plaintiff" | "defendant";
  claimantName: string;
  respondentName: string;
  generatedAtHe: string;
}

export interface BundleFonts {
  regular: Uint8Array;
  bold: Uint8Array;
}

const A4: [number, number] = [595.28, 841.89];
const MARGIN = 56;
const NAVY = rgb(0.06, 0.09, 0.16);
const SLATE = rgb(0.28, 0.33, 0.41);
const LINE = rgb(0.85, 0.87, 0.9);
const TOC_ROWS_PER_PAGE = 26;

const HEBREW = /[֐-׿]/;

/**
 * Prepares an RTL line for pdf-lib + fontkit. fontkit lays out a string that
 * contains Hebrew right-to-left as a whole, which also flips any digits and
 * Latin words inside it; so those runs are pre-reversed here and Hebrew is
 * left in logical order. Pure-LTR strings are returned unchanged.
 */
export function visualRtl(text: string): string {
  if (!HEBREW.test(text)) return text;
  // An LTR run starts and ends with a letter or digit and may hold spaces and
  // number/URL punctuation inside ("like this one", "1.9.2025", "5,000").
  // Punctuation at its edges ("-" in "מ-1.9", "," after a date) stays RTL.
  const LTR = /[A-Za-z0-9](?:[A-Za-z0-9@_.\-/:%, ]*[A-Za-z0-9%])?/g;
  const MIRROR: Record<string, string> = { "(": ")", ")": "(", "[": "]", "]": "[", "{": "}", "}": "{", "<": ">", ">": "<" };
  let out = "";
  let last = 0;
  for (const m of text.matchAll(LTR)) {
    out += text.slice(last, m.index).replace(/[()[\]{}<>]/g, (c) => MIRROR[c]);
    out += [...m[0]].reverse().join("");
    last = (m.index ?? 0) + m[0].length;
  }
  return out + text.slice(last).replace(/[()[\]{}<>]/g, (c) => MIRROR[c]);
}

/** Filename -> readable exhibit title ("צילום_חשבונית-מרץ.pdf" -> "צילום חשבונית מרץ"). */
export function exhibitTitleFromFilename(filename: string): string {
  const base = filename.replace(/\.[A-Za-z0-9]{1,5}$/, "");
  const clean = base.replace(/[_\-]+/g, " ").replace(/\s+/g, " ").trim();
  return clean || "מסמך";
}

type Kind = "pdf" | "jpg" | "png" | "other";

function kindOf(ex: ExhibitInput): Kind {
  const m = ex.mimeType.toLowerCase();
  const f = ex.filename.toLowerCase();
  if (m === "application/pdf" || f.endsWith(".pdf")) return "pdf";
  if (m === "image/jpeg" || /\.jpe?g$/.test(f)) return "jpg";
  if (m === "image/png" || f.endsWith(".png")) return "png";
  return "other";
}

function drawRight(page: PDFPage, text: string, y: number, font: PDFFont, size: number, color = NAVY, rightX = A4[0] - MARGIN) {
  const visual = visualRtl(text);
  page.drawText(visual, { x: rightX - font.widthOfTextAtSize(visual, size), y, size, font, color });
}

function drawCenter(page: PDFPage, text: string, y: number, font: PDFFont, size: number, color = NAVY) {
  const visual = visualRtl(text);
  const { width } = page.getSize();
  page.drawText(visual, { x: (width - font.widthOfTextAtSize(visual, size)) / 2, y, size, font, color });
}

/** Cut a Hebrew line so it fits the given width (adds "…"). */
function fit(text: string, font: PDFFont, size: number, maxWidth: number): string {
  if (font.widthOfTextAtSize(visualRtl(text), size) <= maxWidth) return text;
  let t = text;
  while (t.length > 1 && font.widthOfTextAtSize(visualRtl(t + "…"), size) > maxWidth) t = t.slice(0, -1);
  return t + "…";
}

interface Prepared {
  ex: ExhibitInput;
  kind: Kind;
  pdf?: PDFDocument;
  contentPages: number;
  note?: string;
}

async function prepare(ex: ExhibitInput): Promise<Prepared> {
  const kind = kindOf(ex);
  if (!ex.bytes || ex.bytes.length === 0) return { ex, kind: "other", contentPages: 0, note: "הקובץ לא נמצא במערכת — יוגש בנפרד." };
  if (kind === "pdf") {
    try {
      const pdf = await PDFDocument.load(ex.bytes, { ignoreEncryption: true });
      return { ex, kind, pdf, contentPages: pdf.getPageCount() };
    } catch {
      return { ex, kind: "other", contentPages: 0, note: "קובץ ה-PDF פגום או מוגן — יוגש בנפרד." };
    }
  }
  if (kind === "jpg" || kind === "png") return { ex, kind, contentPages: 1 };
  return { ex, kind, contentPages: 0, note: "קובץ שאינו מסמך או תמונה (למשל שמע/וידאו) — יוגש בנפרד." };
}

export async function buildExhibitsBundle(meta: BundleMeta, exhibits: ExhibitInput[], fonts: BundleFonts): Promise<Uint8Array> {
  const doc = await PDFDocument.create();
  doc.registerFontkit(fontkit);
  const regular = await doc.embedFont(fonts.regular, { subset: true });
  const bold = await doc.embedFont(fonts.bold, { subset: true });
  doc.setTitle("ספר נספחים");
  doc.setCreator("על האספלט — al-haasfalt.com");

  const prepared = await Promise.all(exhibits.map(prepare));
  const tocPages = Math.max(1, Math.ceil(prepared.length / TOC_ROWS_PER_PAGE));
  // Page numbers: cover (1) + TOC pages, then per exhibit a divider + its content.
  let next = 1 + tocPages + 1;
  const startPage = prepared.map((p) => {
    const at = next;
    next += 1 + p.contentPages;
    return at;
  });

  const partyA = meta.role === "plaintiff" ? "התובע/ת" : "הנתבע/ת";
  const partyB = meta.role === "plaintiff" ? "הנתבע/ת" : "התובע/ת";

  // Cover
  const cover = doc.addPage(A4);
  drawCenter(cover, "ספר נספחים", 600, bold, 34);
  drawCenter(cover, meta.role === "plaintiff" ? "לכתב התביעה בבית המשפט לתביעות קטנות" : "לכתב ההגנה בבית המשפט לתביעות קטנות", 565, regular, 15, SLATE);
  drawCenter(cover, `${partyA}: ${meta.claimantName || "—"}`, 500, bold, 16);
  drawCenter(cover, "נגד", 474, regular, 13, SLATE);
  drawCenter(cover, `${partyB}: ${meta.respondentName || "—"}`, 448, bold, 16);
  drawCenter(cover, `מספר נספחים: ${prepared.length}`, 390, regular, 13, SLATE);
  drawCenter(cover, `הופק: ${meta.generatedAtHe}`, 368, regular, 11, SLATE);
  drawCenter(cover, "מסמך עזר שהופק בכלי טכנולוגי לשירות עצמי. האחריות לבדיקת הנספחים והגשתם על המשתמש.", 90, regular, 9, SLATE);

  // Table of contents
  for (let t = 0; t < tocPages; t++) {
    const page = doc.addPage(A4);
    drawRight(page, t === 0 ? "תוכן עניינים — נספחים" : "תוכן עניינים — המשך", A4[1] - MARGIN - 10, bold, 20);
    let y = A4[1] - MARGIN - 60;
    for (let i = t * TOC_ROWS_PER_PAGE; i < Math.min(prepared.length, (t + 1) * TOC_ROWS_PER_PAGE); i++) {
      const p = prepared[i];
      const label = `נספח ${i + 1}`;
      drawRight(page, label, y, bold, 12);
      const titleRight = A4[0] - MARGIN - 70;
      drawRight(page, fit(p.ex.title, regular, 12, titleRight - MARGIN - 70), y, regular, 12, NAVY, titleRight);
      const pageLabel = `עמ׳ ${startPage[i]}`;
      const visual = visualRtl(pageLabel);
      page.drawText(visual, { x: MARGIN, y, size: 12, font: regular, color: SLATE });
      page.drawLine({ start: { x: MARGIN, y: y - 7 }, end: { x: A4[0] - MARGIN, y: y - 7 }, thickness: 0.5, color: LINE });
      y -= 26;
    }
  }

  // Exhibits
  for (let i = 0; i < prepared.length; i++) {
    const p = prepared[i];
    const divider = doc.addPage(A4);
    drawCenter(divider, `נספח ${i + 1}`, 470, bold, 40);
    drawCenter(divider, fit(p.ex.title, regular, 16, A4[0] - 2 * MARGIN), 425, regular, 16, SLATE);
    if (p.note) drawCenter(divider, p.note, 380, regular, 12, SLATE);

    if (p.kind === "pdf" && p.pdf) {
      const copied = await doc.copyPages(p.pdf, p.pdf.getPageIndices());
      copied.forEach((pg) => doc.addPage(pg));
    } else if ((p.kind === "jpg" || p.kind === "png") && p.ex.bytes) {
      const page = doc.addPage(A4);
      try {
        const img = p.kind === "jpg" ? await doc.embedJpg(p.ex.bytes) : await doc.embedPng(p.ex.bytes);
        const maxW = A4[0] - 2 * MARGIN;
        const maxH = A4[1] - 2 * MARGIN - 30;
        const scale = Math.min(maxW / img.width, maxH / img.height, 1);
        const w = img.width * scale;
        const h = img.height * scale;
        page.drawImage(img, { x: (A4[0] - w) / 2, y: (A4[1] - h) / 2 + 10, width: w, height: h });
      } catch {
        drawCenter(page, "לא ניתן היה להציג את התמונה — תוגש בנפרד.", 420, regular, 13, SLATE);
      }
    }
  }

  // Page numbers on every page (including the customer's own PDF pages).
  const total = doc.getPageCount();
  doc.getPages().forEach((page, idx) => {
    const { width } = page.getSize();
    const label = visualRtl(`עמוד ${idx + 1} מתוך ${total}`);
    const size = 9;
    page.drawText(label, { x: (width - regular.widthOfTextAtSize(label, size)) / 2, y: 22, size, font: regular, color: SLATE });
  });

  return doc.save();
}
