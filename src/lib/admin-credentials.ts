// Self-service admin password, stored hashed in D1 (single row, id
// 'singleton'). Lets Oded change his own login password from inside
// /admin - see /admin/change-password in worker.ts - instead of depending
// on the Cloudflare ADMIN_SECRET (only settable via CLI/dashboard).

import { constantTimeEqual } from "./constant-time";

const ROW_ID = "singleton";

export interface AdminCredentialsRow {
  id: string;
  password_hash: string;
  salt: string;
  updated_at: string;
}

// New hashes are PBKDF2-SHA256 (100k iterations (the Workers maximum), 16-byte salt), stored as
// "pbkdf2$<iterations>$<hash hex>" with the salt (hex) in the salt column.
// Legacy rows hold a plain sha256(salt:password) hex string; they still verify
// and are transparently re-hashed on the next successful login.
export const PBKDF2_ITERATIONS = 100_000;
const PBKDF2_PREFIX = "pbkdf2$";

async function sha256Hex(value: string): Promise<string> {
  return toHex(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(value)));
}

function toHex(buf: ArrayBuffer | Uint8Array): string {
  return Array.from(buf instanceof Uint8Array ? buf : new Uint8Array(buf), (b) => b.toString(16).padStart(2, "0")).join("");
}

function fromHex(hex: string): Uint8Array<ArrayBuffer> {
  const out = new Uint8Array(new ArrayBuffer(Math.floor(hex.length / 2)));
  for (let i = 0; i < out.length; i++) out[i] = parseInt(hex.slice(i * 2, i * 2 + 2), 16);
  return out;
}

export function generateSaltHex(): string {
  const bytes = new Uint8Array(16);
  crypto.getRandomValues(bytes);
  return toHex(bytes);
}

export async function pbkdf2Hash(password: string, saltHex: string, iterations = PBKDF2_ITERATIONS): Promise<string> {
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(password), "PBKDF2", false, ["deriveBits"]);
  const bits = await crypto.subtle.deriveBits({ name: "PBKDF2", hash: "SHA-256", salt: fromHex(saltHex), iterations }, key, 256);
  return `${PBKDF2_PREFIX}${iterations}$${toHex(bits)}`;
}

export function isLegacyHash(stored: string): boolean {
  return !stored.startsWith(PBKDF2_PREFIX);
}

/** Verifies a submitted password against a stored hash (PBKDF2 or legacy sha256). */
export async function verifyStoredHash(password: string, stored: string, salt: string): Promise<boolean> {
  if (isLegacyHash(stored)) {
    return constantTimeEqual(await sha256Hex(`${salt}:${password}`), stored);
  }
  const iterations = Number(stored.split("$")[1]);
  if (!Number.isFinite(iterations) || iterations < 1000 || iterations > 100_000) return false;
  try {
    return constantTimeEqual(await pbkdf2Hash(password, salt, iterations), stored);
  } catch {
    return false;
  }
}

export async function getAdminCredentials(db: D1Database): Promise<AdminCredentialsRow | null> {
  return (await db.prepare(`SELECT * FROM admin_credentials WHERE id = ?`).bind(ROW_ID).first<AdminCredentialsRow>()) ?? null;
}

export async function setAdminPassword(db: D1Database, newPassword: string): Promise<void> {
  const salt = generateSaltHex();
  const hash = await pbkdf2Hash(newPassword, salt);
  const now = new Date().toISOString();
  await db
    .prepare(
      `INSERT INTO admin_credentials (id, password_hash, salt, updated_at) VALUES (?, ?, ?, ?)
       ON CONFLICT(id) DO UPDATE SET password_hash = excluded.password_hash, salt = excluded.salt, updated_at = excluded.updated_at`,
    )
    .bind(ROW_ID, hash, salt, now)
    .run();
}

/** True if a D1 password has been set AND it matches. False (never throws) if no D1 password exists yet or it doesn't match - callers fall back to other accepted secrets in that case. */
export async function verifyAdminPassword(db: D1Database, submitted: string): Promise<boolean> {
  if (!submitted) return false;
  const row = await getAdminCredentials(db);
  if (!row) return false;
  const ok = await verifyStoredHash(submitted, row.password_hash, row.salt);
  if (ok && isLegacyHash(row.password_hash)) {
    // Transparent upgrade: re-hash with PBKDF2 now that we hold the plaintext.
    try {
      await setAdminPassword(db, submitted);
    } catch {
      /* keep the legacy hash; login still succeeds */
    }
  }
  return ok;
}
