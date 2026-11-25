/**
 * Facebook posting through a Make.com scenario (Custom webhook -> Facebook Pages module).
 * The Worker only POSTs JSON to MAKE_WEBHOOK_URL (a secret, never logged); Make publishes.
 *
 * Guards kept from the Graph API path:
 * - Nothing real is sent unless FB_LIVE_POSTING = "on" (test payloads are marked test: true).
 * - Page posts only: the payload has no group field and is never sent per group.
 * - No "ASPHALT MATCH" in any text (MATCH is hidden; the brand rule bans the phrase).
 */
import type { MarketingSlot } from "./facebook-agent.ts";

export interface MakePayload {
  message: string;
  image_url: string | null;
  link: string;
  slot: MarketingSlot;
  test: boolean;
}

export interface MakeEnv {
  MAKE_WEBHOOK_URL?: string;
  FB_LIVE_POSTING?: string;
}

export function makeWebhookUrl(env: MakeEnv | undefined): string | null {
  const raw = String(env?.MAKE_WEBHOOK_URL ?? "").trim();
  return /^https:\/\/[a-z0-9.-]+\.make\.com\//i.test(raw) ? raw : null;
}

/** Real (non-test) posts need both the webhook and the explicit switch. */
export function makeLiveStatus(env: MakeEnv | undefined): { ok: boolean; reason: string } {
  if (!makeWebhookUrl(env)) return { ok: false, reason: "MAKE_WEBHOOK_URL not set (or not a make.com URL)" };
  if (String(env?.FB_LIVE_POSTING ?? "").toLowerCase() !== "on") return { ok: false, reason: "FB_LIVE_POSTING is not on" };
  return { ok: true, reason: "live via Make" };
}

const BANNED = /ASPHALT\s*MATCH/i;

export function buildMakePayload(
  post: { postText: string; articleUrl: string; slot: MarketingSlot },
  imageUrl: string | null,
  test: boolean,
): MakePayload {
  if (BANNED.test(post.postText)) throw new Error("post text contains a banned phrase");
  if (!/^https:\/\//.test(post.articleUrl)) throw new Error("link must be https");
  if (imageUrl && !/^https:\/\//.test(imageUrl)) throw new Error("image_url must be https");
  return { message: post.postText, image_url: imageUrl, link: post.articleUrl, slot: post.slot, test };
}

export async function sendToMake(env: MakeEnv, payload: MakePayload, fetchImpl: typeof fetch = fetch): Promise<{ ok: boolean; status: number; error?: string }> {
  const url = makeWebhookUrl(env);
  if (!url) return { ok: false, status: 0, error: "no webhook" };
  if (!payload.test && !makeLiveStatus(env).ok) return { ok: false, status: 0, error: "live posting is off" };
  try {
    const res = await fetchImpl(url, {
      method: "POST",
      headers: { "Content-Type": "application/json; charset=utf-8" },
      body: JSON.stringify(payload),
    });
    return res.ok ? { ok: true, status: res.status } : { ok: false, status: res.status, error: `Make HTTP ${res.status}` };
  } catch (e) {
    return { ok: false, status: 0, error: e instanceof Error ? e.message : String(e) };
  }
}

/** Wraps the post's SVG card in a 1200x630 page for the browser screenshot (Facebook needs PNG/JPG, not SVG). */
export function svgCardPage(svg: string): string {
  return `<!doctype html><html><head><meta charset="utf-8"><style>html,body{margin:0;width:1200px;height:630px;background:#0A192F;overflow:hidden}svg{display:block;width:1200px;height:630px}</style></head><body>${svg}</body></html>`;
}

/** Public path of a rendered post image (served by the Worker from R2). */
export const FB_IMAGE_PREFIX = "marketing/fb/";
export const fbImagePublicPath = (key: string) => `/api/marketing/fb-image/${key}.png`;
export const isFbImageKey = (key: string) => /^[a-z0-9-]{8,64}$/.test(key);
