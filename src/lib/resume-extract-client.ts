/**
 * Client-side (browser only) text extraction from an uploaded PDF/DOCX,
 * run before the file is sent to the Worker. This exists because Cloudflare
 * Workers' runtime doesn't reliably support the Node APIs that server-side
 * parsers like pdf-parse/mammoth (Node build) depend on - see the audit note
 * in wrangler.jsonc / DEPLOYMENT.md. Extracting here sidesteps that
 * entirely: the Worker only ever receives plain text + the original file.
 *
 * Both libraries are dynamically imported so they never load for a visitor
 * who doesn't use the upload form.
 */

export interface ExtractResult {
  text: string;
  /** True if extraction produced no usable text (e.g. a scanned/image-only PDF) - the caller should still let the submission through, just without an ATS result. */
  empty: boolean;
}

interface PdfTextItem {
  str?: string;
  hasEOL?: boolean;
  width?: number;
  height?: number;
  transform?: number[];
}

/**
 * Joins pdf.js text items the way the page shows them. Joining every item with a space
 * (the old way) put all of a page on one line and split some PDFs (Canva and other
 * designers export a run per glyph) into "0 5 2 - 1 2 3...", so the phone was not found
 * and the name on the first line was never seen. Here a new line starts where the PDF
 * moves to a new line, and a space is added only where there is a visible gap.
 */
export function pdfItemsToText(items: PdfTextItem[]): string {
  let out = "";
  let prev: { x0: number; x1: number; y: number; h: number } | null = null;
  for (const it of items) {
    const str = typeof it.str === "string" ? it.str : "";
    const t = it.transform;
    if (!t || t.length < 6) {
      out += str + (it.hasEOL ? "\n" : "");
      continue;
    }
    const x0 = t[4];
    const w = Math.abs(it.width ?? 0);
    const y = t[5];
    const h = Math.abs(it.height || t[3] || 10);
    const cur = { x0, x1: x0 + w, y, h };
    if (str) {
      if (prev && !out.endsWith("\n")) {
        if (Math.abs(cur.y - prev.y) > Math.max(prev.h, h) * 0.6) out += "\n";
        else {
          // Gap in either reading direction (Hebrew runs right to left).
          const gap = Math.min(Math.abs(cur.x0 - prev.x1), Math.abs(prev.x0 - cur.x1));
          if (gap > h * 0.18 && !out.endsWith(" ") && !str.startsWith(" ")) out += " ";
        }
      }
      out += str;
      prev = cur;
    }
    if (it.hasEOL) {
      out += "\n";
    }
  }
  return out.replace(/[ \t]+\n/g, "\n").replace(/\n{3,}/g, "\n\n");
}

async function extractPdfText(file: File): Promise<ExtractResult> {
  const pdfjsLib = await import("pdfjs-dist");
  const workerUrl = (await import("pdfjs-dist/build/pdf.worker.min.mjs?url")).default;
  pdfjsLib.GlobalWorkerOptions.workerSrc = workerUrl;

  const buffer = await file.arrayBuffer();
  const pdf = await pdfjsLib.getDocument({ data: buffer }).promise;

  const pageTexts: string[] = [];
  for (let pageNum = 1; pageNum <= pdf.numPages; pageNum++) {
    const page = await pdf.getPage(pageNum);
    const content = await page.getTextContent();
    pageTexts.push(pdfItemsToText(content.items as PdfTextItem[]));
  }

  const text = pageTexts.join("\n").trim();
  return { text, empty: text.length === 0 };
}

async function extractDocxText(file: File): Promise<ExtractResult> {
  const mammoth = await import("mammoth/mammoth.browser");
  const buffer = await file.arrayBuffer();
  const result = await mammoth.extractRawText({ arrayBuffer: buffer });
  const text = result.value.trim();
  return { text, empty: text.length === 0 };
}

export async function extractResumeText(file: File): Promise<ExtractResult> {
  if (file.type === "application/pdf" || file.name.toLowerCase().endsWith(".pdf")) {
    return extractPdfText(file);
  }
  if (
    file.type === "application/vnd.openxmlformats-officedocument.wordprocessingml.document" ||
    file.name.toLowerCase().endsWith(".docx")
  ) {
    return extractDocxText(file);
  }
  throw new Error("סוג קובץ לא נתמך.");
}
