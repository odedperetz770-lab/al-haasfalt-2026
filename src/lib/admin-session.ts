// Minimal shared-secret admin gate - not a per-user auth system. Oded enters
// ADMIN_SECRET once at /admin/login, gets a signed-by-possession session
// token (stored server-side in D1, not a JWT) as an HttpOnly cookie.

import { generateSecureToken } from "./secure-token";

const SESSION_COOKIE_NAME = "admin_session";
const SESSION_TTL_MS = 24 * 60 * 60 * 1000; // 24 hours

export async function createAdminSession(db: D1Database): Promise<string> {
  const token = generateSecureToken();
  const now = new Date();
  const expires = new Date(now.getTime() + SESSION_TTL_MS);
  await db
    .prepare(`INSERT INTO admin_sessions (token, created_at, expires_at) VALUES (?, ?, ?)`)
    .bind(token, now.toISOString(), expires.toISOString())
    .run();
  return token;
}

export function adminSessionCookieHeader(token: string): string {
  const maxAgeSeconds = SESSION_TTL_MS / 1000;
  return `${SESSION_COOKIE_NAME}=${token}; HttpOnly; Secure; SameSite=Strict; Path=/; Max-Age=${maxAgeSeconds}`;
}

export const ADMIN_SESSION_CLEAR_COOKIE = `${SESSION_COOKIE_NAME}=; HttpOnly; Secure; SameSite=Strict; Path=/; Max-Age=0`;

function parseCookie(cookieHeader: string | null, name: string): string | null {
  if (!cookieHeader) return null;
  const match = cookieHeader.match(new RegExp(`(?:^|;\\s*)${name}=([^;]+)`));
  return match ? match[1] : null;
}

/** Validates the admin_session cookie against D1. True only if a non-expired session row exists. */
export async function isAdminAuthorized(db: D1Database, request: Request): Promise<boolean> {
  const token = parseCookie(request.headers.get("Cookie"), SESSION_COOKIE_NAME);
  if (!token) return false;
  const row = await db.prepare(`SELECT expires_at FROM admin_sessions WHERE token = ?`).bind(token).first<{ expires_at: string }>();
  if (!row) return false;
  return new Date(row.expires_at).getTime() > Date.now();
}

/** Deletes the session row behind the request's admin_session cookie (logout). */
export async function revokeAdminSession(db: D1Database | undefined, request: Request): Promise<void> {
  if (!db) return;
  const token = parseCookie(request.headers.get("Cookie"), SESSION_COOKIE_NAME);
  if (!token) return;
  try {
    await db.prepare(`DELETE FROM admin_sessions WHERE token = ?`).bind(token).run();
  } catch {
    /* table missing - nothing to revoke */
  }
}

/** Deletes every admin session (used after a password change). */
export async function revokeAllAdminSessions(db: D1Database | undefined): Promise<void> {
  if (!db) return;
  try {
    await db.prepare(`DELETE FROM admin_sessions`).run();
  } catch {
    /* table missing */
  }
}
