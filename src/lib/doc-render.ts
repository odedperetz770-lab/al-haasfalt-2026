/**
 * One document engine for every delivered document: the finished HTML page is
 * read into simple blocks (headings, paragraphs, bullets) and written as a real
 * Word file (right-to-left, w:bidi / w:rtl) or a real PDF (Hebrew font, RTL
 * lines). Every file carries the business line in its footer.
 */
import { AlignmentType, BorderStyle, Document, Footer, Header, ImageRun, Packer, Paragraph, TextRun } from "docx";
import { PDFDocument, rgb, type PDFFont, type PDFPage } from "pdf-lib";
import fontkit from "@pdf-lib/fontkit";
import { visualRtl } from "./exhibits-bundle";
import { BUSINESS_FOOTER_TEXT } from "./ops-contacts";
import { FILE_FOOTER_NOTICE, LEGAL_SHIELD_FOOTER_NOTICE } from "../content/disclaimers";

export type DocBlock =
  | { t: "h1" | "h2" | "h3" | "p" | "li"; s: string }
  /** An image marked for the files (<img data-doc-image src=...>). The caller loads `data` (PNG / JPEG); without it the image is skipped. */
  | { t: "img"; src: string; alt: string; data?: Uint8Array };

/** Only images marked for the files are read; every other image stays a page-only picture. */
const DOC_IMAGE = /<img\b[^>]*\bdata-doc-image\b[^>]*>/gi;

/** Pixel size of a PNG or JPEG, read from its header. Null for anything else. */
export function imageSize(data: Uint8Array): { w: number; h: number; type: "png" | "jpg" } | null {
  if (data[0] === 0x89 && data[1] === 0x50 && data.length > 24) {
    const v = new DataView(data.buffer, data.byteOffset, data.byteLength);
    return { w: v.getUint32(16), h: v.getUint32(20), type: "png" };
  }
  if (data[0] === 0xff && data[1] === 0xd8) {
    let i = 2;
    while (i + 9 < data.length) {
      if (data[i] !== 0xff) { i++; continue; }
      const marker = data[i + 1];
      const len = (data[i + 2] << 8) | data[i + 3];
      if (marker >= 0xc0 && marker <= 0xcf && marker !== 0xc4 && marker !== 0xc8 && marker !== 0xcc) {
        return { h: (data[i + 5] << 8) | data[i + 6], w: (data[i + 7] << 8) | data[i + 8], type: "jpg" };
      }
      i += 2 + len;
    }
  }
  return null;
}

const ENTITIES: Record<string, string> = { amp: "&", lt: "<", gt: ">", quot: '"', "#39": "'", apos: "'", nbsp: " ", middot: "·", rlm: "", lrm: "", mdash: "—", ndash: "–", hellip: "…", shy: "" };

function decode(s: string): string {
  return s
    .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n)))
    .replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16)))
    .replace(/&([a-z#0-9]+);/gi, (m, k) => (k.toLowerCase() in ENTITIES ? ENTITIES[k.toLowerCase()] : m));
}

function clean(s: string): string {
  return decode(s.replace(/<br\s*\/?>/gi, "\n").replace(/<[^>]+>/g, ""))
    .replace(/[ \t ]+/g, " ")
    .replace(/ *\n */g, "\n")
    .trim();
}

/** Reads the document page into blocks. Toolbars, scripts, styles and buttons are skipped. */
export function htmlToBlocks(html: string): DocBlock[] {
  let body = html.match(/<body[^>]*>([\s\S]*)<\/body>/i)?.[1] ?? html;
  body = body
    .replace(/<(script|style|noscript|svg|button|form|iframe|template)\b[\s\S]*?<\/\1>/gi, "")
    .replace(/<div class="ah-doc-bar"[\s\S]*?<\/div>/i, "")
    .replace(/<!--[\s\S]*?-->/g, "");
  const blocks: DocBlock[] = [];
  const BLOCK = "h1|h2|h3|h4|li|p|td|th|pre|blockquote|div";
  const hasBlock = new RegExp(`<(${BLOCK})\\b`, "i");
  const kind = (tag: string): DocBlock["t"] => {
    const t = tag.toLowerCase();
    return t === "h1" ? "h1" : t === "h2" ? "h2" : t === "h3" || t === "h4" ? "h3" : t === "li" ? "li" : "p";
  };
  // Text of one block; images marked for the files become their own blocks, in place.
  const pushText = (fragment: string, t: "h1" | "h2" | "h3" | "p" | "li") => {
    let rest = fragment;
    for (const img of fragment.match(DOC_IMAGE) ?? []) {
      const at = rest.indexOf(img);
      const text = clean(rest.slice(0, at));
      if (text) blocks.push({ t, s: text });
      const attr = (name: string) => decode(img.match(new RegExp(`\\b${name}="([^"]*)"`, "i"))?.[1] ?? "");
      blocks.push({ t: "img", src: attr("src"), alt: attr("alt") });
      rest = rest.slice(at + img.length);
    }
    const s = clean(rest);
    if (s) blocks.push({ t, s });
  };
  // Container elements are opened up; leaf elements become one block each.
  const walk = (fragment: string) => {
    const re = new RegExp(`<(${BLOCK})\\b[^>]*>([\\s\\S]*?)<\\/\\1>`, "gi");
    let last = 0;
    for (let m = re.exec(fragment); m; m = re.exec(fragment)) {
      pushText(fragment.slice(last, m.index), "p");
      const [, tag, inner] = m;
      if (tag.toLowerCase() !== "pre" && hasBlock.test(inner)) walk(inner);
      else pushText(inner, kind(tag) as "h1" | "h2" | "h3" | "p" | "li");
      last = re.lastIndex;
    }
    pushText(fragment.slice(last), "p");
  };
  walk(body);
  // Table cells of one row read better as one line.
  return blocks.filter((b, i) => {
    const prev = blocks[i - 1];
    return !(b.t === "p" && prev && prev.t !== "img" && prev.s === b.s);
  });
}

/* ----------------------------- Word (.docx) ------------------------------ */

const NAVY = "1A2A4A";
const AMBER = "F4A236";

function wPara(text: string, opts: Record<string, unknown> = {}, run: Record<string, unknown> = {}): Paragraph {
  const lines = text.split("\n");
  return new Paragraph({
    bidirectional: true,
    alignment: AlignmentType.RIGHT,
    spacing: { after: 100 },
    ...opts,
    children: lines.map((l, i) => new TextRun({ text: l, rightToLeft: true, font: { ascii: "Arial", cs: "Arial", hAnsi: "Arial" }, size: 22, sizeComplexScript: 22, break: i > 0 ? 1 : 0, ...run })),
  });
}

/** `notice`: a fixed line printed in the footer of every page, above the business line (X4 lock 2). */
export async function blocksToDocx(blocks: DocBlock[], meta: { title: string; orderNo?: string | null; notice?: string }): Promise<Uint8Array> {
  const children = blocks.flatMap((b) => {
    if (b.t === "img") {
      const size = b.data ? imageSize(b.data) : null;
      if (!b.data || !size) return [];
      const w = Math.min(450, size.w);
      return [new Paragraph({ alignment: AlignmentType.CENTER, spacing: { before: 120, after: 120 }, children: [new ImageRun({ type: size.type, data: b.data, transformation: { width: w, height: Math.round((size.h / size.w) * w) } })] })];
    }
    switch (b.t) {
      case "h1": return wPara(b.s, { spacing: { before: 120, after: 120 } }, { bold: true, boldComplexScript: true, size: 36, sizeComplexScript: 36, color: NAVY });
      case "h2": return wPara(b.s, { spacing: { before: 240, after: 80 }, border: { bottom: { style: BorderStyle.SINGLE, size: 6, color: "CBD5E1", space: 2 } } }, { bold: true, boldComplexScript: true, size: 26, sizeComplexScript: 26, color: NAVY });
      case "h3": return wPara(b.s, { spacing: { before: 160, after: 60 } }, { bold: true, boldComplexScript: true, size: 23, sizeComplexScript: 23, color: NAVY });
      case "li": return wPara(b.s, { bullet: { level: 0 } });
      default: return wPara(b.s);
    }
  });
  // The long legal shield notice appears ONCE, as the last paragraph of the body (not in every page footer).
  children.push(wPara(LEGAL_SHIELD_FOOTER_NOTICE, { spacing: { before: 240 } }, { size: 16, sizeComplexScript: 16, color: "64748B" }));
  const head = `על האספלט${meta.orderNo ? `   ·   הזמנה ${meta.orderNo}` : ""}`;
  const doc = new Document({
    creator: "על האספלט",
    title: meta.title,
    styles: { default: { document: { run: { font: "Arial", rightToLeft: true } } } },
    sections: [{
      properties: { page: { margin: { top: 1000, bottom: 1100, left: 900, right: 900 } } },
      headers: { default: new Header({ children: [wPara(head, { border: { bottom: { style: BorderStyle.SINGLE, size: 18, color: AMBER, space: 4 } } }, { bold: true, boldComplexScript: true, color: NAVY, size: 24, sizeComplexScript: 24 })] }) },
      footers: {
        default: new Footer({
          children: [
            wPara(FILE_FOOTER_NOTICE, { alignment: AlignmentType.CENTER, spacing: { after: 20 } }, { size: 12, sizeComplexScript: 12, color: "64748B" }),
            ...(meta.notice && meta.notice !== LEGAL_SHIELD_FOOTER_NOTICE && meta.notice !== FILE_FOOTER_NOTICE ? [wPara(meta.notice, { alignment: AlignmentType.CENTER, spacing: { after: 30 } }, { size: 13, sizeComplexScript: 13, color: "64748B" })] : []),
            wPara(BUSINESS_FOOTER_TEXT, { alignment: AlignmentType.CENTER }, { size: 16, sizeComplexScript: 16, color: "64748B" })
          ]
        })
      },
      children,
    }],
  });
  return new Uint8Array(await Packer.toArrayBuffer(doc));
}

/* --------------------------------- PDF ----------------------------------- */

const A4: [number, number] = [595.28, 841.89];
const MARGIN = 48;
const COLORS = { navy: rgb(0.1, 0.165, 0.29), text: rgb(0.12, 0.16, 0.23), muted: rgb(0.39, 0.45, 0.55), amber: rgb(0.96, 0.64, 0.21) };

/** Splits logical text into lines that fit the width (measured in visual order). */
function wrap(text: string, font: PDFFont, size: number, width: number): string[] {
  const out: string[] = [];
  for (const para of text.split("\n")) {
    let line = "";
    for (const word of para.split(/\s+/).filter(Boolean)) {
      const next = line ? `${line} ${word}` : word;
      if (font.widthOfTextAtSize(visualRtl(next), size) <= width) {
        line = next;
      } else {
        if (line) out.push(line);
        line = word;
      }
    }
    out.push(line);
  }
  return out;
}

export async function blocksToPdf(blocks: DocBlock[], meta: { title: string; orderNo?: string | null; notice?: string }, fonts: { regular: ArrayBuffer; bold: ArrayBuffer }): Promise<Uint8Array> {
  const doc = await PDFDocument.create();
  doc.registerFontkit(fontkit);
  doc.setTitle(meta.title);
  doc.setCreator("על האספלט");
  const regular = await doc.embedFont(fonts.regular, { subset: true });
  const bold = await doc.embedFont(fonts.bold, { subset: true });
  const width = A4[0] - MARGIN * 2;
  const right = A4[0] - MARGIN;
  let page: PDFPage = doc.addPage(A4);
  let y = 0;

  const header = (p: PDFPage) => {
    const label = visualRtl("על האספלט");
    p.drawText(label, { x: right - bold.widthOfTextAtSize(label, 14), y: A4[1] - 40, size: 14, font: bold, color: COLORS.navy });
    if (meta.orderNo) {
      const o = visualRtl(`הזמנה ${meta.orderNo}`);
      p.drawText(o, { x: MARGIN, y: A4[1] - 38, size: 9, font: regular, color: COLORS.muted });
    }
    p.drawRectangle({ x: MARGIN, y: A4[1] - 50, width, height: 2, color: COLORS.amber });
    y = A4[1] - 74;
  };
  header(page);

  // The immutable legal shield notice sits above the footer line on every page; the text stops above it.
  const fullNotice = [FILE_FOOTER_NOTICE, meta.notice]
    .filter((v): v is string => Boolean(v) && (v === FILE_FOOTER_NOTICE || v !== LEGAL_SHIELD_FOOTER_NOTICE))
    .filter((v, idx, arr) => arr.indexOf(v) === idx)
    .join("\n");
  const noticeSize = 6;
  const noticeLines = wrap(fullNotice, regular, noticeSize, width);
  const noticeLead = noticeSize * 1.35;
  const bottomLimit = MARGIN + 24 + (noticeLines.length ? noticeLines.length * noticeLead + 7 : 0);

  const ensure = (needed: number) => {
    if (y - needed < bottomLimit) {
      page = doc.addPage(A4);
      header(page);
    }
  };

  for (const b of blocks) {
    if (b.t === "img") {
      const size = b.data ? imageSize(b.data) : null;
      if (!b.data || !size) continue;
      const img = size.type === "png" ? await doc.embedPng(b.data) : await doc.embedJpg(b.data);
      const w = Math.min(width, 320, size.w);
      const h = (size.h / size.w) * w;
      ensure(h + 12);
      page.drawImage(img, { x: (A4[0] - w) / 2, y: y - h + 10, width: w, height: h });
      y -= h + 14;
      continue;
    }
    const font = b.t === "p" || b.t === "li" ? regular : bold;
    const size = b.t === "h1" ? 18 : b.t === "h2" ? 14 : b.t === "h3" ? 12 : 10.5;
    const lead = size * 1.55;
    const indent = b.t === "li" ? 12 : 0;
    const lines = wrap(b.s, font, size, width - indent);
    if (b.t === "h1" || b.t === "h2") y -= size * 0.6;
    for (let i = 0; i < lines.length; i++) {
      ensure(lead);
      const v = visualRtl(lines[i]);
      page.drawText(v, { x: right - indent - font.widthOfTextAtSize(v, size), y, size, font, color: b.t.startsWith("h") ? COLORS.navy : COLORS.text });
      if (b.t === "li" && i === 0) page.drawText("•", { x: right - 6, y, size, font: regular, color: COLORS.text });
      y -= lead;
    }
    if (b.t === "h2") {
      page.drawRectangle({ x: MARGIN, y: y + lead * 0.45, width, height: 0.6, color: rgb(0.8, 0.84, 0.88) });
    }
    y -= b.t === "li" ? 1 : 5;
  }

  // The legal shield notice is drawn ONCE, after the last content block (regular, small, muted).
  {
    const shieldSize = 8;
    const shieldLead = shieldSize * 1.5;
    const shieldLines = wrap(LEGAL_SHIELD_FOOTER_NOTICE, regular, shieldSize, width);
    y -= 12;
    ensure(shieldLead * shieldLines.length);
    for (const line of shieldLines) {
      ensure(shieldLead);
      const v = visualRtl(line);
      page.drawText(v, { x: right - regular.widthOfTextAtSize(v, shieldSize), y, size: shieldSize, font: regular, color: COLORS.muted });
      y -= shieldLead;
    }
  }

  const pages = doc.getPages();
  pages.forEach((p, i) => {
    const text = visualRtl(`${BUSINESS_FOOTER_TEXT} · עמוד ${i + 1} מתוך ${pages.length}`);
    const size = 7.5;
    p.drawText(text, { x: (A4[0] - regular.widthOfTextAtSize(text, size)) / 2, y: 26, size, font: regular, color: COLORS.muted });
    noticeLines.forEach((line, k) => {
      const v = visualRtl(line);
      p.drawText(v, { x: (A4[0] - regular.widthOfTextAtSize(v, noticeSize)) / 2, y: 26 + 9 + (noticeLines.length - k) * noticeLead - noticeLead + 2, size: noticeSize, font: regular, color: COLORS.muted });
    });
  });
  return doc.save();
}
