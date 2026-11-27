// One-tap approval from Oded's phone. The ops email carries
// /admin/quick-approve/<requestId>/<expiresMs>/<sig>; the GET shows a summary
// and a single POST button (GET never mutates - mail scanners prefetch links).
// sig = HMAC-SHA256(ADMIN_SECRET, "quick-approve:<id>:<exp>"), so the link
// works without an admin session but can't be forged or re-targeted.

import { constantTimeEqual } from "./constant-time";

export const QUICK_APPROVE_TTL_MS = 7 * 24 * 60 * 60 * 1000;

/** Service types whose admin approve handler releases the final document to the customer. */
export const QUICK_APPROVABLE_TYPES = [
  "goready",
  "driver_shield",
  "small_claim_filing",
  "statement_of_defense",
  "worsened_terms",
  "deposit_recovery",
  "deal_cancellation",
  "employer_claim",
  "doc_document",
] as const;

export function isQuickApprovable(serviceType: string): boolean {
  return (QUICK_APPROVABLE_TYPES as readonly string[]).includes(serviceType);
}

async function hmacHex(secret: string, message: string): Promise<string> {
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const sig = await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(message));
  return Array.from(new Uint8Array(sig), (b) => b.toString(16).padStart(2, "0")).join("");
}

export async function signQuickApprovePath(secret: string, requestId: string, nowMs = Date.now()): Promise<string> {
  const exp = nowMs + QUICK_APPROVE_TTL_MS;
  const sig = await hmacHex(secret, `quick-approve:${requestId}:${exp}`);
  return `/admin/quick-approve/${requestId}/${exp}/${sig}`;
}

export async function verifyQuickApprove(
  secret: string,
  requestId: string,
  expRaw: string,
  sig: string,
  nowMs = Date.now(),
): Promise<"ok" | "expired" | "invalid"> {
  if (!secret || !/^\d{10,16}$/.test(expRaw) || !/^[a-f0-9]{64}$/.test(sig)) return "invalid";
  const expected = await hmacHex(secret, `quick-approve:${requestId}:${expRaw}`);
  if (!constantTimeEqual(expected, sig)) return "invalid";
  return nowMs > Number(expRaw) ? "expired" : "ok";
}

/** Unforgeable token for one purpose and one id (e.g. a customer's download link). */
export async function signToken(secret: string, purpose: string, id: string): Promise<string> {
  return (await hmacHex(secret, `${purpose}:${id}`)).slice(0, 40);
}

export async function verifyToken(secret: string, purpose: string, id: string, token: string): Promise<boolean> {
  if (!secret || !/^[a-f0-9]{40}$/.test(token)) return false;
  const expected = await signToken(secret, purpose, id);
  return constantTimeEqual(expected, token);
}

// ---- Expiring tokens (lt-approve 7 days, lt-download 30 days) ----
export const LT_APPROVE_TTL_MS = 7 * 24 * 60 * 60 * 1000;
export const LT_DOWNLOAD_TTL_MS = 30 * 24 * 60 * 60 * 1000;
/** Old, non-expiring 40-hex tokens (already emailed) keep working until this instant (30 days after rollout, 27.12.2026). */
export const LEGACY_TOKEN_CUTOFF_MS = Date.UTC(2026, 11, 27);

/** New format: "<expMs>.<40 hex>" with the signature covering purpose, id and expiry. */
export async function signExpiringToken(secret: string, purpose: string, id: string, ttlMs: number, nowMs = Date.now()): Promise<string> {
  const exp = nowMs + ttlMs;
  return `${exp}.${await signToken(secret, purpose, `${id}:${exp}`)}`;
}

/** Accepts new expiring tokens, and legacy tokens only until LEGACY_TOKEN_CUTOFF_MS. */
export async function verifyExpiringToken(secret: string, purpose: string, id: string, token: string, nowMs = Date.now()): Promise<boolean> {
  if (!secret || typeof token !== "string") return false;
  const dot = token.indexOf(".");
  if (dot === -1) {
    if (nowMs > LEGACY_TOKEN_CUTOFF_MS) return false;
    return verifyToken(secret, purpose, id, token);
  }
  const expRaw = token.slice(0, dot);
  const sig = token.slice(dot + 1);
  if (!/^\d{10,16}$/.test(expRaw)) return false;
  if (!(await verifyToken(secret, purpose, `${id}:${expRaw}`, sig))) return false;
  return nowMs <= Number(expRaw);
}
