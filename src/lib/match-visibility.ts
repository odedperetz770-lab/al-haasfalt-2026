/**
 * MATCH is hidden site-wide until it is relaunched. Flip MATCH_ENABLED to true to bring
 * back the pages, links, upsells, assistant entries and sitemap rows in one go.
 * While false: /match, /b2b and /services/match* answer 301 to /services/ (worker) and every
 * list that can point at MATCH filters it out through isMatchHref / isMatchText.
 */
export const MATCH_ENABLED = false;

export const MATCH_FALLBACK_PATH = "/services/";

// /b2b is the MATCH job board, so it goes with it.
const MATCH_PATH = /^\/(?:ar\/)?(?:match|b2b|services\/match(?:-candidate|-employer)?)(?:\/|$|\?|#)/;

/** True for any link into the MATCH pages (with or without trailing slash, query or hash). */
export function isMatchHref(href: string | undefined | null): boolean {
  if (!href) return false;
  const path = href.replace(/^https?:\/\/[^/]+/, "");
  return MATCH_PATH.test(path.endsWith("/") || /[?#]/.test(path) ? path : `${path}/`);
}

/** True when a visible label names MATCH. */
export function isMatchText(text: string | undefined | null): boolean {
  return !!text && /\bMATCH\b/.test(text);
}

/** Keep an item only if MATCH is on, or the item has nothing to do with MATCH. */
export function matchAllowed(href?: string | null, ...texts: Array<string | undefined | null>): boolean {
  if (MATCH_ENABLED) return true;
  return !isMatchHref(href) && !texts.some(isMatchText);
}

/**
 * Removes MATCH items from a list in place (so every importer sees the filtered list).
 * `fields` returns the item's link and any visible labels. No-op while MATCH_ENABLED.
 */
export function dropMatch<T>(list: T[], fields: (item: T) => Array<string | undefined | null>): T[] {
  if (MATCH_ENABLED) return list;
  for (let i = list.length - 1; i >= 0; i--) {
    const [href, ...texts] = fields(list[i]);
    if (!matchAllowed(href, ...texts)) list.splice(i, 1);
  }
  return list;
}

/**
 * /api/match/* routes that live (non-MATCH) pages still call while MATCH is off: the shared customer
 * account sign-in (CustomerAccountGate) and its session probe. Everything else under /api/match is
 * answered 410 by the worker. public-listings and status/* are handled outside the platform router.
 */
const MATCH_API_KEPT = new Set([
  "/api/match/auth/login",
  "/api/match/auth/register",
  "/api/match/auth/google/status",
  "/api/match/auth/google/start",
  "/api/match/auth/google/callback",
  "/api/match/me",
  "/api/match/public-listings",
]);

/** False when the request is a /api/match route that must answer 410 because MATCH is disabled. */
export function matchApiAllowed(pathname: string, enabled: boolean = MATCH_ENABLED): boolean {
  if (enabled) return true;
  const path = pathname.replace(/\/$/, "") || "/";
  if (path !== "/api/match" && !path.startsWith("/api/match/")) return true;
  return MATCH_API_KEPT.has(path) || path.startsWith("/api/match/status/");
}
