import { SITE_URL } from "../consts";

export const MATCH_GOOGLE_CALLBACK_PATH = "/api/match/auth/google/callback";
export const ADMIN_GOOGLE_CALLBACK_PATH = "/admin/google/callback";

function nodeEnv(): string | undefined {
  try {
    return typeof process !== "undefined" ? process.env?.NODE_ENV : undefined;
  } catch {
    return undefined;
  }
}

/**
 * Origin Google OAuth (and other public absolute links) must use.
 * Production is always the apex SITE_URL so a Worker.dev / www / preview host
 * is never sent as redirect_uri. Loopback is allowed only outside NODE_ENV=production.
 *
 * Customer login uses GET /api/match/auth/google/start (not /api/match/auth/google).
 * client_id is MATCH_GOOGLE_OAUTH_CLIENT_ID in src/lib/google-oauth-client.ts.
 * Code always sends this exact redirect_uri (no www, no trailing slash):
 *   https://al-haasfalt.com/api/match/auth/google/callback
 * Google Cloud Console → OAuth client → Authorized redirect URIs must list BOTH
 * (Google matches the string exactly; a slash-only entry still 400s):
 *   https://al-haasfalt.com/api/match/auth/google/callback
 *   https://al-haasfalt.com/api/match/auth/google/callback/
 * Also add Authorized JavaScript origin: https://al-haasfalt.com
 * (optional extra: https://www.al-haasfalt.com — the app never sends www).
 */
export function canonicalSiteOrigin(request: Request): string {
  const url = new URL(request.url);
  const host = url.hostname.toLowerCase();
  const isLoopback = host === "localhost" || host === "127.0.0.1";
  if (isLoopback && nodeEnv() !== "production") {
    return url.origin;
  }
  return SITE_URL.replace(/\/+$/, "");
}

export function absoluteSiteUrl(request: Request, path: string): string {
  const normalized = path.startsWith("/") ? path : `/${path}`;
  return `${canonicalSiteOrigin(request)}${normalized}`;
}

export function matchGoogleRedirectUri(request: Request): string {
  return absoluteSiteUrl(request, MATCH_GOOGLE_CALLBACK_PATH);
}

export function adminGoogleRedirectUri(request: Request): string {
  return absoluteSiteUrl(request, ADMIN_GOOGLE_CALLBACK_PATH);
}

const APEX_HOST = "al-haasfalt.com";

/** If a visitor hits www or plain http, send them to the secure apex host with https (301). */
export function wwwToApexRedirect(request: Request): Response | null {
  const url = new URL(request.url);
  const host = url.hostname.toLowerCase();
  const proto = request.headers.get("x-forwarded-proto") || (url.protocol ? url.protocol.replace(":", "") : "");
  const isWww = host === `www.${APEX_HOST}`;
  const isHttp = proto === "http" || url.protocol === "http:";

  if (isWww || (isHttp && (host === APEX_HOST || isWww))) {
    url.hostname = APEX_HOST;
    url.protocol = "https:";
    return Response.redirect(url.toString(), 301);
  }
  return null;
}
