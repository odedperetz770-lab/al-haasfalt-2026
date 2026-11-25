// Runtime composition layer for the google-operations library (see README.md
// "Configuration required later" - no route, repository, or key management
// existed until this file). Implements OAuthStateRepository against the
// real google_oauth_state table and a TokenVault key provider against the
// GOOGLE_TOKEN_KEY_V1 Cloudflare secret, so the OAuth connect flow in
// worker.ts can populate google_connections for real.

import type { OAuthStateRepository } from "./persistence";
import { WebCryptoTokenVault } from "./security";

export function createD1OAuthStateRepository(db: D1Database): OAuthStateRepository {
  return {
    async create({ digest, verifier, redirectUri, expiresAt }) {
      await db
        .prepare(
          `INSERT INTO google_oauth_state (state_digest, verifier, redirect_uri, expires_at) VALUES (?, ?, ?, ?)`,
        )
        .bind(digest, verifier, redirectUri, expiresAt)
        .run();
    },
    async consume(digest, now) {
      const row = await db
        .prepare(
          `SELECT verifier, redirect_uri, expires_at, consumed_at FROM google_oauth_state WHERE state_digest = ?`,
        )
        .bind(digest)
        .first<{ verifier: string; redirect_uri: string; expires_at: string; consumed_at: string | null }>();
      if (!row || row.consumed_at) return undefined;
      if (new Date(row.expires_at).getTime() < new Date(now).getTime()) return undefined;
      await db.prepare(`UPDATE google_oauth_state SET consumed_at = ? WHERE state_digest = ?`).bind(now, digest).run();
      return { verifier: row.verifier, redirectUri: row.redirect_uri };
    },
  };
}

// AES-GCM key material lives in a single versioned Cloudflare secret
// (GOOGLE_TOKEN_KEY_V1 - see google-operations/README.md "Configuration
// required later"). Only version 1 exists; a future rotation would add
// GOOGLE_TOKEN_KEY_V2 and extend this switch, never overwrite v1.
export function createGoogleTokenVault(getSecret: (version: number) => string | undefined): WebCryptoTokenVault {
  return new WebCryptoTokenVault(async (version: number) => {
    const secret = getSecret(version);
    if (!secret) throw new Error(`No Google token encryption key configured for version ${version}`);
    const raw = Uint8Array.from(atob(secret), (c) => c.charCodeAt(0));
    return crypto.subtle.importKey("raw", raw, "AES-GCM", false, ["encrypt", "decrypt"]);
  });
}

export async function sha256Hex(value: string): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(value));
  return Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, "0")).join("");
}

export async function sha256Base64Url(value: string): Promise<string> {
  const digest = new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(value)));
  let binary = "";
  for (const byte of digest) binary += String.fromCharCode(byte);
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

export interface GoogleConnectionRow {
  id: string;
  provider: "gmail" | "google-calendar";
  account_email: string;
  status: string;
  granted_scopes_json: string;
  reauthorization_required: number;
  last_successful_sync_at: string | null;
  created_at: string;
  updated_at: string;
}

export async function listGoogleConnections(db: D1Database): Promise<GoogleConnectionRow[]> {
  const { results } = await db
    .prepare(
      `SELECT id, provider, account_email, status, granted_scopes_json, reauthorization_required, last_successful_sync_at, created_at, updated_at
       FROM google_connections ORDER BY created_at DESC`,
    )
    .all<GoogleConnectionRow>();
  return results ?? [];
}

export async function getGmailConnectionId(db: D1Database): Promise<string | null> {
  const row = await db
    .prepare(`SELECT id FROM google_connections WHERE provider = 'gmail' AND status = 'connected' ORDER BY created_at DESC LIMIT 1`)
    .first<{ id: string }>();
  return row?.id ?? null;
}

export interface LabelMappingRow {
  internal_label_id: string;
  gmail_label_id: string;
  gmail_display_name: string;
}

export async function getLabelMapping(db: D1Database, connectionId: string, internalLabelId: string): Promise<LabelMappingRow | null> {
  const row = await db
    .prepare(`SELECT internal_label_id, gmail_label_id, gmail_display_name FROM gmail_label_mappings WHERE connection_id = ? AND internal_label_id = ?`)
    .bind(connectionId, internalLabelId)
    .first<LabelMappingRow>();
  return row ?? null;
}

export async function listLabelMappings(db: D1Database, connectionId: string): Promise<LabelMappingRow[]> {
  const { results } = await db
    .prepare(`SELECT internal_label_id, gmail_label_id, gmail_display_name FROM gmail_label_mappings WHERE connection_id = ?`)
    .bind(connectionId)
    .all<LabelMappingRow>();
  return results ?? [];
}

export async function saveLabelMapping(db: D1Database, args: { connectionId: string; internalLabelId: string; gmailLabelId: string; gmailDisplayName: string }): Promise<void> {
  const ts = new Date().toISOString();
  await db
    .prepare(
      `INSERT INTO gmail_label_mappings (connection_id, internal_label_id, gmail_label_id, gmail_display_name, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?)
       ON CONFLICT(connection_id, internal_label_id) DO UPDATE SET gmail_label_id = excluded.gmail_label_id, gmail_display_name = excluded.gmail_display_name, updated_at = excluded.updated_at`,
    )
    .bind(args.connectionId, args.internalLabelId, args.gmailLabelId, args.gmailDisplayName, ts, ts)
    .run();
}
