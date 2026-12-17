/**
 * D1-backed, non-repeating social feed for Make.com (Facebook, Instagram & LinkedIn).
 *
 * - Lecture slot: rotates sequentially across all 9 clean lecture visuals (zero duration claims).
 * - Service slot: picks randomly without repeats across all active services with .jpg share cards.
 * - Article slot: picks randomly without repeats across published blog articles with .jpg covers.
 * - LinkedIn daily feed (/api/daily-field-sales-post): idempotent per Israel calendar day unless
 *   ?next=1, drawing non-repeating field-sales articles via D1 history.
 */

import { stripPrices } from "./fb-pool.ts";
import { LAUNCH_LABEL } from "./fb-pool.ts";

export type SocialFeedKind = "lecture" | "service" | "article";

export interface SocialLectureItem {
  id: string;
  title: string;
  text: string;
  instagramText: string;
  imageUrl: string;
  url: string;
}

export interface SocialPoolItem {
  kind: "service" | "article";
  id: string;
  pillar?: "field" | "ceramics" | "legal";
  title: string;
  text: string;
  postText: string;
  instagramText: string;
  linkedinText: string;
  imageUrl: string;
  url: string;
}

export interface SocialPool {
  lectures: SocialLectureItem[];
  services: SocialPoolItem[];
  articles: SocialPoolItem[];
}

export interface SocialNextPayload {
  post: boolean;
  reason?: string;
  kind: SocialFeedKind;
  id?: string;
  title?: string;
  url?: string;
  image_url?: string;
  post_text?: string;
  instagram_caption?: string;
  date?: string;
  dry?: boolean;
}

export interface DailyLinkedInPayload {
  post: boolean;
  reason?: string;
  title?: string;
  url?: string;
  summary?: string;
  postText?: string;
  imageUrl?: string;
  dateStr?: string;
  totalPosts?: number;
}

const SITE_URL = "https://al-haasfalt.com";
export const LECTURE_URL = `${SITE_URL}/services/lectures/`;

interface LectureCopySeed {
  id: string;
  file: string;
  title: string;
  hook: string;
}

const LECTURE_SEEDS: readonly LectureCopySeed[] = [
  {
    id: "lecture-01",
    file: "lecture-01-coffee-keys.jpg",
    title: "על האספלט — מכירות שטח שבונות יחסים",
    hook: "לא עוד טכניקות סגירה שלוחצות על הלקוח בפינה. בהרצאה ״על האספלט״ מפרקים מה באמת הופך פגישת שטח ראשונה לשותפות עסקית שנמשכת שנים: שירות, אמינות, התמדה והיכרות אמיתית עם העבודה בשטח.",
  },
  {
    id: "lecture-02",
    file: "lecture-02-deal-vs-relationship.jpg",
    title: "עסקה היא רגע. מערכת יחסים היא תהליך.",
    hook: "עסקה חד-פעמית מסתיימת כשהחשבונית יוצאת. מערכת יחסים אמיתית גורמת ללקוח להרים טלפון לבד גם חצי שנה אחר כך — כי הוא יודע שיש על מי לסמוך.",
  },
  {
    id: "lecture-03",
    file: "lecture-03-driver-road.jpg",
    title: "מהכביש האמיתי: לקוח שעבר למתחרה",
    hook: "לקוח שעבר למתחרה עדיין ממשיך לקבל שירות, יחס ומענה כאילו לא קרה כלום. ככה משאירים את הדלת פתוחה — ובשטח, פעמים רבות היא נפתחת מחדש כשצריך שותף יציב.",
  },
  {
    id: "lecture-04",
    file: "lecture-04-open-door.jpg",
    title: "איך הופכים דלת סגורה לשותפות של שנים?",
    hook: "ברמת הגולן, בלי לחץ לסגור במקום, מוצר קטן אחד לניסיון פתח דלת שנראתה סגורה — ומשם נבנתה שותפות ארוכת טווח. בהרצאה עוברים על הסיפורים והכלים שמייצרים הזדמנות שנייה.",
  },
  {
    id: "lecture-05",
    file: "lecture-05-trust-handshake.jpg",
    title: "לא עוד טכניקות סגירה — אמון שמנצח כל מחיר",
    hook: "לפני שמדברים על מחיר, שואלים איך בונים אמון. לא ממציאים תשובה — אומרים ״אברר״ וחוזרים בזמן. כל הבטחה נכתבת: מי, מה ועד מתי. אלה הפרטים הקטנים שמפרידים בין סוכן מזדמן לשותף קבוע.",
  },
  {
    id: "lecture-06",
    file: "lecture-06-territory-25-years.jpg",
    title: "25 שנה על הכביש — חמש מערכות של שטח",
    hook: "בכניסה לעסק חדש מסתובבים, מתבוננים ומחכים שיפנו אליכם — בלי לשלוף טאבלט ביד. בהרצאה מרכזים ארבעה סיפורים אמיתיים וחמש מערכות מעשיות מהיום-יום של סוכני שטח.",
  },
  {
    id: "lecture-07",
    file: "lecture-07-road-to-door.jpg",
    title: "המהפך ב-180 מעלות — לא טורקים דלתות",
    hook: "שלוש שנות השקעה, ובסוף הלקוח קנה ממישהו אחר. לא טרקתי את הדלת. תוך חודשים הוא הפך ללקוח הגדול ביותר שלי. סיפור אמיתי מתוך הרצאת ״על האספלט״ לצוותים וארגונים.",
  },
  {
    id: "lecture-08",
    file: "lecture-08-steering-growth.jpg",
    title: "כלים מעשיים שכל צוות שטח לוקח למחרת בבוקר",
    hook: "לקוח חדש? נכנסים עם מוצר אחד, לא שופכים את כל הקטלוג בבת אחת. כשמישהו מתקשר מהשטח, הוא מקבל טיפול לפני עניינים משרדיים. פרקטיקה נקייה מתוך הרצאת ״על האספלט״.",
  },
  {
    id: "lecture-09",
    file: "lecture-09-oded-on-road.jpg",
    title: "הרצאת ״על האספלט״ של עודד פרץ",
    hook: "שבוע שלם מבומביי לדלהי בלי מילה על ההזמנה — כי הכבוד והיחסים קודמים ללחץ. ההזמנה הגיעה חודשים אחר כך. הרצאת השטח ״על האספלט״ של עודד פרץ זמינה עכשיו לתיאום לצוותים וארגונים.",
  },
];

export const LECTURE_SOCIAL_ITEMS: readonly SocialLectureItem[] = LECTURE_SEEDS.map((s) => ({
  id: s.id,
  title: s.title,
  text: [
    s.hook,
    `לפרטים, נושאי ההרצאה ותיאום לצוות:\n${LECTURE_URL}`,
    `${LAUNCH_LABEL} · al-haasfalt.com`,
    "#מכירות_שטח #סוכני_שטח #הרצאה_לארגונים #על_האספלט",
  ].join("\n\n"),
  instagramText: [
    s.hook,
    "לפרטים מלאים ותיאום הרצאה לצוות — הקישור בביו 👆 (al-haasfalt.com/services/lectures)",
    "#מכירות_שטח #סוכני_שטח #הרצאת_מכירות #ניהול_מכירות #על_האספלט",
  ].join("\n\n"),
  imageUrl: `${SITE_URL}/images/marketing/lecture/${s.file}`,
  url: LECTURE_URL,
}));

/**
 * Strips prices, banned phrases, contact details, lecture durations and the word "משפטי"
 * so automated posts stay strictly compliant with site marketing rules.
 */
export function sanitizeSocialText(raw: string): string {
  return stripPrices(String(raw ?? ""))
    .replace(/ASPHALT\s*MATCH/gi, "")
    .replace(/(?:\+?972|\b0)[\s-]?5\d(?:[\s-]?\d){7}\b|\b0[2-9](?:[\s-]?\d){7}\b/g, "")
    .replace(/[\w.+-]+@[\w-]+\.[\w.-]+/g, "")
    .replace(/wa\.me\/\S*|whatsapp|וואטסאפ|ווטסאפ/gi, "")
    .replace(/דיון\s+משפטי/g, "דיון")
    .replace(/ייעוץ\s+משפטי/g, "ייעוץ מקצועי")
    .replace(/סיוע\s+משפטי/g, "סיוע מקצועי")
    .replace(/משפטי(?:ים|ות|ת)?/g, "מקצועי")
    .replace(/₪|ש["״”]ח|שקלים|שקל/g, "")
    .replace(/[ \t]{2,}/g, " ")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

/** Israel calendar YYYY-MM-DD (DST-safe via Intl). */
export function getIsraelDateStr(now: Date = new Date()): string {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Jerusalem",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(now);
  const byType = new Map(parts.map((p) => [p.type, p.value]));
  return `${byType.get("year")}-${byType.get("month")}-${byType.get("day")}`;
}

/**
 * Picks an item from `items` without repeating recently used IDs.
 * - `sequential = true`: advances in circular order from the most recent item.
 * - `sequential = false`: picks randomly among unposted items; once the full pool has
 *   cycled, restarts excluding only the immediately previous item so back-to-back repeats
 *   cannot happen.
 */
export function selectNextSocialItem<T extends { id: string }>(
  items: readonly T[],
  recentIdsNewestFirst: readonly string[],
  options: { sequential?: boolean; rand?: () => number } = {},
): T | null {
  if (!items.length) return null;
  const lastId = recentIdsNewestFirst[0] ?? null;

  if (options.sequential) {
    if (!lastId) return items[0];
    const idx = items.findIndex((i) => i.id === lastId);
    return items[(idx + 1) % items.length];
  }

  const seen = new Set(recentIdsNewestFirst);
  const unseen = items.filter((i) => !seen.has(i.id));
  const pool =
    unseen.length > 0
      ? unseen
      : items.length > 1 && lastId
        ? items.filter((i) => i.id !== lastId)
        : items;

  const rand = options.rand ?? Math.random;
  const index = Math.min(pool.length - 1, Math.floor(rand() * pool.length));
  return pool[index];
}

export async function ensureSocialFeedSchema(db: D1Database): Promise<void> {
  await db
    .prepare(
      `CREATE TABLE IF NOT EXISTS social_feed_history (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        channel TEXT NOT NULL,
        kind TEXT NOT NULL,
        item_id TEXT NOT NULL,
        url TEXT NOT NULL,
        created_at TEXT NOT NULL
      )`,
    )
    .run();

  await db
    .prepare(
      `CREATE INDEX IF NOT EXISTS idx_social_feed_history_lookup
       ON social_feed_history (channel, kind, id DESC)`,
    )
    .run();

  await db
    .prepare(
      `CREATE TABLE IF NOT EXISTS social_daily_pick (
        slot_key TEXT PRIMARY KEY,
        payload_json TEXT NOT NULL,
        created_at TEXT NOT NULL
      )`,
    )
    .run();
}

async function getRecentItemIds(
  db: D1Database | undefined,
  channel: string,
  kind: string,
  limit: number,
): Promise<string[]> {
  if (!db) return [];
  await ensureSocialFeedSchema(db);
  const rows = await db
    .prepare(
      `SELECT item_id FROM social_feed_history
       WHERE channel = ? AND kind = ?
       ORDER BY id DESC
       LIMIT ?`,
    )
    .bind(channel, kind, Math.max(1, limit))
    .all<{ item_id: string }>();
  return (rows.results ?? []).map((r) => String(r.item_id));
}

async function recordItemPicked(
  db: D1Database | undefined,
  channel: string,
  kind: string,
  itemId: string,
  url: string,
  nowIso: string,
): Promise<void> {
  if (!db) return;
  await ensureSocialFeedSchema(db);
  await db
    .prepare(
      `INSERT INTO social_feed_history (channel, kind, item_id, url, created_at)
       VALUES (?, ?, ?, ?, ?)`,
    )
    .bind(channel, kind, itemId, url, nowIso)
    .run();
}

export async function consumeSocialPost(
  params: {
    db?: D1Database;
    pool: SocialPool;
    kind: SocialFeedKind;
    isShabbat: boolean;
    dryRun?: boolean;
    ignoreShabbat?: boolean;
    now?: Date;
    rand?: () => number;
  },
): Promise<SocialNextPayload> {
  const now = params.now ?? new Date();
  const dateStr = getIsraelDateStr(now);

  if (params.isShabbat && !params.ignoreShabbat) {
    return {
      post: false,
      reason: "Shabbat in Israel",
      kind: params.kind,
      date: dateStr,
    };
  }

  const channel = "fb_ig";

  if (params.kind === "lecture") {
    const lectures = params.pool.lectures?.length ? params.pool.lectures : LECTURE_SOCIAL_ITEMS;
    const recent = await getRecentItemIds(params.db, channel, "lecture", lectures.length + 5);
    const chosen = selectNextSocialItem(lectures, recent, { sequential: true, rand: params.rand });
    if (!chosen) return { post: false, reason: "no lecture items", kind: "lecture", date: dateStr };
    if (!params.dryRun) {
      await recordItemPicked(params.db, channel, "lecture", chosen.id, chosen.url, now.toISOString());
    }
    return {
      post: true,
      kind: "lecture",
      id: chosen.id,
      title: chosen.title,
      url: chosen.url,
      image_url: chosen.imageUrl,
      post_text: chosen.text,
      instagram_caption: chosen.instagramText,
      date: dateStr,
      dry: !!params.dryRun,
    };
  }

  const list = params.kind === "service" ? params.pool.services : params.pool.articles;
  if (!list?.length) {
    return { post: false, reason: `no ${params.kind} items in pool`, kind: params.kind, date: dateStr };
  }

  const recent = await getRecentItemIds(params.db, channel, params.kind, list.length + 10);
  const chosen = selectNextSocialItem(list, recent, { sequential: false, rand: params.rand });
  if (!chosen) {
    return { post: false, reason: `failed to select ${params.kind}`, kind: params.kind, date: dateStr };
  }

  if (!params.dryRun) {
    await recordItemPicked(params.db, channel, params.kind, chosen.id, chosen.url, now.toISOString());
  }

  return {
    post: true,
    kind: params.kind,
    id: chosen.id,
    title: chosen.title,
    url: chosen.url,
    image_url: chosen.imageUrl,
    post_text: chosen.postText,
    instagram_caption: chosen.instagramText,
    date: dateStr,
    dry: !!params.dryRun,
  };
}

export async function consumeDailyLinkedInPost(params: {
  db?: D1Database;
  pool: SocialPool;
  isShabbat: boolean;
  next?: boolean;
  dryRun?: boolean;
  skipShabbat?: boolean;
  now?: Date;
  rand?: () => number;
}): Promise<DailyLinkedInPayload> {
  const now = params.now ?? new Date();
  const dateStr = getIsraelDateStr(now);

  if (params.skipShabbat && params.isShabbat) {
    return { post: false, reason: "Shabbat in Israel", dateStr };
  }

  const fieldArticles = (params.pool.articles ?? []).filter(
    (a) => a.pillar === "field" || !a.pillar,
  );
  const sourceList = fieldArticles.length ? fieldArticles : params.pool.articles ?? [];
  if (!sourceList.length) {
    return { post: false, reason: "No field-sales posts available", dateStr, totalPosts: 0 };
  }

  const slotKey = `linkedin:${dateStr}`;
  if (params.db && !params.next && !params.dryRun) {
    await ensureSocialFeedSchema(params.db);
    const existing = await params.db
      .prepare(`SELECT payload_json FROM social_daily_pick WHERE slot_key = ?`)
      .bind(slotKey)
      .first<{ payload_json: string }>();
    if (existing?.payload_json) {
      try {
        const parsed = JSON.parse(existing.payload_json) as DailyLinkedInPayload;
        if (parsed?.url && parsed?.postText) {
          return { ...parsed, post: true, totalPosts: sourceList.length };
        }
      } catch {
        // Re-pick cleanly if stored payload is malformed
      }
    }
  }

  const recent = await getRecentItemIds(params.db, "linkedin", "article", sourceList.length + 10);
  const chosen = selectNextSocialItem(sourceList, recent, { sequential: false, rand: params.rand });
  if (!chosen) {
    return { post: false, reason: "No field-sales posts available", dateStr, totalPosts: sourceList.length };
  }

  const payload: DailyLinkedInPayload = {
    post: true,
    title: chosen.title,
    url: chosen.url,
    summary: chosen.text,
    postText: chosen.linkedinText || chosen.postText,
    imageUrl: chosen.imageUrl,
    dateStr,
    totalPosts: sourceList.length,
  };

  if (params.db && !params.dryRun) {
    await recordItemPicked(params.db, "linkedin", "article", chosen.id, chosen.url, now.toISOString());
    await params.db
      .prepare(
        `INSERT OR REPLACE INTO social_daily_pick (slot_key, payload_json, created_at)
         VALUES (?, ?, ?)`,
      )
      .bind(slotKey, JSON.stringify(payload), now.toISOString())
      .run();
  }

  return payload;
}
