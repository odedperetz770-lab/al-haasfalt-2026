// Appeal lookup helpers: strong reference ids and two-factor lookup validation.
// A lookup needs BOTH the reference id (sessionId) and the ticket number.

export const APPEAL_LOOKUP_REQUIRED_MESSAGE = "נדרשים מספר הסימוכין ומספר הדוח";

/** New appeal reference id: APP-<time base36>-<12 hex chars from crypto.randomUUID>. */
export function generateAppealSessionId(): string {
  return `APP-${Date.now().toString(36).toUpperCase()}-${crypto.randomUUID().replace(/-/g, "").slice(0, 12).toUpperCase()}`;
}

export type AppealLookupValidation =
  | { ok: true; sessionId: string; doh: string }
  | { ok: false; error: string };

export function validateAppealLookup(sessionId: unknown, doh: unknown): AppealLookupValidation {
  const s = typeof sessionId === "string" ? sessionId.trim() : "";
  const d = typeof doh === "string" ? doh.trim() : "";
  if (!s || !d) return { ok: false, error: APPEAL_LOOKUP_REQUIRED_MESSAGE };
  return { ok: true, sessionId: s, doh: d };
}
