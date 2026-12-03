/**
 * Draft content queue for Facebook, Instagram and TikTok (plan: docs/marketing/social-plan-2026-11.md).
 * Nothing here posts anything: it builds a list of drafts with status "draft" for Oded to approve.
 *
 * Text rules (CLAUDE.md fixed rules + Oded's Facebook rules):
 * - Captions use only the service's own approved share text (src/data/share-cards.ts) and its URL.
 *   No new marketing claims. Each caption passes checkCampaignText (no contact details, no price,
 *   no "משפטי", no invented numbers, link included).
 * - A service that Oded has not put in the Facebook posts (FB_SERVICE_SLUGS) is kept in the queue
 *   with approval "needs-oded", so the draft shows what it would look like without adding it.
 * - No posts on Friday and Saturday (Shabbat); the week is Sunday to Thursday.
 */
import { SHARE_CARDS } from "../../data/share-cards.ts";
import { PRICES, priceLabel, type PriceId } from "../../config/prices.ts";
import { checkCampaignText } from "./campaign-brief.ts";
import { FB_SERVICE_SLUGS, LAUNCH_LABEL, stripPrices } from "./fb-pool.ts";

const SITE = "https://al-haasfalt.com";

export type Audience = "field-agents" | "employers" | "citizens";
export type Platform = "facebook" | "instagram" | "tiktok";

export const AUDIENCE_LABEL: Record<Audience, string> = {
  "field-agents": "סוכני שטח ואנשי מכירות",
  employers: "מעסיקים ומנהלי מכירות",
  citizens: "אזרחים מול רשות או עסק",
};

export interface SocialService {
  /** Share-card path in SHARE_CARDS, also the page path. */
  path: string;
  audience: Audience;
}

/** The paid services in the plan, by audience. Order = rotation order. */
export const SOCIAL_SERVICES: readonly SocialService[] = [
  { path: "/services/cv-polish", audience: "field-agents" },
  { path: "/services/small-claim-filing", audience: "citizens" },
  { path: "/database", audience: "employers" },
  { path: "/services/cv-custom", audience: "field-agents" },
  { path: "/services/driver-shield", audience: "citizens" },
  { path: "/documents/letters", audience: "employers" },
  { path: "/services/executive-resume", audience: "field-agents" },
  { path: "/services/goready", audience: "citizens" },
  { path: "/services/before-you-sign", audience: "field-agents" },
];

/**
 * Services the plan covers that have no share card yet, so no approved text or image to post from.
 * Flight compensation: the page exists (/services/flight-compensation/) but needs a card first.
 */
export const MISSING_CARDS: readonly string[] = ["/services/flight-compensation"];

/** Hashtags per audience. The field-agents set is the one already used on Facebook; the others are drafts. */
export const HASHTAGS: Record<Audience, string> = {
  "field-agents": "#סוכני_שטח #מכירות_שטח #על_האספלט",
  employers: "#מנהלי_מכירות #מעסיקים #על_האספלט",
  citizens: "#צרכנות #זכויות #על_האספלט",
};

/** Weekly slots, Sunday=0 ... Thursday=4. Facebook stays one post a day (the live Make scenario). */
export const WEEKLY_SLOTS: ReadonlyArray<{ day: number; platform: Platform }> = [
  { day: 0, platform: "instagram" },
  { day: 1, platform: "tiktok" },
  { day: 2, platform: "instagram" },
  { day: 3, platform: "tiktok" },
  { day: 4, platform: "instagram" },
];

export interface QueueItem {
  date: string;
  platform: Platform;
  audience: Audience;
  service: string;
  url: string;
  /** Instagram/Facebook: 1200x630 JPEG share card (Instagram accepts up to 1.91:1). TikTok: built by tiktok-pack. */
  image: string | null;
  caption: string;
  status: "draft";
  /** "ok" = service already approved for posts; "needs-oded" = not in the posts yet. */
  approval: "ok" | "needs-oded";
  problems: string[];
}

/** Caption from the approved share text only: message, link, launch label, hashtags. */
export function buildCaption(s: SocialService, platform: Platform): { caption: string; facts: string; url: string } {
  const card = SHARE_CARDS[s.path];
  if (!card) throw new Error(`no share card for ${s.path}`);
  const url = `${SITE}${s.path}/`;
  const facts = stripPrices(`${card.headline}\n${card.sub}\n${card.message}`).trim();
  const message = stripPrices(card.message).replace(/[:\s]+$/, "").trim();
  // Instagram does not make links in captions clickable; the link stays for the text check and copy-paste.
  const lead = platform === "instagram" ? "הקישור לשירות:" : "לשירות:";
  const caption = [card.headline, message, `👈 ${lead} ${url}`, `${LAUNCH_LABEL} · al-haasfalt.com`, HASHTAGS[s.audience]].join("\n\n");
  return { caption, facts, url };
}

const iso = (d: Date) => d.toISOString().slice(0, 10);

/** Drafts for `weeks` weeks from the Sunday on or after `start` (YYYY-MM-DD), rotating the services. */
export function buildDraftQueue(start: string, weeks = 4): QueueItem[] {
  const first = new Date(`${start}T00:00:00Z`);
  first.setUTCDate(first.getUTCDate() + ((7 - first.getUTCDay()) % 7));
  const out: QueueItem[] = [];
  let n = 0;
  for (let w = 0; w < weeks; w++) {
    for (const slot of WEEKLY_SLOTS) {
      const s = SOCIAL_SERVICES[n++ % SOCIAL_SERVICES.length];
      const d = new Date(first);
      d.setUTCDate(first.getUTCDate() + w * 7 + slot.day);
      const { caption, facts, url } = buildCaption(s, slot.platform);
      const slug = SHARE_CARDS[s.path].slug;
      out.push({
        date: iso(d),
        platform: slot.platform,
        audience: s.audience,
        service: slug,
        url,
        image: slot.platform === "tiktok" ? null : `${SITE}/og/${slug}.jpg`,
        caption,
        status: "draft",
        approval: FB_SERVICE_SLUGS.has(slug) ? "ok" : "needs-oded",
        problems: checkCampaignText(caption, { url, facts }),
      });
    }
  }
  return out;
}

/* ---- Official page round (Oded, 6.11.2026): every service once, at intervals, on facebook.com/ASPHALTodedperetz ----
 * Each post = the service's own share card image + its approved share sentence (prices removed) + the
 * link to the service + "אתר בהרצה". Nothing else is added (Oded's words: "רק להוסיף אתר בהרצה").
 */

/** Oded's label for these posts (his wording, 6.11.2026). */
export const TRIAL_LABEL = "אתר בהרצה";

/**
 * Services in the round, in posting order. Paths are SHARE_CARDS keys; `url` overrides the link when
 * the card path redirects (cv-polish -> /services/cv/). Left out on purpose: MATCH (hidden), contract
 * building (off the site, 22.10), interview prep (paused, 16.10), the free tools and the hub pages.
 */
export const OFFICIAL_ROUND: ReadonlyArray<{ path: string; url?: string }> = [
  { path: "/services/cv", url: "/services/cv/" },
  { path: "/services/small-claim-filing" },
  { path: "/database" },
  { path: "/services/driver-shield" },
  { path: "/documents/letters/hearing" },
  { path: "/services/cv-custom" },
  { path: "/services/statement-of-defense" },
  { path: "/services/before-you-sign" },
  { path: "/documents/letters/demand" },
  { path: "/goready" },
  { path: "/services/executive-resume" },
  { path: "/services/employer-claim" },
  { path: "/documents/letters/termination" },
  { path: "/services/deal-cancellation" },
  { path: "/services/right-timing" },
  { path: "/documents/agreements/lease" },
  { path: "/services/worsened-terms" },
  { path: "/documents/letters/conditions" },
  { path: "/services/deposit-recovery" },
  { path: "/documents/agreements/nda" },
  { path: "/documents/proofreading" },
  { path: "/documents/agreements/mou" },
  { path: "/documents/articles" },
  { path: "/services/lectures" },
];

export interface OfficialPost {
  order: number;
  date: string;
  slug: string;
  url: string;
  image_url: string;
  message: string;
  problems: string[];
}

/** The post text: share sentence (or headline + sub line when the sentence breaks a rule), link, trial label. */
export function officialPostText(path: string, url: string): { message: string; problems: string[] } {
  const card = SHARE_CARDS[path];
  if (!card) throw new Error(`no share card for ${path}`);
  const facts = stripPrices(`${card.headline}\n${card.sub}\n${card.message}`);
  const build = (lead: string) => [`${stripPrices(lead).replace(/[\s:—–-]+$/, "").trim()}:`, `👈 ${url}`, TRIAL_LABEL].join("\n");
  let message = build(card.message);
  let problems = checkCampaignText(message, { url, facts });
  if (problems.length) {
    // e.g. GoReady's sentence says "משפטי": fall back to the card's own headline and sub line.
    message = build(`${card.headline}. ${card.sub}`);
    problems = checkCampaignText(message, { url, facts });
  }
  return { message, problems };
}

/** Posting days: Sunday to Thursday (0-4), one post a day, from the first such day on or after `start`. */
export function buildOfficialRound(start: string): OfficialPost[] {
  const d = new Date(`${start}T00:00:00Z`);
  return OFFICIAL_ROUND.map((item, i) => {
    while (d.getUTCDay() > 4) d.setUTCDate(d.getUTCDate() + 1);
    const date = iso(d);
    d.setUTCDate(d.getUTCDate() + 1);
    const card = SHARE_CARDS[item.path];
    const url = `${SITE}${item.url ?? `${item.path}/`}`;
    return { order: i + 1, date, slug: card.slug, url, image_url: `${SITE}/og/${card.slug}.jpg`, ...officialPostText(item.path, url) };
  });
}

/* ---- TikTok photo carousels (Oded, 6.11.2026: "תבנה קרוסלות") ----
 * Same round as the official Facebook page, on tiktok.com/@odedperetz770. Three 1080x1920 slides per
 * service in the share-card palette. Every slide carries the service name, what it gives, the price and
 * "אתר בהרצה"; the last one carries the link. Slide text comes from the share card; the few UI words
 * below (TIKTOK_UI) are drafts for Oded.
 */

/** Catalog price id of each carousel path (the share-card path). Paths missing here show no price. */
const TIKTOK_PRICE_ID: Record<string, PriceId> = {
  "/services/cv": "cv_polish",
  "/services/small-claim-filing": "small_claim_filing",
  "/services/driver-shield": "driver_shield",
  "/documents/letters/hearing": "doc_document",
  "/services/cv-custom": "cv_custom",
  "/services/statement-of-defense": "statement_of_defense",
  "/services/before-you-sign": "before_you_sign",
  "/documents/letters/demand": "doc_document",
  "/goready": "goready",
  "/services/executive-resume": "cv_executive",
  "/services/employer-claim": "employer_claim",
  "/documents/letters/termination": "doc_document",
  "/services/deal-cancellation": "deal_cancellation",
  "/services/right-timing": "right_timing",
  "/documents/agreements/lease": "doc_document",
  "/services/worsened-terms": "worsened_terms",
  "/documents/letters/conditions": "doc_document",
  "/services/deposit-recovery": "deposit_recovery",
  "/documents/agreements/nda": "doc_document",
  "/documents/proofreading": "doc_proofread",
  "/documents/agreements/mou": "doc_document",
  "/documents/articles": "doc_article",
};

/** The service's own price for its carousel slides ("" when it has none, e.g. lectures; the database is per category). */
export function tiktokPriceLabel(path: string): string {
  if (path === "/database") return `${PRICES.database_access} ₪ כולל מע״מ לקטגוריה`;
  const id = TIKTOK_PRICE_ID[path];
  return id ? priceLabel(id) : "";
}

/** New UI words on the slides: drafts waiting for Oded's approval. */
export const TIKTOK_UI = { what: "מה מקבלים", cta: "לשירות באתר", bio: "הקישור בביו" } as const;

/** Services without a catalog price are left out of the carousels (lectures are priced per organization). */
export const TIKTOK_ROUND = OFFICIAL_ROUND.filter((i) => i.path !== "/services/lectures");

export interface CarouselSlide {
  kind: "cover" | "what" | "cta";
  title: string;
  sub: string;
  body: string;
}

export interface TikTokCarousel {
  order: number;
  date: string;
  slug: string;
  url: string;
  /** The service's existing share card, shown on the cover slide. */
  card_image: string;
  slides: CarouselSlide[];
  /** The service's own price shown on every slide ("" = none). */
  price: string;
  /** Served from the site once deployed: /social/tiktok/<slug>-<n>.jpg */
  image_urls: string[];
  caption: string;
  problems: string[];
}

const SLIDE_BANNED: Array<[RegExp, string]> = [
  [/(?:\+?972|\b0)[\s-]?5\d(?:[\s-]?\d){7}\b|\b0[2-9](?:[\s-]?\d){7}\b/, "phone number"],
  [/wa\.me|whatsapp|וואטסאפ|ווטסאפ/i, "WhatsApp"],
  [/[\w.+-]+@[\w-]+\.[\w.]+/, "email address"],
  [/משפטי/, '"משפטי"'],
  [/ASPHALT\s*MATCH/i, "ASPHALT MATCH"],
];

export function tiktokCarousel(path: string, url: string): Omit<TikTokCarousel, "order" | "date"> {
  const card = SHARE_CARDS[path];
  if (!card) throw new Error(`no share card for ${path}`);
  const clean = (s: string) => stripPrices(s).replace(/[\s:—–·-]+$/, "").trim();
  const sentence = /משפטי/.test(card.message) ? card.sub : clean(card.message);
  const title = clean(card.headline);
  const sub = clean(card.sub);
  const display = url.replace(/^https:\/\//, "").replace(/\/$/, "");
  const slides: CarouselSlide[] = [
    { kind: "cover", title, sub, body: "" },
    { kind: "what", title, sub: TIKTOK_UI.what, body: sentence },
    { kind: "cta", title, sub: TIKTOK_UI.cta, body: display },
  ];
  const { message } = officialPostText(path, url);
  const problems = slides.flatMap((s) =>
    SLIDE_BANNED.filter(([re]) => re.test(`${s.title} ${s.sub} ${s.body}`)).map(([, what]) => `slide ${s.kind}: ${what}`),
  );
  return {
    slug: card.slug,
    url,
    card_image: `${SITE}/og/${card.slug}.jpg`,
    slides,
    price: tiktokPriceLabel(path),
    image_urls: slides.map((_, i) => `${SITE}/social/tiktok/${card.slug}-${i + 1}.jpg`),
    caption: `${message}\n${HASHTAGS_TT}`,
    problems,
  };
}

const HASHTAGS_TT = "#על_האספלט #אתר_בהרצה";

/** One carousel a day, Sunday to Thursday, same order as the Facebook round. */
export function buildTikTokRound(start: string): TikTokCarousel[] {
  const d = new Date(`${start}T00:00:00Z`);
  return TIKTOK_ROUND.map((item, i) => {
    while (d.getUTCDay() > 4) d.setUTCDate(d.getUTCDate() + 1);
    const date = iso(d);
    d.setUTCDate(d.getUTCDate() + 1);
    const url = `${SITE}${item.url ?? `${item.path}/`}`;
    return { order: i + 1, date, ...tiktokCarousel(item.path, url) };
  });
}
