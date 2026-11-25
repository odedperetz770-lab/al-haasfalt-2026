// Self-service admin password, stored hashed in D1 (single row, id
// 'singleton'). Lets Oded change his own login password from inside
// /admin - see /admin/change-password in worker.ts - instead of depending
// on the Cloudflare ADMIN_SECRET (only settable via CLI/dashboard).

import { sha256Hex } from "./google-operations/d1-adapter";
import { generateSecureToken } from "./secure-token";

const ROW_ID = "singleton";

export interface AdminCredentialsRow {
  id: string;
  password_hash: string;
  salt: string;
  updated_at: string;
}

async function hashPassword(password: string, salt: string): Promise<string> {
  return sha256Hex(`${salt}:${password}`);
}

export async function getAdminCredentials(db: D1Database): Promise<AdminCredentialsRow | null> {
  return (await db.prepare(`SELECT * FROM admin_credentials WHERE id = ?`).bind(ROW_ID).first<AdminCredentialsRow>()) ?? null;
}

export async function setAdminPassword(db: D1Database, newPassword: string): Promise<void> {
  const salt = generateSecureToken();
  const hash = await hashPassword(newPassword, salt);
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
  const candidate = await hashPassword(submitted, row.salt);
  return candidate === row.password_hash;
}
