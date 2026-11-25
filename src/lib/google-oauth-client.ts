/**
 * Public OAuth Web client for customer Google login on al-haasfalt.com.
 * This is a client ID, not a secret. The matching Client secret stays in
 * Cloudflare as GOOGLE_CLIENT_SECRET and must belong to this same client.
 *
 * MATCH login always uses this client (not a leftover Worker secret from
 * another OAuth client). Admin Gmail in worker.ts still reads env.GOOGLE_CLIENT_ID.
 */
export const MATCH_GOOGLE_OAUTH_CLIENT_ID =
  "329926956205-sr57du2h80b6lrh42u13tnmro480chc9.apps.googleusercontent.com";

export function matchGoogleClientId(_env?: { GOOGLE_CLIENT_ID?: string }): string {
  return MATCH_GOOGLE_OAUTH_CLIENT_ID;
}
