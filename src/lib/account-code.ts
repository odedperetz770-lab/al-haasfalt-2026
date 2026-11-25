/**
 * Sign-in to the personal area with a one-time code sent by email (no
 * password). Codes are 6 digits, valid 10 minutes, at most 5 tries, at most 3
 * codes per email per 15 minutes; only a salted hash is stored. A verified
 * code sets a signed cookie for 7 days.
 */
import { signToken, verifyToken } from "./quick-approve";

export const CODE_TTL_MS = 10 * 60 * 1000;
export const CODE_MAX_TRIES = 5;
export const CODES_PER_WINDOW = 3;
export const CODE_WINDOW_MS = 15 * 60 * 1000;
export const SESSION_DAYS = 7;
export const COOKIE_NAME = "ah_acct";

export function normalizeEmail(raw: unknown): string | null {
  const e = String(raw ?? "").trim().toLowerCase();
  return /^[^\s@]{1,64}@[^\s@]{1,190}\.[a-z]{2,24}$/.test(e) ? e : null;
}

export function generateCode(): string {
  const n = new Uint32Array(1);
  crypto.getRandomValues(n);
  return String(n[0] % 1_000_000).padStart(6, "0");
}

export async function hashCode(secret: string, email: string, code: string): Promise<string> {
  return signToken(secret, "acct-code", `${email}:${code}`);
}

/** Cookie value: base64url(email) . expiry ms . signature */
export async function sessionCookieValue(secret: string, email: string, nowMs = Date.now()): Promise<string> {
  const exp = nowMs + SESSION_DAYS * 86400000;
  const e = btoa(unescape(encodeURIComponent(email))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
  return `${e}.${exp}.${await signToken(secret, "acct-session", `${email}:${exp}`)}`;
}

export async function emailFromSessionCookie(secret: string, cookieHeader: string | null, nowMs = Date.now()): Promise<string | null> {
  const raw = (cookieHeader ?? "").split(/;\s*/).find((c) => c.startsWith(`${COOKIE_NAME}=`))?.slice(COOKIE_NAME.length + 1);
  if (!raw) return null;
  const [e, expRaw, sig] = raw.split(".");
  if (!e || !/^\d{12,16}$/.test(expRaw ?? "") || !sig) return null;
  if (nowMs > Number(expRaw)) return null;
  let email: string;
  try {
    email = decodeURIComponent(escape(atob(e.replace(/-/g, "+").replace(/_/g, "/"))));
  } catch {
    return null;
  }
  return (await verifyToken(secret, "acct-session", `${email}:${expRaw}`, sig)) ? email : null;
}

export function sessionCookieHeader(value: string): string {
  return `${COOKIE_NAME}=${value}; Path=/; Max-Age=${SESSION_DAYS * 86400}; HttpOnly; Secure; SameSite=Lax`;
}
