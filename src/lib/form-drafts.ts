/**
 * "Continue later on another device": a half-filled service form is kept on the
 * server for 14 days and the client gets an emailed link that restores it.
 * Only plain text answers are kept — never files, passwords, card or ID numbers.
 */
export const DRAFT_TTL_MS = 14 * 24 * 60 * 60 * 1000;
export const DRAFTS_PER_HOUR = 5;
const MAX_FIELDS = 200;
const MAX_VALUE = 5000;
const MAX_TOTAL = 64 * 1024;
/** Same rule as the browser autosave: these fields are never stored. */
export const SENSITIVE_FIELD = /pass|card|cvv|taxid|tax_id|idnumber|id_number|teudat|coupon/i;

export type DraftInput = { path: string; key: string; values: Record<string, string | boolean> };

export function cleanDraft(body: unknown): DraftInput | null {
  if (!body || typeof body !== "object") return null;
  const b = body as Record<string, unknown>;
  const path = typeof b.path === "string" ? b.path : "";
  if (!/^\/[a-z0-9\-/]{0,120}$/i.test(path) || path.includes("//")) return null;
  const key = typeof b.key === "string" ? b.key : "";
  if (key.length > 160 || /[<>"]/.test(key)) return null;
  if (!b.values || typeof b.values !== "object" || Array.isArray(b.values)) return null;
  const values: Record<string, string | boolean> = {};
  let n = 0;
  for (const [k, v] of Object.entries(b.values as Record<string, unknown>)) {
    if (n >= MAX_FIELDS) break;
    if (!k || k.length > 120 || SENSITIVE_FIELD.test(k)) continue;
    if (typeof v === "boolean") values[k] = v;
    else if (typeof v === "string" && v.trim()) values[k] = v.slice(0, MAX_VALUE);
    else continue;
    n++;
  }
  if (!n || JSON.stringify(values).length > MAX_TOTAL) return null;
  return { path, key, values };
}

export function draftToken(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  return Array.from(bytes, (x) => x.toString(16).padStart(2, "0")).join("");
}

export function isDraftToken(s: string): boolean {
  return /^[a-f0-9]{32}$/.test(s);
}
