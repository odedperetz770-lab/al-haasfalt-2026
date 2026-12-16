import { generateText, type GenerateEnv } from "./ai-generate";
// Real Gemini-vision OCR fallback for scanned/image-only CV uploads.
// resume-extract-client.ts already does real text extraction (pdfjs-dist
// for PDFs, mammoth for DOCX) but explicitly can't handle a scanned PDF
// with no embedded text layer - it just returns empty and lets the
// submission through with zero ATS keyword analysis (see the "לא נמצא
// טקסט הניתן לחילוץ" admin-email fallback in handleSubmitCvPolish).
// This covers that real gap using the same Gemini inline-content pattern
// already proven in goready-ai-analysis.ts, rather than adding a new
// OCR-specific dependency the Workers runtime may not even support.

// Same practical ceiling as the GoReady analysis (base64's ~33% overhead
// eats into Gemini's ~20MB inline limit) - a CV this large is already
// rejected earlier by CV_POLISH_MAX_FILE_BYTES, so this is a safety
// margin, not an expected real limit.
const OCR_INLINE_BYTE_BUDGET = 12 * 1024 * 1024;

function arrayBufferToBase64(buffer: ArrayBuffer): string {
  const bytes = new Uint8Array(buffer);
  let binary = "";
  const chunkSize = 8192;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunkSize));
  }
  return btoa(binary);
}

/**
 * Transcribes visible text from a scanned/image CV via Gemini vision.
 * Returns "" (never throws) on any failure - the caller must treat this
 * exactly like the existing "no extractable text" case, never fail the
 * real submission over a best-effort OCR pass.
 */
export async function ocrCvWithGemini(
  ai: GenerateEnv,
  buffer: ArrayBuffer,
  mimeType: string,
): Promise<string> {
  try {
    if (buffer.byteLength > OCR_INLINE_BYTE_BUDGET) return "";
    const prompt = `זהו קובץ קורות חיים סרוק (תמונה/סריקה ללא שכבת טקסט). תמלל בדיוק את כל הטקסט הנראה במסמך, כולל שמות, תפקידים, תאריכים, חברות ופרטי קשר. החזר את הטקסט המתומלל בלבד, ללא הערות או פרשנות משלך, ובאותה שפה שבה נכתב המקור.`;
    const result = await generateText(ai, "cv_ocr", {
      prompt,
      maxTokens: 12000,
      attachments: [{ mimeType, data: arrayBufferToBase64(buffer), filename: "cv" }],
    });
    return result.text.trim();
  } catch (e) {
    console.warn("[cv-ocr] OCR failed", e);
    return "";
  }
}
