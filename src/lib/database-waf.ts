/**
 * Anti-Scraping WAF rate limiter & bot filter for business database endpoints.
 * Public /database/ HTML pages are open to link-preview bots and major search
 * engine crawlers (Googlebot, Bingbot, etc.) so Search Console never receives 429
 * while crawling, whereas /api/database/* stays closed to bots and rate-limited.
 */
export const DATABASE_WAF_WINDOW_MS = 60_000;
export const DATABASE_WAF_MAX_REQUESTS = 30;
const defaultDatabaseWafLog = new Map<string, number[]>();

// Link-preview bots that read a shared page's title and image (LinkedIn's says "Apache-HttpClient").
export const LINK_PREVIEW_BOTS = [
  "linkedinbot",
  "facebookexternalhit",
  "whatsapp",
  "twitterbot",
  "telegrambot",
  "slackbot",
  "discordbot",
  "pinterest",
  "skypeuripreview",
];

// Search engine crawlers that index public /database/ pages.
export const SEARCH_ENGINE_BOTS = [
  "googlebot",
  "google-inspectiontool",
  "bingbot",
  "duckduckbot",
  "applebot",
];

const SCRAPER_BOT_PATTERNS = [
  "python-requests",
  "python-urllib",
  "curl/",
  "wget/",
  "scrapy",
  "gocollect",
  "httpclient",
  "java/",
  "aiohttp",
];

export function checkDatabaseAntiScrapingWaf(
  request: Request,
  path = "",
  logMap: Map<string, number[]> = defaultDatabaseWafLog,
): { blocked: boolean; reason?: string; status?: 403 | 429; retryAfterSec?: number } {
  const userAgent = (request.headers.get("User-Agent") || "").toLowerCase();
  // Public /database/ HTML pages stay open to link-preview bots and search crawlers; /api/ stays protected.
  if (
    !path.startsWith("/api/") &&
    (LINK_PREVIEW_BOTS.some((b) => userAgent.includes(b)) || SEARCH_ENGINE_BOTS.some((b) => userAgent.includes(b)))
  ) {
    return { blocked: false };
  }
  if (!userAgent || SCRAPER_BOT_PATTERNS.some((p) => userAgent.includes(p))) {
    // 403, not 429: this is a refusal of the client, not "slow down". A 429 here read as an outage.
    return { blocked: true, status: 403, reason: "Scraper or unauthorized automated access detected by Anti-Scraping WAF." };
  }

  // Public HTML pages are static and open to every browser: no per-IP counting (it 429'd normal visitors
  // on shared IPs/NAT after 30 page loads a minute). Only /api/ is rate-limited.
  if (!path.startsWith("/api/")) return { blocked: false };

  // No client IP means we cannot tell visitors apart: do not lump them into one shared bucket.
  const rawIp = request.headers.get("CF-Connecting-IP") || (request.headers.get("X-Forwarded-For") || "").split(",")[0].trim();
  if (!rawIp) return { blocked: false };
  const ip = rawIp;
  const now = Date.now();
  const timestamps = (logMap.get(ip) ?? []).filter((t) => now - t < DATABASE_WAF_WINDOW_MS);
  timestamps.push(now);
  logMap.set(ip, timestamps);

  if (timestamps.length > DATABASE_WAF_MAX_REQUESTS) {
    return { blocked: true, status: 429, retryAfterSec: Math.ceil(DATABASE_WAF_WINDOW_MS / 1000), reason: "Rate limit exceeded for database endpoints (max 30 req/min)." };
  }
  return { blocked: false };
}
