/**
 * TikTok photo-carousel pack: 9:16 brand slides built only from a real pool item (a blog article
 * or a service), never from invented claims. Slide 1 is the item's own title, the middle slides are
 * sentences of its own excerpt, the last is the link. The caption reuses the Facebook text rules
 * (no prices, launch label). Oded posts the pack from his phone (no TikTok API approval needed).
 */
import { LAUNCH_LABEL, stripPrices, type PoolItem } from "./fb-pool.ts";

export const TT_IMAGE_PREFIX = "marketing/tt/";
export const ttImagePublicPath = (key: string) => `/api/marketing/tt-image/${key}.png`;
export const isTtImageKey = (k: string) => /^[a-z0-9-]{8,80}$/.test(k);

export interface TikTokSlide {
  kind: "hook" | "point" | "cta";
  text: string;
}

export interface TikTokPack {
  item: PoolItem;
  slides: TikTokSlide[];
  caption: string;
}

const HASHTAGS: Record<PoolItem["kind"], string> = {
  field: "#מכירות_שטח #סוכני_שטח #על_האספלט",
  ceramics: "#קרמיקה #אריחי_פורצלן #על_האספלט",
  service: "#סוכני_שטח #על_האספלט",
};

/** Sentences of the item's own text, trimmed to what fits one slide (max `limit` characters each). */
export function pointsFrom(text: string, max = 3, limit = 130): string[] {
  const clean = stripPrices(text).replace(/https?:\/\/\S+/g, "").replace(/\s+/g, " ").trim();
  const sentences = clean.split(/(?<=[.!?:])\s+/).map((s) => s.trim()).filter((s) => s.length >= 12);
  const out: string[] = [];
  for (const s of sentences) {
    if (out.length >= max) break;
    out.push(s.length > limit ? `${s.slice(0, limit - 1).replace(/\s+\S*$/, "")}…` : s);
  }
  return out;
}

export function buildTikTokPack(item: PoolItem): TikTokPack {
  const points = pointsFrom(item.kind === "service" ? item.text : item.text);
  const slides: TikTokSlide[] = [
    { kind: "hook", text: item.title.trim() },
    ...points.map((text): TikTokSlide => ({ kind: "point", text })),
    { kind: "cta", text: item.kind === "service" ? "לשירות המלא באתר" : "לקריאת המאמר המלא באתר" },
  ];
  const caption = [
    item.title.trim(),
    points[0] ?? "",
    `👈 ${item.url}`,
    `${LAUNCH_LABEL} · al-haasfalt.com`,
    HASHTAGS[item.kind],
  ].filter(Boolean).join("\n\n");
  return { item, slides, caption };
}

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

export interface SlideFonts {
  hebrew: string;
  latin: string;
}

/** One 1080x1920 slide for the browser screenshot. Brand colors only (navy, gold, slate, white). */
export function tiktokSlideHtml(slide: TikTokSlide, index: number, total: number, fonts: SlideFonts): string {
  const long = slide.text.length;
  const size = slide.kind === "hook" ? (long > 70 ? 78 : long > 45 ? 92 : 108) : slide.kind === "cta" ? 88 : long > 100 ? 56 : 66;
  const pill = slide.kind === "cta" ? `<div class="pill">al-haasfalt.com</div>` : "";
  return `<!doctype html><html lang="he" dir="rtl"><head><meta charset="utf-8"><style>
@font-face{font-family:H;src:url(${fonts.hebrew}) format("woff2");font-weight:100 900;unicode-range:U+0590-05FF,U+200C-2010,U+20AA,U+25CC,U+FB1D-FB4F}
@font-face{font-family:H;src:url(${fonts.latin}) format("woff2");font-weight:100 900}
html,body{margin:0;width:1080px;height:1920px;overflow:hidden}
.s{width:1080px;height:1920px;position:relative;background:#0A192F;color:#FFFFFF;font-family:H,sans-serif;overflow:hidden}
.bar{position:absolute;top:0;right:0;width:14px;height:1500px;background:#D4AF37}
.brand{position:absolute;top:150px;right:90px;font-weight:900;font-size:48px;display:flex;align-items:center;gap:18px}
.brand svg{width:62px;height:62px}
.count{position:absolute;top:164px;left:90px;font-size:34px;font-weight:700;color:#cbd5e1;direction:ltr}
.body{position:absolute;top:520px;right:90px;left:90px;display:flex;flex-direction:column;gap:40px}
.t{margin:0;font-size:${size}px;line-height:1.18;font-weight:900;letter-spacing:-1px}
.pill{align-self:flex-start;margin-top:30px;padding:18px 48px;border-radius:999px;border:4px solid #D4AF37;color:#D4AF37;font-weight:900;font-size:50px;direction:ltr}
.road{position:absolute;left:0;right:0;bottom:0;height:300px;background:#2C3E50}
.road::after{content:"";position:absolute;left:60px;right:60px;top:140px;height:10px;background:repeating-linear-gradient(90deg,#D4AF37 0 90px,transparent 90px 150px);border-radius:5px;opacity:.85}
.tag{position:absolute;bottom:60px;left:70px;padding:8px 24px;border-radius:999px;background:#0A192F;border:2px solid #D4AF37;color:#D4AF37;font-weight:700;font-size:32px}
.url{position:absolute;bottom:62px;right:90px;font-weight:700;font-size:38px;direction:ltr}
</style></head><body><div class="s">
<div class="bar"></div>
<div class="brand"><svg viewBox="0 0 40 40"><path d="M6 32 L20 8 L34 32" fill="none" stroke="#D4AF37" stroke-width="5" stroke-linejoin="round" stroke-linecap="round"/></svg>על האספלט</div>
<div class="count">${index + 1}/${total}</div>
<div class="body"><p class="t">${esc(slide.text)}</p>${pill}</div>
<div class="road"></div><div class="url">al-haasfalt.com</div><div class="tag">${LAUNCH_LABEL}</div>
</div></body></html>`;
}

/** ---- Make.com scenario (Custom webhook -> TikTok photo post), same guards as the Facebook path ---- */
export interface TikTokMakeEnv {
  TIKTOK_MAKE_WEBHOOK_URL?: string;
  TIKTOK_LIVE_POSTING?: string;
}

export function tiktokWebhookUrl(env: TikTokMakeEnv | undefined): string | null {
  const raw = String(env?.TIKTOK_MAKE_WEBHOOK_URL ?? "").trim();
  return /^https:\/\/[a-z0-9.-]+\.make\.com\//i.test(raw) ? raw : null;
}

/** Real (non-test) sends need the webhook and the explicit TIKTOK_LIVE_POSTING=on switch. */
export function tiktokLiveStatus(env: TikTokMakeEnv | undefined): { ok: boolean; reason: string } {
  if (!tiktokWebhookUrl(env)) return { ok: false, reason: "TIKTOK_MAKE_WEBHOOK_URL not set (or not a make.com URL)" };
  if (String(env?.TIKTOK_LIVE_POSTING ?? "").toLowerCase() !== "on") return { ok: false, reason: "TIKTOK_LIVE_POSTING is not on" };
  return { ok: true, reason: "live via Make" };
}

export interface TikTokMakePayload {
  caption: string;
  title: string;
  link: string;
  image_urls: string[];
  /** Flat copies (image_1..image_9) so a Make mapping needs no array handling. */
  [key: `image_${number}`]: string;
  test: boolean;
}

const BANNED = /ASPHALT\s*MATCH/i;

export function buildTikTokMakePayload(p: { caption: string; title: string; url: string; images: string[] }, test: boolean): TikTokMakePayload {
  if (BANNED.test(p.caption) || BANNED.test(p.title)) throw new Error("text contains a banned phrase");
  if (!/^https:\/\//.test(p.url)) throw new Error("link must be https");
  if (!p.images.length || p.images.length > 9 || p.images.some((u) => !/^https:\/\//.test(u))) throw new Error("need 1-9 https images");
  const out: TikTokMakePayload = { caption: p.caption, title: p.title, link: p.url, image_urls: p.images, test };
  p.images.forEach((u, i) => { out[`image_${i + 1}`] = u; });
  return out;
}

export async function sendTikTokToMake(
  env: TikTokMakeEnv,
  payload: TikTokMakePayload,
  fetchImpl: typeof fetch = fetch,
): Promise<{ ok: boolean; status: number; error?: string }> {
  const url = tiktokWebhookUrl(env);
  if (!url) return { ok: false, status: 0, error: "no webhook" };
  if (!payload.test && !tiktokLiveStatus(env).ok) return { ok: false, status: 0, error: "live posting is off" };
  try {
    const res = await fetchImpl(url, { method: "POST", headers: { "Content-Type": "application/json; charset=utf-8" }, body: JSON.stringify(payload) });
    return res.ok ? { ok: true, status: res.status } : { ok: false, status: res.status, error: `Make HTTP ${res.status}` };
  } catch (e) {
    return { ok: false, status: 0, error: e instanceof Error ? e.message : String(e) };
  }
}
