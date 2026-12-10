import { ODED_OPS_EMAIL } from "./ops-contacts.ts";
import { checkRateLimit } from "./rate-limit-d1.ts";

export const VISITOR_ALERT_ENABLED = false;
export const VISITOR_ALERT_SUBJECT = "מבקר באתר";
export const VISITOR_ALERT_WINDOW_SEC = 15 * 60; // 1 email per 15 minutes
export const VISITOR_ALERT_RATE_KEY = "visitor-alert:global";

const BOT_UA_RE =
  /googlebot|google-inspectiontool|bingbot|yandex|baiduspider|duckduckbot|slurp|applebot|facebookexternalhit|linkedinbot|whatsapp|twitterbot|telegrambot|slackbot|discordbot|pinterest|semrush|ahrefs|mj12bot|dotbot|petalbot|bytespider|gptbot|claudebot|anthropic|chatgpt|perplexity|headlesschrome|playwright|puppeteer|lighthouse|pagespeed|pingdom|uptimerobot|statuscake|curl\/|wget\/|python-|aiohttp|scrapy|axios\/|node-fetch|undici|go-http-client|java\/|httpclient|bot\b|crawler|spider|scraper|monitor/i;

const NON_PAGE_PREFIXES = ["/api/", "/admin/", "/_astro/", "/cv-preview/", "/doc-preview/", "/cdn-cgi/"];
const STATIC_EXT_RE = /\.[a-z0-9]{2,6}$/i;

function escapeHtml(s: string): string {
  return s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);
}

/** Parse comma/whitespace-separated owner IPs from env (checked in-memory only, never stored or emailed). */
function isExcludedOwnerIp(request: Request, excludedIpsRaw?: string): boolean {
  if (!excludedIpsRaw || !excludedIpsRaw.trim()) return false;
  const list = excludedIpsRaw
    .split(/[\s,;]+/)
    .map((s) => s.trim())
    .filter(Boolean);
  if (list.length === 0) return false;
  const cfIp = (request.headers.get("CF-Connecting-IP") || "").trim();
  const xffIp = (request.headers.get("X-Forwarded-For") || "").split(",")[0]?.trim() || "";
  return Boolean((cfIp && list.includes(cfIp)) || (xffIp && list.includes(xffIp)));
}

function hasAdminCookie(request: Request): boolean {
  const cookie = request.headers.get("Cookie") || "";
  return /(?:^|;\s*)(?:alh_admin_session|admin_session)=/i.test(cookie);
}

export function isHumanVisitorRequest(request: Request, pathname: string, excludedIpsRaw?: string): boolean {
  if (request.method !== "GET") return false;
  const cleanPath = pathname.split("?")[0] || "/";
  if (cleanPath === "/api" || cleanPath === "/admin" || NON_PAGE_PREFIXES.some((p) => cleanPath.startsWith(p))) {
    return false;
  }
  if (STATIC_EXT_RE.test(cleanPath) && !cleanPath.endsWith(".html")) return false;

  const purpose = (
    request.headers.get("Sec-Purpose") ||
    request.headers.get("Purpose") ||
    request.headers.get("X-Purpose") ||
    ""
  ).toLowerCase();
  if (purpose.includes("prefetch") || purpose.includes("prerender") || purpose.includes("preview")) {
    return false;
  }

  const ua = (request.headers.get("User-Agent") || "").trim();
  if (!ua || ua.length < 15 || BOT_UA_RE.test(ua)) return false;

  if (hasAdminCookie(request)) return false;
  if (isExcludedOwnerIp(request, excludedIpsRaw)) return false;

  return true;
}

export function detectDeviceType(userAgent: string): "נייד" | "טאבלט" | "מחשב" {
  const ua = userAgent.toLowerCase();
  if (/ipad|tablet|playbook|silk/.test(ua) || (/android/.test(ua) && !/mobile/.test(ua))) {
    return "טאבלט";
  }
  if (/mobi|iphone|ipod|windows phone|blackberry/.test(ua)) {
    return "נייד";
  }
  return "מחשב";
}

export function extractCountry(request: Request): string {
  const raw =
    request.headers.get("CF-IPCountry") ||
    ((request as unknown as { cf?: { country?: string } }).cf?.country ?? "");
  const code = String(raw || "").trim().toUpperCase();
  if (!code || code === "XX" || code === "T1" || !/^[A-Z]{2}$/.test(code)) return "לא ידוע";
  return code;
}

export function buildVisitorAlertEmail(info: { page: string; country: string; device: "נייד" | "טאבלט" | "מחשב" }): {
  to: string;
  subject: string;
  html: string;
} {
  const cleanPage = (info.page.split("?")[0] || "/").slice(0, 160);
  const html = `<div dir="rtl" style="font-family:sans-serif;line-height:1.6;color:#1C1713;">
<p style="margin:0 0 8px;"><strong>מבקר חדש באתר</strong></p>
<p style="margin:0 0 4px;"><strong>העמוד הראשון:</strong> ${escapeHtml(cleanPage)}</p>
<p style="margin:0 0 4px;"><strong>מדינה:</strong> ${escapeHtml(info.country)}</p>
<p style="margin:0;"><strong>מכשיר:</strong> ${escapeHtml(info.device)}</p>
</div>`;
  return {
    to: ODED_OPS_EMAIL,
    subject: VISITOR_ALERT_SUBJECT,
    html,
  };
}

let inMemoryLastSentMs = 0;

/** Test hook for resetting in-memory cooldown state. */
export function _resetVisitorAlertMemory(): void {
  inMemoryLastSentMs = 0;
}

type DbLike = Parameters<typeof checkRateLimit>[0];

export async function maybeSendVisitorAlert(args: {
  request: Request;
  pathname: string;
  db: DbLike;
  excludedIpsRaw?: string;
  sendEmail: (mail: { to: string; subject: string; html: string }) => Promise<unknown>;
  nowMs?: number;
}): Promise<{ sent: boolean; reason?: string }> {
  if (!VISITOR_ALERT_ENABLED) {
    return { sent: false, reason: "disabled" };
  }
  const nowMs = args.nowMs ?? Date.now();
  if (!isHumanVisitorRequest(args.request, args.pathname, args.excludedIpsRaw)) {
    return { sent: false, reason: "filtered" };
  }

  const fallbackLimited = () => {
    if (inMemoryLastSentMs > 0 && nowMs - inMemoryLastSentMs < VISITOR_ALERT_WINDOW_SEC * 1000) {
      return true;
    }
    inMemoryLastSentMs = nowMs;
    return false;
  };

  // Constant key: zero IP or personal data is ever stored in D1 rate_limits.
  const rate = await checkRateLimit(args.db, VISITOR_ALERT_RATE_KEY, 1, VISITOR_ALERT_WINDOW_SEC, fallbackLimited, nowMs);
  if (rate.limited) {
    return { sent: false, reason: "cooldown" };
  }
  inMemoryLastSentMs = nowMs;

  const mail = buildVisitorAlertEmail({
    page: args.pathname,
    country: extractCountry(args.request),
    device: detectDeviceType(args.request.headers.get("User-Agent") || ""),
  });
  await args.sendEmail(mail);
  return { sent: true };
}
