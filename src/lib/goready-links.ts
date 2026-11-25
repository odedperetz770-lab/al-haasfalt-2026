/**
 * Links a GoReady customer attaches (a public article, a court page, a shared note). Public web pages are read
 * as text and handed to the analysis with the rest of the material; anything that needs a login or is a video
 * is listed in the report as "to be checked by hand" instead of being guessed at. Nothing here follows
 * private addresses, and the reader is size- and time-limited.
 */

export const GOREADY_MAX_LINKS = 5;
export const LINK_MAX_CHARS = 12_000;
const LINK_MAX_BYTES = 400_000;
const LINK_TIMEOUT_MS = 8_000;

export interface LinkResult {
  url: string;
  status: "read" | "manual";
  /** Plain-words reason shown in the report when status is "manual". */
  reason?: string;
  text?: string;
  chars?: number;
}

/** Hosts that need a login or serve video/audio: not read automatically. */
const MANUAL_HOSTS = /(^|\.)(youtube\.com|youtu\.be|tiktok\.com|facebook\.com|fb\.watch|instagram\.com|twitter\.com|x\.com|whatsapp\.com|drive\.google\.com|docs\.google\.com|dropbox\.com|onedrive\.live\.com|1drv\.ms|wetransfer\.com|zoom\.us|vimeo\.com)$/i;

/** Up to GOREADY_MAX_LINKS valid http(s) links from free text or a list, deduplicated, no credentials. */
export function parseLinks(raw: unknown): string[] {
  const parts = (Array.isArray(raw) ? raw : [raw]).flatMap((x) => String(x ?? "").split(/[\s,;]+/));
  const out: string[] = [];
  for (const p of parts) {
    if (!p) continue;
    let u: URL;
    try {
      u = new URL(p);
    } catch {
      continue;
    }
    if (u.protocol !== "https:" && u.protocol !== "http:") continue;
    if (u.username || u.password) continue;
    const s = u.toString().slice(0, 500);
    if (!out.includes(s)) out.push(s);
    if (out.length >= GOREADY_MAX_LINKS) break;
  }
  return out;
}

/** True for hosts a Worker should never fetch for a customer: localhost, internal names and raw IP addresses. */
export function isUnsafeHost(hostname: string): boolean {
  const h = hostname.toLowerCase();
  if (h === "localhost" || h.endsWith(".localhost") || h.endsWith(".local") || h.endsWith(".internal") || h.endsWith(".lan")) return true;
  if (/^\d{1,3}(\.\d{1,3}){3}$/.test(h)) return true;
  if (h.includes(":") || h.startsWith("[")) return true;
  return !h.includes(".");
}

export function htmlToText(html: string): string {
  return html
    .replace(/<(script|style|noscript|svg|head)[\s\S]*?<\/\1>/gi, " ")
    .replace(/<br\s*\/?>|<\/(p|div|li|h[1-6]|tr)>/gi, "\n")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/[ \t]+/g, " ")
    .replace(/\n[ \t]+/g, "\n")
    .replace(/\n\s*\n+/g, "\n")
    .trim();
}

export async function readLink(url: string, fetchImpl: typeof fetch = fetch): Promise<LinkResult> {
  let u: URL;
  try {
    u = new URL(url);
  } catch {
    return { url, status: "manual", reason: "הקישור לא תקין" };
  }
  if (isUnsafeHost(u.hostname)) return { url, status: "manual", reason: "כתובת שלא נקראת אוטומטית" };
  if (MANUAL_HOSTS.test(u.hostname)) return { url, status: "manual", reason: "דורש התחברות או וידאו: ייבדק ידנית" };
  try {
    const res = await fetchImpl(u.toString(), {
      redirect: "follow",
      signal: AbortSignal.timeout(LINK_TIMEOUT_MS),
      headers: { Accept: "text/html,text/plain;q=0.9", "User-Agent": "Mozilla/5.0 (compatible; GoReadyBot/1.0; +https://al-haasfalt.com)" },
    });
    if (!res.ok) return { url, status: "manual", reason: `העמוד לא נפתח (${res.status})` };
    const type = (res.headers.get("content-type") ?? "").toLowerCase();
    if (!type.includes("text/html") && !type.includes("text/plain")) return { url, status: "manual", reason: "סוג קובץ שלא נקרא אוטומטית: ייבדק ידנית" };
    const buf = await res.arrayBuffer();
    if (buf.byteLength > LINK_MAX_BYTES) return { url, status: "manual", reason: "העמוד גדול מדי לקריאה אוטומטית" };
    const raw = new TextDecoder("utf-8").decode(buf);
    const text = (type.includes("text/html") ? htmlToText(raw) : raw.trim()).slice(0, LINK_MAX_CHARS);
    if (text.length < 80) return { url, status: "manual", reason: "כמעט לא נקרא טקסט בעמוד: ייבדק ידנית" };
    return { url, status: "read", text, chars: text.length };
  } catch {
    return { url, status: "manual", reason: "העמוד לא נפתח: ייבדק ידנית" };
  }
}

/** Text block for the analysis: transcript pasted by the customer plus the text read from links. */
export function extraMaterialBlock(transcript: string, links: LinkResult[]): string {
  const parts: string[] = [];
  if (transcript.trim()) parts.push(`[תמלול שהלקוח הדביק]\n${transcript.trim().slice(0, 30_000)}`);
  for (const l of links) if (l.status === "read" && l.text) parts.push(`[תוכן מהקישור ${l.url}]\n${l.text}`);
  return parts.join("\n\n");
}
