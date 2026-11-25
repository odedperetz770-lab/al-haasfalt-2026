/**
 * The Facebook agent's content pool: field-sales articles, ceramics articles and site services.
 * Built at build time into /marketing/fb-pool.json (src/pages/marketing/fb-pool.json.ts) from
 * the real blog collection and the service share cards, so every post carries the item's own
 * image and a direct link. The Worker reads that file through ASSETS and picks at random.
 */

export type PoolKind = "field" | "ceramics" | "service";
export const POOL_KINDS: PoolKind[] = ["field", "ceramics", "service"];

export interface PoolItem {
  kind: PoolKind;
  /** Absolute https URL of the article or service page. */
  url: string;
  title: string;
  /** Article excerpt, or the service's share message. */
  text: string;
  /** Services: absolute https URL of the service's own share card. */
  image?: string;
  /** Articles: the topic illustration for the brand card (src/lib/marketing/article-card.ts). */
  art?: string;
}

/**
 * Topics Oded keeps out of the Facebook posts until those services launch in full (16.10.2026):
 * agent circles, consulting, interview prep and candidate screening. Matched on the title and URL.
 * Remove a pattern here to bring its topic back.
 */
export const PAUSED_TOPICS: RegExp[] = [
  /מעגל(?:י)? (?:ה)?סוכנים/,
  /ייעוץ|יועץ/,
  /ראיון|ראיונות|מראיי|interview/i,
  /סינון (?:מועמד|סוכנ)|מיון מועמד|screening/i,
];

/**
 * Services that appear in Facebook posts (Oded, 17.10.2026): the main services and the CV services.
 * Articles (field sales and ceramics tiles) are always in the pool. Add a slug here to bring a service in.
 * Contract building is off the site, so it is out of the posts too (Oded, 22.10.2026).
 */
export const FB_SERVICE_SLUGS: ReadonlySet<string> = new Set([
  "cv-polish", "cv-custom", "executive-resume",
  "goready", "right-timing", "database",
  "before-you-sign",
]);

/** No prices in Facebook posts (Oded, 17.10.2026): drops a trailing "ב-5 ₪" style phrase from the text. */
export function stripPrices(text: string): string {
  return text
    .replace(/,?\s*(?:רק\s+)?(?:ב[-־]?)?\d+(?:[.,]\d+)?\s*(?:₪|ש["״”]ח|שקלים|שקל)(?:\s*בלבד)?(?:\s*\(תעריף הרצה\))?/g, "")
    .replace(/[ \t]+([:.,])/g, "$1")
    .replace(/[ \t]{2,}/g, " ");
}

export function isPausedTopic(item: Pick<PoolItem, "title" | "url">): boolean {
  return PAUSED_TOPICS.some((re) => re.test(`${item.title} ${item.url}`));
}

/** Small corner label on every post image, and the last line of the post text. */
export const LAUNCH_LABEL = "אתר בהשקה";

/** An item posted within this many days is not picked again while others are left. */
export const REPEAT_WINDOW_DAYS = 45;

const HASHTAGS: Record<PoolKind, string> = {
  field: "#מכירות_שטח #סוכני_שטח #על_האספלט",
  ceramics: "#קרמיקה #אריחי_פורצלן #על_האספלט",
  service: "#סוכני_שטח #על_האספלט",
};

/**
 * Random kind (not the same as the previous post when another kind has items), then a random
 * item of that kind that was not posted recently. Falls back to any item of the kind once all
 * were used inside the window.
 */
export function pickPoolItem(
  pool: PoolItem[],
  recentUrls: Set<string>,
  lastKind: PoolKind | null,
  rand: () => number = Math.random,
): PoolItem | null {
  const kinds = POOL_KINDS.filter((k) => pool.some((i) => i.kind === k));
  if (!kinds.length) return null;
  const choices = kinds.length > 1 && lastKind ? kinds.filter((k) => k !== lastKind) : kinds;
  const kind = choices[Math.floor(rand() * choices.length)];
  const ofKind = pool.filter((i) => i.kind === kind);
  const fresh = ofKind.filter((i) => !recentUrls.has(i.url));
  const from = fresh.length ? fresh : ofKind;
  return from[Math.floor(rand() * from.length)];
}

export function buildPoolPostText(item: PoolItem): string {
  const lead = item.kind === "service" ? "לשירות:" : "לקריאת המאמר המלא:";
  const body = stripPrices(item.kind === "service" ? item.text : `${item.title}\n\n${item.text}`);
  return [body, `👈 ${lead} ${item.url}`, `${LAUNCH_LABEL} · al-haasfalt.com`, HASHTAGS[item.kind]].join("\n\n");
}

/** Keeps only well-formed items (https links and images, non-empty text). */
export function validPoolItems(raw: unknown): PoolItem[] {
  if (!Array.isArray(raw)) return [];
  return raw.filter(
    (i): i is PoolItem =>
      !!i &&
      POOL_KINDS.includes(i.kind) &&
      typeof i.url === "string" && i.url.startsWith("https://") &&
      (i.kind === "service"
        ? typeof i.image === "string" && i.image.startsWith("https://")
        : typeof i.art === "string" && i.art !== "") &&
      typeof i.title === "string" && i.title.trim() !== "" &&
      typeof i.text === "string" && i.text.trim() !== "",
  );
}

const escHtml = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

/** 1200x630 page for the browser screenshot: a service share card with the small launch label on its road band. */
export function labeledImagePage(imageUrl: string): string {
  return `<!doctype html><html><head><meta charset="utf-8"><style>
html,body{margin:0;width:1200px;height:630px;background:#0A192F;overflow:hidden}
img{display:block;width:1200px;height:630px;object-fit:cover}
.tag{position:absolute;bottom:38px;left:40px;padding:6px 16px;border-radius:999px;background:#0A192F;border:1px solid #D4AF37;color:#D4AF37;font:700 22px/1.2 Heebo,Arial,sans-serif;direction:rtl}
</style></head><body><img src="${imageUrl.startsWith("data:") ? imageUrl : escHtml(imageUrl)}" alt=""><div class="tag">${LAUNCH_LABEL}</div></body></html>`;
}
