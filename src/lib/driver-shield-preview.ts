/**
 * OCR preview for the driver-shield form (X3 stage 5): a quick read of the ticket photo that
 * only pre-fills three empty fields. Pure helpers, used by the worker endpoint
 * POST /api/driver-shield/ocr-preview and by the page. Nothing here stores or logs the image.
 */

export type TicketPreview = { ticketNumber: string | null; date: string | null; amount: number | null };

/** Fixed sample returned when no AI key is set, or DOC_AI_FIXTURE is on (local QA). */
export const SAMPLE_TICKET_PREVIEW = { ticketNumber: "12345678", date: "2026-10-01", amount: 250, sample: true } as const;

export const PREVIEW_MAX_BASE64 = 450 * 1024;
export const PREVIEW_IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp"] as const;
const AMOUNT_MIN = 1;
const AMOUNT_MAX = 20000;

/** Instruction for the vision model (not shown to customers). */
export const TICKET_PREVIEW_PROMPT = [
  "Read this Israeli traffic or parking ticket photo.",
  'Return only JSON: {"ticketNumber":"digits only","date":"YYYY-MM-DD","amount":number}.',
  "amount is the fine in shekels. Use null for any value that is not clearly readable. Do not guess.",
].join("\n");

export type PreviewBodyCheck = { ok: true; mimeType: string; data: string } | { ok: false; status: 400 | 413; error: string };

/** Validates the request body: images only, at most 450 KB of base64. */
export function checkPreviewBody(body: unknown): PreviewBodyCheck {
  const b = body && typeof body === "object" ? (body as Record<string, unknown>) : {};
  const mimeType = typeof b.mimeType === "string" ? b.mimeType.toLowerCase().trim() : "";
  const data = typeof b.data === "string" ? b.data.replace(/^data:[^,]*,/, "") : "";
  if (!(PREVIEW_IMAGE_TYPES as readonly string[]).includes(mimeType) || !data) {
    return { ok: false, status: 400, error: "בקשה לא תקינה." };
  }
  if (data.length > PREVIEW_MAX_BASE64) return { ok: false, status: 413, error: "הקובץ גדול מדי." };
  if (!/^[A-Za-z0-9+/]+={0,2}$/.test(data)) return { ok: false, status: 400, error: "בקשה לא תקינה." };
  return { ok: true, mimeType, data };
}

function validIsoDate(v: unknown, now: Date): string | null {
  if (typeof v !== "string") return null;
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(v.trim());
  if (!m) return null;
  const [y, mo, d] = [Number(m[1]), Number(m[2]), Number(m[3])];
  const dt = new Date(Date.UTC(y, mo - 1, d));
  if (dt.getUTCFullYear() !== y || dt.getUTCMonth() !== mo - 1 || dt.getUTCDate() !== d) return null;
  // A ticket is never from the future (one day of slack for time zones) or older than ~10 years.
  const nowDay = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate());
  if (dt.getTime() > nowDay + 86_400_000) return null;
  if (y < now.getUTCFullYear() - 10) return null;
  return v.trim();
}

/** Turns the model reply into validated fields. Anything invalid becomes null; garbage gives all nulls. */
export function parseTicketPreview(text: string, now: Date = new Date()): TicketPreview {
  const empty: TicketPreview = { ticketNumber: null, date: null, amount: null };
  let raw: unknown;
  try {
    raw = JSON.parse(String(text ?? "").replace(/```json/gi, "").replace(/```/g, "").trim());
  } catch {
    return empty;
  }
  if (!raw || typeof raw !== "object") return empty;
  const r = raw as Record<string, unknown>;

  let ticketNumber: string | null = null;
  if (typeof r.ticketNumber === "string" || typeof r.ticketNumber === "number") {
    const digits = String(r.ticketNumber).replace(/[\s-]/g, "");
    if (/^\d{5,15}$/.test(digits)) ticketNumber = digits;
  }

  let amount: number | null = null;
  const a = typeof r.amount === "string" ? Number(r.amount.replace(/[,₪\s]/g, "")) : r.amount;
  if (typeof a === "number" && Number.isFinite(a)) {
    const rounded = Math.round(a);
    if (rounded >= AMOUNT_MIN && rounded <= AMOUNT_MAX) amount = rounded;
  }

  return { ticketNumber, date: validIsoDate(r.date, now), amount };
}
