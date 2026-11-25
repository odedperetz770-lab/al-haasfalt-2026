/**
 * Optional public video/TikTok URL on legal intakes.
 * Stored on the service request and forwarded in ops email — not fetched or transcribed.
 */

export const OPTIONAL_MEDIA_URL_MAX = 500;

export function sanitizeOptionalMediaUrl(raw: unknown): { ok: true; url: string } | { ok: false; error: string } {
  if (raw == null) return { ok: true, url: "" };
  if (typeof raw !== "string") return { ok: true, url: "" };
  const trimmed = raw.trim();
  if (!trimmed) return { ok: true, url: "" };
  if (trimmed.length > OPTIONAL_MEDIA_URL_MAX) {
    return { ok: false, error: "קישור המדיה ארוך מדי." };
  }
  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    return { ok: false, error: "קישור המדיה אינו כתובת תקינה. השאירו ריק או הדביקו https://…" };
  }
  if (parsed.protocol !== "https:" && parsed.protocol !== "http:") {
    return { ok: false, error: "קישור המדיה חייב להתחיל ב-https:// (או http://)." };
  }
  if (parsed.username || parsed.password) {
    return { ok: false, error: "קישור המדיה אינו תקין." };
  }
  return { ok: true, url: parsed.toString().slice(0, OPTIONAL_MEDIA_URL_MAX) };
}

export function mediaUrlEmailRow(url: string): string {
  if (!url) return "";
  const safe = url.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  return `<p><strong>קישור וידאו/טיקטוק (לא חובה):</strong> <a href="${safe}">${safe}</a></p>`;
}
