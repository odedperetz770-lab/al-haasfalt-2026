/**
 * Paywall gate for the flight-compensation document.
 * The full document is stored on the service request at submit time but may be
 * served only after the request was paid (same statuses activatePaidServiceRequest
 * treats as "already paid": it never flips these back to AWAITING_PAYMENT).
 */
const PAID_STATUSES = new Set(["PAID", "COMPLETED", "CLOSED", "IN_PROGRESS", "WAITING_FOR_CLIENT"]);

export function isServiceRequestPaid(status: string | null | undefined): boolean {
  return PAID_STATUSES.has(String(status || "").toUpperCase());
}

export type FlightDocumentGate =
  | { ok: true; html: string }
  | { ok: false; status: 402 | 404; body: { error: string; needsPayment?: boolean } };

export function gateFlightDocument(
  req: { status?: string | null; service_type?: string | null; payload_json?: string | null } | null | undefined,
): FlightDocumentGate {
  // Only flight-compensation requests may be served here (other services keep their own gates).
  if (!req || req.service_type !== "flight_compensation") return { ok: false, status: 404, body: { error: "המסמך לא נמצא במערכת" } };
  if (!req.payload_json) return { ok: false, status: 404, body: { error: "המסמך לא נמצא במערכת" } };
  if (!isServiceRequestPaid(req.status)) {
    return { ok: false, status: 402, body: { error: "המסמך ייפתח אחרי התשלום", needsPayment: true } };
  }
  let html = "";
  try {
    html = String(JSON.parse(req.payload_json)?.docHtml || "");
  } catch {
    html = "";
  }
  if (!html) return { ok: false, status: 404, body: { error: "המסמך לא נמצא במערכת" } };
  return { ok: true, html };
}

/** Filename-safe version of a request id (the id is also validated as a UUID before use). */
export function flightDownloadFilename(id: string): string {
  return `flight_compensation_${id.replace(/[^A-Za-z0-9_-]/g, "")}.html`;
}

/** Small readable page for browsers that open the download link while the gate is closed. */
export function renderFlightGatePage(message: string): string {
  const safe = message.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]!));
  return `<!DOCTYPE html><html lang="he" dir="rtl"><head><meta charset="utf-8"/><meta name="viewport" content="width=device-width, initial-scale=1"/><title>${safe}</title><style>body{font-family:Arial,sans-serif;background:#fff;color:#0f172a;margin:0;padding:48px 24px;text-align:center}p{font-size:18px;font-weight:bold}</style></head><body><p>${safe}</p></body></html>`;
}

export const FLIGHT_DOC_HEADERS = {
  "X-Content-Type-Options": "nosniff",
  "Content-Security-Policy": "default-src 'none'; style-src 'unsafe-inline'; img-src data:",
  "Cache-Control": "private, no-store",
} as const;
