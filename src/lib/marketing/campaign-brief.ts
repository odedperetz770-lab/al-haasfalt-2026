/**
 * Daily Facebook campaign run by a Make.com scenario (Oded, 22.10.2026): once a day Make asks the
 * Worker which service to promote, writes the post with Claude, checks the text here, and publishes
 * it to the page with an image from Oded's Google Drive folder. No approval step.
 *
 * The Worker side keeps the rules that must not depend on a prompt:
 * - The brief carries only the service's approved title, share text and URL (from the same
 *   /marketing/fb-pool.json the daily agent uses) plus aggregate demand. No lead's name, phone,
 *   email or message ever leaves the Worker.
 * - checkCampaignText() rejects a draft that breaks a site rule (CLAUDE.md fixed rules 1 and 5,
 *   the "no prices in Facebook posts" rule, banned brand phrases, invented numbers).
 */
import { isPausedTopic, stripPrices, type PoolItem } from "./fb-pool.ts";

export interface CampaignService {
  title: string;
  url: string;
  /** The service's own approved share text, without prices. The only facts Claude may use. */
  facts: string;
}

/** Inquiry text (service + subject of a contact request) mapped to the service slug it asks about. */
const DEMAND_KEYWORDS: Array<[slug: string, pattern: RegExp]> = [
  ["cv-polish", /קורות חיים|קו["״]ח|\bcv\b|ATS/i],
  ["executive-resume", /בכיר|מנהל(?:ים)? בכיר/],
  ["goready", /goready|הכנה לדיון|ראיות/i],
  ["right-timing", /בצומת החלטות|הזמן הנכון|תזמון/],
  ["database", /מאגר|לקוחות B2B|נקודות מכירה/i],
  ["before-you-sign", /בדיקת חוזה|לפני חתימה|לפני שחותמים/],
];

/** Slug of a pool service item: /services/<slug>/, or /database/ and /goready/ at the root. */
export function serviceSlug(url: string): string {
  const path = (() => {
    try {
      return new URL(url).pathname;
    } catch {
      return url;
    }
  })();
  const m = path.match(/^\/services\/([a-z0-9-]+)\/?$/) ?? path.match(/^\/([a-z0-9-]+)\/?$/);
  return m ? m[1] : "";
}

/** How many recent inquiries mention each service slug. */
export function demandBySlug(inquiries: string[]): Map<string, number> {
  const counts = new Map<string, number>();
  for (const text of inquiries) {
    for (const [slug, pattern] of DEMAND_KEYWORDS) {
      if (pattern.test(text)) counts.set(slug, (counts.get(slug) ?? 0) + 1);
    }
  }
  return counts;
}

/**
 * Today's service: the most asked-about one in recent inquiries; on a tie (or no inquiries) the
 * services rotate by day so the page does not repeat the same one.
 */
export function pickCampaignService(pool: PoolItem[], inquiries: string[], dayIndex: number): CampaignService | null {
  const services = pool.filter((i) => i.kind === "service" && !isPausedTopic(i));
  if (!services.length) return null;
  const demand = demandBySlug(inquiries);
  const rotated = services.map((_, n) => services[(n + dayIndex) % services.length]);
  const best = rotated.reduce((a, b) => ((demand.get(serviceSlug(b.url)) ?? 0) > (demand.get(serviceSlug(a.url)) ?? 0) ? b : a));
  return { title: best.title, url: best.url, facts: stripPrices(best.text).trim() };
}

export type CampaignKind = "service" | "article";

/**
 * Oded, 22.10.2026: the days alternate. Even days promote a service with an image from the Drive
 * folder; odd days share a field-sales article from the blog as a link post (Facebook shows the
 * article's own image).
 */
export function campaignKindForDay(dayIndex: number): CampaignKind {
  return dayIndex % 2 === 0 ? "service" : "article";
}

/**
 * A field-sales article (ceramics articles stay out). Walks the list by date, one article every
 * second day, so every article goes out once before any repeats.
 */
export function pickCampaignArticle(pool: PoolItem[], dayIndex: number): CampaignService | null {
  const articles = pool
    .filter((i) => i.kind === "field" && !isPausedTopic(i))
    .sort((a, b) => a.url.localeCompare(b.url));
  if (!articles.length) return null;
  const item = articles[Math.floor(dayIndex / 2) % articles.length];
  return { title: item.title, url: item.url, facts: `${item.title}\n${stripPrices(item.text).trim()}` };
}

/** Days since 1970 in Israel time, for the rotation. */
export function israelDayIndex(dateStr: string): number {
  return Math.floor(Date.parse(`${dateStr}T00:00:00Z`) / 86_400_000);
}

/** Model for the post (current Sonnet; Oded approved it 22.10.2026). */
export const CAMPAIGN_MODEL = "claude-sonnet-5-5";

/**
 * The Messages API request body Make sends as-is (Make adds the x-api-key header from its own keychain).
 * Built here so the prompt and rules are versioned with the site and Make never has to escape JSON.
 * Structured output returns {"post_text": "..."}; refusals fall back server-side ("default").
 */
export function buildClaudeRequest(service: CampaignService, kind: CampaignKind = "service"): Record<string, unknown> {
  const isArticle = kind === "article";
  const system = [
    'את/ה כותב/ת פוסט אחד לדף הפייסבוק של "על האספלט", הבית המקצועי של אנשי מכירות שטח B2B בישראל (עודד פרץ).',
    isArticle
      ? "המשימה: פוסט קצר שמזמין לקרוא מאמר מהבלוג. פותחים ברעיון אחד מהמאמר שאיש מכירות שטח יזהה מהיום-יום שלו, ולא מסכמים את כל המאמר."
      : "המשימה: פוסט על שירות אחד באתר.",
    "סגנון: ישיר, מהשטח, עברית פשוטה וחמה. משפטים קצרים. בלי מילים מנופחות, בלי סימני קריאה מרובים, לכל היותר אימוג'י אחד.",
    isArticle
      ? "השתמש/י רק במה שכתוב בכותרת ובתקציר של המאמר. אל תמציא/י מספרים, לקוחות, ערים, תוצאות או הבטחות."
      : "השתמש/י רק בעובדות שבטקסט המאושר של השירות. אל תמציא/י מספרים, לקוחות, ערים, תוצאות או הבטחות.",
    'אסור בפוסט: מחיר או סכום כסף, מספר טלפון, וואטסאפ, כתובת מייל, המילה "משפטי" בכל צורה, ההבטחה לזכייה או לתוצאה.',
    `הפוסט נגמר בקישור ${isArticle ? "למאמר" : "לשירות"}, כתוב בדיוק כפי שהוא, בשורה נפרדת. אורך: עד 500 תווים כולל הקישור.`,
  ].join("\n");
  const user = isArticle
    ? `המאמר: ${service.title}\nהכותרת והתקציר (התוכן היחיד שמותר להשתמש בו):\n${service.facts}\nהקישור: ${service.url}`
    : `השירות: ${service.title}\nהטקסט המאושר של השירות (העובדות היחידות שמותר להשתמש בהן):\n${service.facts}\nהקישור: ${service.url}`;
  return {
    model: CAMPAIGN_MODEL,
    max_tokens: 4000,
    fallbacks: "default",
    output_config: {
      effort: "medium",
      format: {
        type: "json_schema",
        schema: {
          type: "object",
          properties: { post_text: { type: "string" } },
          required: ["post_text"],
          additionalProperties: false,
        },
      },
    },
    system,
    messages: [{ role: "user", content: user }],
  };
}

const MAX_POST_CHARS = 700;

/** Rules a post must pass before Make publishes it. Empty array = OK. */
export function checkCampaignText(text: string, service: Pick<CampaignService, "url" | "facts">): string[] {
  const problems: string[] = [];
  const t = String(text ?? "").trim();
  if (t.length < 40) problems.push("too short");
  if (t.length > MAX_POST_CHARS) problems.push(`longer than ${MAX_POST_CHARS} characters`);
  // Fixed rule 1: contact only through the site form. A share-to-WhatsApp link is not contact, but a post has no use for one.
  if (/(?:\+?972|\b0)[\s-]?5\d(?:[\s-]?\d){7}\b|\b0[2-9](?:[\s-]?\d){7}\b/.test(t)) problems.push("contains a phone number");
  if (/wa\.me|whatsapp|וואטסאפ|ווטסאפ/i.test(t)) problems.push("mentions WhatsApp");
  if (/[\w.+-]+@[\w-]+\.[\w.]+/.test(t)) problems.push("contains an email address");
  // Fixed rule 5 (no "משפטי" up front) and brand rules from the daily agent.
  if (/משפטי/.test(t)) problems.push('contains "משפטי"');
  if (/ASPHALT\s*MATCH/i.test(t)) problems.push("contains ASPHALT MATCH");
  // No prices in Facebook posts (Oded, 17.10.2026).
  if (stripPrices(t) !== t || /₪|ש["״”]ח|שקל/.test(t)) problems.push("contains a price");
  // Every number must come from the approved facts: no invented statistics.
  const allowed = new Set((service.facts.match(/\d[\d,.]*/g) ?? []).map((n) => n.replace(/[,.]$/, "")));
  // Numbers inside a link (a blog address like /2024-11-15-blog-post_14/) are not claims.
  const prose = t.replace(/https?:\/\/\S+/g, " ");
  for (const n of prose.match(/\d[\d,.]*/g) ?? []) {
    const num = n.replace(/[,.]$/, "");
    if (!allowed.has(num)) problems.push(`number not in the service facts: ${num}`);
  }
  if (!t.includes(service.url)) problems.push("missing the service link");
  return problems;
}

/** Constant-time comparison for the shared Make token. */
export function sameSecret(given: string, expected: string): boolean {
  if (!given || !expected || given.length !== expected.length) return false;
  let diff = 0;
  for (let i = 0; i < given.length; i++) diff |= given.charCodeAt(i) ^ expected.charCodeAt(i);
  return diff === 0;
}
