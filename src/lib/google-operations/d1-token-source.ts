// The missing piece between Phase 1 (OAuth connect - writes a sealed token
// envelope to google_connections) and actually calling the Gmail/Calendar
// APIs: a real GoogleAccessTokenSource backed by D1, with refresh-on-401.
// GoogleRestClient (http.ts) calls tokens.getAccessToken(connectionId)
// before every request - this is what answers that call for real, instead
// of the connect flow's tokens sitting unused.

import type { GoogleAccessTokenSource } from "./http";
import type { GoogleResult } from "./models";
import { WebCryptoTokenVault } from "./security";
import { refreshAccessToken } from "./oauth";

interface GoogleConnectionTokenRow {
  token_envelope_json: string | null;
  token_key_version: number | null;
}

export function createD1AccessTokenSource(
  db: D1Database,
  vault: WebCryptoTokenVault,
  oauthConfig: { clientId: string; clientSecret: string },
): GoogleAccessTokenSource {
  return {
    async getAccessToken(connectionId: string): Promise<GoogleResult<string>> {
      const row = await db
        .prepare(`SELECT token_envelope_json, token_key_version FROM google_connections WHERE id = ?`)
        .bind(connectionId)
        .first<GoogleConnectionTokenRow>();

      if (!row?.token_envelope_json) {
        return { ok: false, error: { code: "auth-expired", message: "No stored token for this connection", retryable: false, reauthorizationRequired: true } };
      }

      const envelope = JSON.parse(row.token_envelope_json);
      const opened = await vault.open(envelope);
      if (!opened.accessToken) {
        return { ok: false, error: { code: "auth-expired", message: "Stored envelope had no access token", retryable: false, reauthorizationRequired: true } };
      }

      // This layer doesn't track expiry timestamps (Phase 1's connect flow
      // didn't persist expiresInSeconds/grantedAt), so it always hands back
      // the stored access token first. GoogleRestClient's caller is
      // expected to retry once via refreshIfExpired() below on a real 401
      // from Google, rather than pre-emptively refreshing every call.
      return { ok: true, value: opened.accessToken };
    },
    // GoogleRestClient calls this once on a 401, then retries with the new token.
    refresh(connectionId: string) {
      return refreshConnectionToken(db, vault, oauthConfig, connectionId);
    },
  };

  // (refreshIfExpired is exported separately below, not part of the
  // GoogleAccessTokenSource interface - callers that get a 401 despite a
  // token being present should invoke it once and retry.)
}

export async function refreshConnectionToken(
  db: D1Database,
  vault: WebCryptoTokenVault,
  oauthConfig: { clientId: string; clientSecret: string },
  connectionId: string,
): Promise<GoogleResult<true>> {
  const row = await db
    .prepare(`SELECT token_envelope_json, token_key_version FROM google_connections WHERE id = ?`)
    .bind(connectionId)
    .first<GoogleConnectionTokenRow>();
  if (!row?.token_envelope_json || row.token_key_version == null) {
    return { ok: false, error: { code: "auth-expired", message: "No stored token to refresh", retryable: false, reauthorizationRequired: true } };
  }
  const envelope = JSON.parse(row.token_envelope_json);
  const opened = await vault.open(envelope);
  if (!opened.refreshToken) {
    return { ok: false, error: { code: "refresh-failed", message: "No refresh token stored - reauthorization required", retryable: false, reauthorizationRequired: true } };
  }

  const refreshed = await refreshAccessToken(fetch, oauthConfig, opened.refreshToken);
  if (!refreshed.ok) return refreshed;

  const newEnvelope = await vault.seal(
    connectionId,
    { accessToken: refreshed.value.accessToken, refreshToken: opened.refreshToken },
    row.token_key_version,
  );
  await db
    .prepare(`UPDATE google_connections SET token_envelope_json = ?, updated_at = ? WHERE id = ?`)
    .bind(JSON.stringify(newEnvelope), new Date().toISOString(), connectionId)
    .run();
  return { ok: true, value: true };
}
