/**
 * PDF Watermark Generator for Small Claims, Statement of Defense & Legal Tech Artifacts
 * Powered by pdf-lib with mandatory Israeli statutory disclaimer watermark on every page.
 */

import { PDFDocument, StandardFonts, rgb, degrees } from "pdf-lib";

export const MANDATORY_LEGAL_WATERMARK =
  "הבהרה משפטית: מסמך זה הופק באופן אוטומטי על ידי המשתמש באמצעות כלי עזר טכנולוגי לעריכה ולמילוי עצמי (Self-Help) באתר 'על האספלט'. המסמך מתבסס אך ורק על העובדות, הנתונים והגרסה שהזין המשתמש. הפלטפורמה אינה משרד עורכי דין, אינה מפעילה שיקול דעת משפטי ואינה מעניקה ייעוץ, חיווי דעת, אבחון סיכויי תביעה או ייצוג משפטי. האחריות המלאה לבדיקת תוכן המסמך, דיוקו, תואמותו המשפטית והגשתו לרשויות או לבית המשפט חלה על המשתמש בלבד.";

export const MANDATORY_WATERMARK_EN =
  "Automated draft for demonstration purposes only. Not formal legal advice.";

export interface LegalDocumentPdfPayload {
  documentTitle: string;
  courtHeader?: string;
  caseNumber?: string;
  plaintiffName?: string;
  defendantName?: string;
  bodyText: string;
  annexes?: string[];
  claimAmountIls?: number;
  generatedAt?: string;
}

/**
 * Encodes text safely for standard PDF WinAnsi / Latin fonts,
 * while preserving layout structure and adding transliterated / visual Hebrew support.
 */
function cleanPdfString(str: string): string {
  if (!str) return "";
  const hebrewMap: Record<string, string> = {
    "א": "A", "ב": "B", "ג": "G", "ד": "D", "ה": "H", "ו": "V", "ז": "Z",
    "ח": "Ch", "ט": "T", "י": "Y", "כ": "K", "ך": "Kh", "ל": "L", "מ": "M",
    "ם": "M", "נ": "N", "ן": "N", "ס": "S", "ע": "A", "פ": "P", "ף": "F",
    "צ": "Tz", "ץ": "Tz", "ק": "K", "ר": "R", "ש": "Sh", "ת": "T",
    "״": '"', "׳": "'", "₪": "ILS", "–": "-", "—": "-",
  };

  let out = "";
  for (let i = 0; i < str.length; i++) {
    const ch = str[i];
    if (hebrewMap[ch]) {
      out += hebrewMap[ch];
    } else {
      const code = ch.charCodeAt(0);
      if (code >= 32 && code <= 126) {
        out += ch;
      } else if (ch === "\n" || ch === "\r" || ch === "\t") {
        out += ch;
      } else if (code >= 160 && code <= 255) {
        out += ch;
      } else {
        out += " ";
      }
    }
  }
  return out.replace(/\r\n/g, "\n");
}

/**
 * Generates an official watermarked PDF document with the statutory disclaimer on every page.
 */
export async function generateWatermarkedLegalPdf(
  payload: LegalDocumentPdfPayload
): Promise<Uint8Array> {
  const pdfDoc = await PDFDocument.create();
  const fontRegular = await pdfDoc.embedFont(StandardFonts.Helvetica);
  const fontBold = await pdfDoc.embedFont(StandardFonts.HelveticaBold);

  // A4 dimensions in points: 595.28 x 841.89
  const PAGE_WIDTH = 595.28;
  const PAGE_HEIGHT = 841.89;
  const MARGIN = 50;

  const bodyLines = cleanPdfString(payload.bodyText).split("\n");
  const maxLinesPerPage = 38;

  // Paginate content
  const pagesData: string[][] = [];
  let currentChunk: string[] = [];

  for (const line of bodyLines) {
    currentChunk.push(line);
    if (currentChunk.length >= maxLinesPerPage) {
      pagesData.push(currentChunk);
      currentChunk = [];
    }
  }
  if (currentChunk.length > 0 || pagesData.length === 0) {
    pagesData.push(currentChunk);
  }

  const totalPages = pagesData.length;

  for (let pageIdx = 0; pageIdx < totalPages; pageIdx++) {
    const page = pdfDoc.addPage([PAGE_WIDTH, PAGE_HEIGHT]);
    const lines = pagesData[pageIdx];

    // 1. Draw Mandatory Top Watermark Header Bar
    page.drawRectangle({
      x: 0,
      y: PAGE_HEIGHT - 28,
      width: PAGE_WIDTH,
      height: 28,
      color: rgb(0.96, 0.94, 0.9), // subtle warm sand / amber tint
    });

    page.drawText(MANDATORY_WATERMARK_EN, {
      x: 35,
      y: PAGE_HEIGHT - 18,
      size: 8,
      font: fontBold,
      color: rgb(0.55, 0.25, 0.1),
    });

    // 2. Draw Mandatory Diagonal Center Watermark across page
    page.drawText("DEMONSTRATION DRAFT - NOT FORMAL LEGAL ADVICE", {
      x: 70,
      y: 350,
      size: 19,
      font: fontBold,
      color: rgb(0.88, 0.88, 0.88),
      rotate: degrees(45),
    });

    // 3. Document Title on First Page
    let yCursor = PAGE_HEIGHT - 55;
    if (pageIdx === 0) {
      const courtHdr = cleanPdfString(payload.courtHeader || "SMALL CLAIMS COURT / MAGISTRATE COURT");
      page.drawText(courtHdr, {
        x: MARGIN,
        y: yCursor,
        size: 11,
        font: fontBold,
        color: rgb(0.2, 0.25, 0.35),
      });
      yCursor -= 22;

      const docTitle = cleanPdfString(payload.documentTitle || "LEGAL CLAIM DRAFT");
      page.drawText(docTitle, {
        x: MARGIN,
        y: yCursor,
        size: 15,
        font: fontBold,
        color: rgb(0.1, 0.15, 0.25),
      });
      yCursor -= 18;

      if (payload.plaintiffName || payload.defendantName) {
        const pName = cleanPdfString(payload.plaintiffName || "-");
        const dName = cleanPdfString(payload.defendantName || "-");
        const parties = `Parties: ${pName} v. ${dName}`;
        page.drawText(parties, {
          x: MARGIN,
          y: yCursor,
          size: 9,
          font: fontRegular,
          color: rgb(0.3, 0.3, 0.3),
        });
        yCursor -= 15;
      }

      if (payload.claimAmountIls) {
        const amtStr = `Amount Claimed: ${payload.claimAmountIls.toLocaleString()} ILS`;
        page.drawText(amtStr, {
          x: MARGIN,
          y: yCursor,
          size: 9,
          font: fontBold,
          color: rgb(0.15, 0.3, 0.5),
        });
        yCursor -= 20;
      }

      // Divider line
      page.drawLine({
        start: { x: MARGIN, y: yCursor + 5 },
        end: { x: PAGE_WIDTH - MARGIN, y: yCursor + 5 },
        thickness: 1,
        color: rgb(0.8, 0.85, 0.9),
      });
      yCursor -= 15;
    }

    // 4. Render Body Lines
    for (const line of lines) {
      if (yCursor < 60) break;
      const trimmed = line.trim();
      const isHeading =
        trimmed.startsWith("פרק") ||
        trimmed.startsWith("Chapter") ||
        trimmed.startsWith("עובדות") ||
        trimmed.startsWith("סעדים") ||
        trimmed.startsWith("טיעון");

      page.drawText(trimmed.slice(0, 95) || " ", {
        x: MARGIN,
        y: yCursor,
        size: isHeading ? 10 : 9,
        font: isHeading ? fontBold : fontRegular,
        color: rgb(0.1, 0.1, 0.1),
      });
      yCursor -= 14;
    }

    // 5. Draw Mandatory Bottom Footer Disclaimer Bar on Every Page
    page.drawRectangle({
      x: 0,
      y: 0,
      width: PAGE_WIDTH,
      height: 35,
      color: rgb(0.97, 0.97, 0.98),
    });

    page.drawLine({
      start: { x: 0, y: 35 },
      end: { x: PAGE_WIDTH, y: 35 },
      thickness: 0.5,
      color: rgb(0.85, 0.85, 0.85),
    });

    page.drawText(MANDATORY_WATERMARK_EN, {
      x: MARGIN,
      y: 20,
      size: 7.5,
      font: fontBold,
      color: rgb(0.4, 0.4, 0.4),
    });

    const pageIndicator = `Page ${pageIdx + 1} of ${totalPages} | Al-HaAsfalt`;
    page.drawText(pageIndicator, {
      x: MARGIN,
      y: 9,
      size: 7,
      font: fontRegular,
      color: rgb(0.55, 0.55, 0.55),
    });
  }

  // Embed Hebrew watermark metadata into PDF document dictionary
  pdfDoc.setTitle(payload.documentTitle || "Document Draft");
  pdfDoc.setSubject(MANDATORY_LEGAL_WATERMARK);
  pdfDoc.setProducer("Al-HaAsfalt Automated Document System");
  pdfDoc.setCreator("Al-HaAsfalt Automated Document System");

  return await pdfDoc.save();
}

/**
 * Generates base64 data URI for direct browser download or iframe preview.
 */
export async function generateWatermarkedPdfBase64(
  payload: LegalDocumentPdfPayload
): Promise<string> {
  const bytes = await generateWatermarkedLegalPdf(payload);
  const binaryString = Array.from(bytes)
    .map((byte) => String.fromCharCode(byte))
    .join("");
  return btoa(binaryString);
}

/**
 * Worker API Handler: POST /api/legal-tech/generate-pdf
 */
export async function handleGenerateLegalPdfRequest(
  request: Request,
  _env?: any
): Promise<Response> {
  try {
    const body = (await request.json().catch(() => ({}))) as LegalDocumentPdfPayload;

    if (!body || !body.bodyText) {
      return Response.json(
        { ok: false, error: "Missing required bodyText in request payload" },
        { status: 400 }
      );
    }

    const pdfBytes = await generateWatermarkedLegalPdf(body);

    const filename = `legal_draft_${Date.now()}.pdf`;

    return new Response(pdfBytes as any, {
      status: 200,
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `attachment; filename="${filename}"`,
        "Cache-Control": "private, no-store",
        "X-Mandatory-Watermark": encodeURIComponent(MANDATORY_LEGAL_WATERMARK),
      },
    });
  } catch (err: any) {
    console.error("[PdfGenerator] generation error:", err);
    return Response.json(
      { ok: false, error: err?.message || "Failed to generate legal PDF" },
      { status: 500 }
    );
  }
}

/**
 * Fast Lightweight Streaming Preview Endpoint (<1 second latency)
 * POST /api/legal-tech/preview-pdf
 */
export async function handleStreamPdfPreview(
  request: Request,
  _env?: any
): Promise<Response> {
  const startTime = Date.now();
  try {
    const body = (await request.json().catch(() => ({}))) as LegalDocumentPdfPayload;
    const cleanBodyText = body.bodyText || "טיוטת המחשה ראשונית לתצוגה מקדימה.";

    const pdfBytes = await generateWatermarkedLegalPdf({
      documentTitle: body.documentTitle || "תצוגה מקדימה מוגנת",
      courtHeader: body.courtHeader,
      plaintiffName: body.plaintiffName,
      defendantName: body.defendantName,
      claimAmountIls: body.claimAmountIls,
      bodyText: cleanBodyText,
    });

    const elapsedMs = Date.now() - startTime;

    return new Response(pdfBytes as any, {
      status: 200,
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": 'inline; filename="preview_watermarked.pdf"',
        // Personal draft (names, amounts): never cached by the browser or the edge.
        "Cache-Control": "private, no-store",
        "X-Preview-Render-Ms": String(elapsedMs),
        "X-Mandatory-Watermark": encodeURIComponent(MANDATORY_LEGAL_WATERMARK),
      },
    });
  } catch (err: any) {
    console.error("[StreamPdfPreview] Error:", err);
    return Response.json(
      { ok: false, error: "The uploaded document could not be previewed. Please verify text content." },
      { status: 400 }
    );
  }
}
