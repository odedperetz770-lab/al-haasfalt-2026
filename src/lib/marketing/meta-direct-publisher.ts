/**
 * Direct, Make-free Meta Graph API v21.0 publisher for al-haasfalt.com.
 * Publishes ONLY to the official Facebook Business Page and linked Instagram Business Account.
 * NEVER posts to Facebook Groups, NEVER touches personal profiles, NEVER uses scraping/cookies.
 *
 * Ironclad Anti-Ban Guardrails:
 * 1. Default DRY RUN lock: nothing is sent unless META_DIRECT_LIVE === "on".
 * 2. Shabbat & Friday guard: Sunday–Thursday only, Israel daytime hours (09:00–19:00).
 * 3. Atomic 1-post-per-day cap via D1 marketing_flags (meta-direct-day:YYYY-MM-DD).
 * 4. 30-day no-repeat cooldown per item slug (meta-direct-slug:<slug>).
 * 5. Anti-spam caption validator (max 5 hashtags, zero engagement bait, valid site URL).
 * 6. Instagram JPEG check (Meta IG Content Publishing API requires JPEG URLs).
 */

import { isShabbatInIsrael } from "../shabbat.ts";
import databaseCounts from "../../data/database_counts.json" with { type: "json" };

export const META_GRAPH_VERSION = "v21.0";
export const META_GRAPH_BASE = `https://graph.facebook.com/${META_GRAPH_VERSION}`;
export const META_REPEAT_COOLDOWN_DAYS = 30;
export const META_MAX_HASHTAGS = 5;

export type MetaTopicKind = "sales_blog" | "ceramics_blog" | "service";

export interface MetaContentItem {
  slug: string;
  kind: MetaTopicKind;
  title: string;
  url: string;
  /** Must be a publicly reachable 1200x630 JPG (required by Instagram Graph API & best for FB). */
  imageUrl: string;
  caption: string;
  hashtags: string[];
}

export interface MetaDirectEnv {
  META_DIRECT_LIVE?: string;
  FB_PAGE_ID?: string;
  FACEBOOK_PAGE_ID?: string;
  FB_PAGE_ACCESS_TOKEN?: string;
  FB_PAGE_TOKEN?: string;
  IG_USER_ID?: string;
  DB?: {
    prepare: (sql: string) => {
      bind: (...args: unknown[]) => {
        run: () => Promise<{ meta?: { changes?: number } }>;
        first: <T = Record<string, unknown>>() => Promise<T | null>;
        all: <T = Record<string, unknown>>() => Promise<{ results?: T[] }>;
      };
      run: () => Promise<unknown>;
      all: <T = Record<string, unknown>>() => Promise<{ results?: T[] }>;
    };
  };
}

export interface MetaPublishResult {
  ok: boolean;
  mode: "dry_run" | "live" | "blocked";
  reason?: string;
  item?: MetaContentItem;
  caption?: string;
  facebook?: { attempted: boolean; id?: string; error?: string };
  instagram?: { attempted: boolean; id?: string; skippedReason?: string; error?: string };
}

const SITE = "https://al-haasfalt.com";

/**
 * Balanced editorial pool combining field-sales articles, ceramics/porcelain guides,
 * and flagship services. Every image is a verified public JPG on al-haasfalt.com.
 */
export const META_CONTENT_POOL: readonly MetaContentItem[] = [
  {
    slug: "why-i-built-the-field-sales-lecture",
    kind: "sales_blog",
    title: "מהלילות במלון בזמן המלחמה ועד לבמה: למה בניתי הרצאה על מכירות שטח",
    url: `${SITE}/blog/why-i-built-the-field-sales-lecture/`,
    imageUrl: `${SITE}/images/lecture/og-lecture-golan.jpg?v=2026-12-25`,
    caption:
      "זה התחיל בלילות שקטים בחדר מלון בזמן המלחמה, כשהכבישים נרגעים והראש לא נכבה.\n\nלא בניתי הרצאה כדי לחנך אנשי מכירות שטח — מספיק סלייד אחד שישנה ביקור אחד אצל סוכן אחד, חדש או ותיק, וכבר זה שווה הכול.\n\nלקריאת הסיפור המלא בבלוג:",
    hashtags: ["#מכירות_שטח", "#סוכני_שטח", "#הרצאות", "#על_האספלט"],
  },
  {
    slug: "ceramics-shade-variation-v-rating-installation-guide",
    kind: "ceramics_blog",
    title: "שינוי גוון (Shade Variation) ודירוג V1–V4 באריחי פורצלן וקרמיקה",
    url: `${SITE}/blog/ceramics-shade-variation-v-rating-installation-guide/`,
    imageUrl: `${SITE}/og/default.jpg`,
    caption:
      "למה רצפת הפורצלן בבית נראית לפעמים שונה מהלוח שראיתם באולם התצוגה?\n\nהכול מתחיל בדירוג V1–V4 (Shade Variation), בקליבר האריח ובערבוב נכון מ-4 משטחים לפני ההתקנה.\n\nלמדריך הטכני המלא לאדריכלים, קבלנים ומשפצים:",
    hashtags: ["#גרניט_פורצלן", "#קרמיקה", "#עיצוב_פנים", "#על_האספלט"],
  },
  {
    slug: "service-database",
    kind: "service",
    title: "מאגר לקוחות B2B לסוכני שטח",
    url: `${SITE}/database/`,
    imageUrl: `${SITE}/images/og/database-og.jpg?v=2026-12-25`,
    caption:
      `נכנסים לטריטוריה חדשה או קולטים סוכן שטח חדש? במקום לבזבז שבועות על חיפושים בגוגל — ${databaseCounts.total.toLocaleString("he-IL")} עסקים בישראל מסודרים לפי אזור וענף, עם טלפון, כתובת וניווט Waze בקליק.\n\nלמאגר העסקים הארצי:`,
    hashtags: ["#מכירות_שטח", "#B2B", "#סוכני_שטח", "#על_האספלט"],
  },
  {
    slug: "power-of-technical-knowledge-field-sales",
    kind: "sales_blog",
    title: "הכוח שבידע טכני במכירות שטח",
    url: `${SITE}/blog/power-of-technical-knowledge-field-sales/`,
    imageUrl: `${SITE}/images/lecture/og-lecture-golan.jpg?v=2026-12-25`,
    caption:
      "תקלה מורכבת אצל לקוח ענק בגרמניה, שלוש שעות באולם הציוד, ורגע אחד של תושייה ששיחרר תשלום תקוע והביא מכתב תודה.\n\nלמה ידע טכני אמיתי הוא הנשק הכי שקט וחזק של איש מכירות שטח:\n",
    hashtags: ["#מכירות_שטח", "#B2B", "#אמון", "#על_האספלט"],
  },
  {
    slug: "service-cv",
    kind: "service",
    title: "כתיבת ושדרוג קורות חיים מותאמים למשרה (ATS)",
    url: `${SITE}/services/cv/`,
    imageUrl: `${SITE}/images/og/cv-og.jpg?v=2026-12-25`,
    caption:
      "שולחים קורות חיים ולא חוזרים אליכם? ברוב המקרים מערכת הסינון (ATS) עוצרת את הקובץ עוד לפני שעין אנושית ראתה אותו.\n\nבנייה או שדרוג למשרה ספציפית עם תצוגה חיה, Word ו-PDF — בתשלום חד-פעמי ובלי מנוי חודשי:",
    hashtags: ["#קורות_חיים", "#חיפוש_עבודה", "#קריירה", "#על_האספלט"],
  },
  {
    slug: "ceramics-anti-slip-porcelain-guide",
    kind: "ceramics_blog",
    title: "מדריך תקני החלקה (R9–R13) ותחזוקת גרניט פורצלן",
    url: `${SITE}/blog/2026-06-25-ceramics-anti-slip-outdoor-porcelain-tiles/`,
    imageUrl: `${SITE}/og/default.jpg`,
    caption:
      "R9, R10, R11, לפאטו או מאט — איזה גימור באמת מתאים לחדר רחצה ומרפסת לפי תקן ישראלי 2279, ואיך מנקים גרניט פורצלן בלי להרוס את המשטח?\n\nלמדריך המלא בבלוג:",
    hashtags: ["#גרניט_פורצלן", "#ריצוף", "#תקן_2279", "#על_האספלט"],
  },
  {
    slug: "service-right-timing",
    kind: "service",
    title: "בצומת החלטות — דוח החלטה אישי",
    url: `${SITE}/services/right-timing/`,
    imageUrl: `${SITE}/images/og/right-timing-og.jpg?v=2026-12-25`,
    caption:
      "עומדים בצומת דרכים — החלפת תפקיד, חתימה על עסקה או שינוי כיוון — ולא בטוחים אם לפעול עכשיו או לחכות?\n\nדוח אישי שמחבר ניתוח מעשי של החלופות עם מפת לידה מחושבת, חלונות זמן ותוכנית ל-14 יום:",
    hashtags: ["#קריירה", "#קבלת_החלטות", "#הזמן_הנכון", "#על_האספלט"],
  },
  {
    slug: "listening-under-pressure-field-sales-arraba",
    kind: "sales_blog",
    title: "הקשבה תחת לחץ: הסיפור מעראבה",
    url: `${SITE}/blog/listening-under-pressure-field-sales-arraba/`,
    imageUrl: `${SITE}/images/lecture/og-lecture-golan.jpg?v=2026-12-25`,
    caption:
      "טלפונים לא מפסיקים לצלצל, לחץ להספיק לעוד לקוח בטבריה — ובכל זאת בחרתי לשים את הטלפון בצד ולהקשיב באמת לבעל עסק שפרש את הלב.\n\nאיך שעה של הקשבה אמיתית הובילה להזמנה נדיבה בלי מיקוח על שקל:",
    hashtags: ["#מכירות_שטח", "#הקשבה", "#בניית_אמון", "#על_האספלט"],
  },
  {
    slug: "service-templates",
    kind: "service",
    title: "תבניות הסכמים ומכתבים חינם",
    url: `${SITE}/templates/`,
    imageUrl: `${SITE}/images/og/templates-og.jpg?v=2026-12-25`,
    caption:
      "צריכים הסכם סוכן שטח, NDA, מכתב התפטרות, זיכרון דברים או חוזה שכירות? תבניות מסודרות למילוי ישיר בדפדפן והורדה מיידית ב-Word ו-PDF — חינם וללא הרשמה:",
    hashtags: ["#הסכמים", "#עסקים", "#סוכני_שטח", "#על_האספלט"],
  },
  {
    slug: "service-driver-shield",
    kind: "service",
    title: "מגן נהג — ערעור על דוח חניה או תנועה",
    url: `${SITE}/services/driver-shield/`,
    imageUrl: `${SITE}/images/og/driver-shield-og.jpg?v=2026-12-25`,
    caption:
      "מי שנמצא כל יום על הכביש יודע כמה מהר דוח אחד או נקודות תעבורה יכולים לסבך את השגרה.\n\nמעלים צילום של הדוח, בודקים עילות ביטול או המרה באזהרה, ומקבלים מכתב מסודר להגשה עצמית:",
    hashtags: ["#מגן_נהג", "#דוחות_תנועה", "#נהגים", "#על_האספלט"],
  },
];

const BANNED_BAIT_PATTERNS = [
  /תייגו\s+\d+/u,
  /שתפו\s+וזכו/u,
  /הגיבו\s+["״'].+["״']\s+וקבלו/u,
  /לייק\s+אם/u,
];

export function formatMetaCaption(item: MetaContentItem): string {
  const tags = item.hashtags.slice(0, META_MAX_HASHTAGS).join(" ");
  return `${item.caption.trim()}\n${item.url}\n\n${tags}`.trim();
}

export function validateMetaCaption(item: MetaContentItem): { ok: boolean; errors: string[] } {
  const errors: string[] = [];
  if (!item.url.startsWith("https://al-haasfalt.com/")) {
    errors.push("URL must point to https://al-haasfalt.com/");
  }
  if (item.hashtags.length > META_MAX_HASHTAGS) {
    errors.push(`Too many hashtags (${item.hashtags.length} > ${META_MAX_HASHTAGS})`);
  }
  const full = formatMetaCaption(item);
  if (full.length > 2000) {
    errors.push("Caption exceeds safe length (2000 chars)");
  }
  for (const pat of BANNED_BAIT_PATTERNS) {
    if (pat.test(full)) {
      errors.push(`Engagement-bait pattern matched: ${pat}`);
    }
  }
  return { ok: errors.length === 0, errors };
}

export function isJpegImageUrl(url: string): boolean {
  const clean = url.split("?")[0].toLowerCase();
  return clean.endsWith(".jpg") || clean.endsWith(".jpeg");
}

/**
 * Checks whether posting is allowed right now in Israel:
 * - Sunday–Thursday only (no Friday, no Saturday, no Shabbat).
 * - Daytime hours only (09:00–19:00 Israel time).
 */
export function checkPostingWindowIsrael(now: Date = new Date()): { allowed: boolean; reason?: string; dateKey: string } {
  const fmt = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Jerusalem",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    weekday: "short",
    hour: "2-digit",
    hour12: false,
  });
  const parts = Object.fromEntries(fmt.formatToParts(now).map((p) => [p.type, p.value]));
  const dateKey = `${parts.year}-${parts.month}-${parts.day}`;
  const weekday = parts.weekday; // Sun, Mon, Tue, Wed, Thu, Fri, Sat
  const hour = Number(parts.hour ?? "0");

  if (isShabbatInIsrael(now) || weekday === "Fri" || weekday === "Sat") {
    return { allowed: false, reason: "shabbat_or_weekend_guard", dateKey };
  }
  if (hour < 9 || hour >= 19) {
    return { allowed: false, reason: `outside_daytime_window_${hour}h`, dateKey };
  }
  return { allowed: true, dateKey };
}

/** Picks the next eligible item that was NOT posted in the last META_REPEAT_COOLDOWN_DAYS. */
export function pickNextMetaItem(
  recentPostedMap: Record<string, string>,
  now: Date = new Date(),
  pool: readonly MetaContentItem[] = META_CONTENT_POOL,
): MetaContentItem | null {
  const cutoffMs = now.getTime() - META_REPEAT_COOLDOWN_DAYS * 24 * 60 * 60 * 1000;
  for (const item of pool) {
    const lastIso = recentPostedMap[item.slug];
    if (!lastIso) return item;
    const lastMs = Date.parse(lastIso);
    if (Number.isNaN(lastMs) || lastMs < cutoffMs) return item;
  }
  return null;
}

async function ensureFlagsTable(db: NonNullable<MetaDirectEnv["DB"]>) {
  await db
    .prepare(
      "CREATE TABLE IF NOT EXISTS marketing_flags (key TEXT PRIMARY KEY, value TEXT NOT NULL, updated_at TEXT NOT NULL)",
    )
    .run();
}

async function loadRecentSlugMap(db: MetaDirectEnv["DB"]): Promise<Record<string, string>> {
  if (!db) return {};
  await ensureFlagsTable(db);
  const rows = await db
    .prepare("SELECT key, updated_at FROM marketing_flags WHERE key LIKE 'meta-direct-slug:%'")
    .all<{ key: string; updated_at: string }>();
  const map: Record<string, string> = {};
  for (const r of rows.results ?? []) {
    map[r.key.replace(/^meta-direct-slug:/, "")] = r.updated_at;
  }
  return map;
}

async function claimMetaDay(db: MetaDirectEnv["DB"], dateKey: string, nowIso: string): Promise<boolean> {
  if (!db) return true;
  await ensureFlagsTable(db);
  const res = await db
    .prepare("INSERT OR IGNORE INTO marketing_flags (key, value, updated_at) VALUES (?, 'claimed', ?)")
    .bind(`meta-direct-day:${dateKey}`, nowIso)
    .run();
  return (res.meta?.changes ?? 0) > 0;
}

async function markSlugPosted(db: MetaDirectEnv["DB"], slug: string, nowIso: string): Promise<void> {
  if (!db) return;
  await ensureFlagsTable(db);
  await db
    .prepare(
      "INSERT INTO marketing_flags (key, value, updated_at) VALUES (?, 'posted', ?) ON CONFLICT(key) DO UPDATE SET value='posted', updated_at=excluded.updated_at",
    )
    .bind(`meta-direct-slug:${slug}`, nowIso)
    .run();
}

/** Safe preview: never mutates D1, never calls Meta Graph API. */
export async function previewNextMetaPost(env: MetaDirectEnv, now: Date = new Date()) {
  const window = checkPostingWindowIsrael(now);
  const recent = await loadRecentSlugMap(env.DB);
  const item = pickNextMetaItem(recent, now);
  const validation = item ? validateMetaCaption(item) : { ok: false, errors: ["All items in 30-day cooldown"] };
  const pageId = (env.FB_PAGE_ID || env.FACEBOOK_PAGE_ID || "").trim();
  const token = (env.FB_PAGE_ACCESS_TOKEN || env.FB_PAGE_TOKEN || "").trim();
  const igUserId = (env.IG_USER_ID || "").trim();

  return {
    liveEnabled: env.META_DIRECT_LIVE === "on",
    configured: {
      hasPageId: Boolean(pageId),
      hasPageToken: Boolean(token),
      hasIgUserId: Boolean(igUserId),
    },
    postingWindow: window,
    item,
    caption: item ? formatMetaCaption(item) : null,
    captionValid: validation,
    instagramEligible: Boolean(item && igUserId && isJpegImageUrl(item.imageUrl)),
  };
}

/**
 * Executes one safe Meta Graph API publish (Facebook Business Page + optional Instagram Business).
 * In DRY RUN mode (META_DIRECT_LIVE !== "on"), returns the exact payload without making any external call.
 */
export async function runMetaDirectPublish(
  env: MetaDirectEnv,
  opts: { now?: Date; forceWindow?: boolean; fetchImpl?: typeof fetch } = {},
): Promise<MetaPublishResult> {
  const now = opts.now ?? new Date();
  const nowIso = now.toISOString();
  const window = checkPostingWindowIsrael(now);

  if (!opts.forceWindow && !window.allowed) {
    return { ok: false, mode: "blocked", reason: window.reason };
  }

  const recent = await loadRecentSlugMap(env.DB);
  const item = pickNextMetaItem(recent, now);
  if (!item) {
    return { ok: false, mode: "blocked", reason: "all_items_in_30d_cooldown" };
  }

  const check = validateMetaCaption(item);
  if (!check.ok) {
    return { ok: false, mode: "blocked", reason: `caption_rejected: ${check.errors.join("; ")}`, item };
  }

  const caption = formatMetaCaption(item);
  const isLive = env.META_DIRECT_LIVE === "on";
  const pageId = (env.FB_PAGE_ID || env.FACEBOOK_PAGE_ID || "").trim();
  const token = (env.FB_PAGE_ACCESS_TOKEN || env.FB_PAGE_TOKEN || "").trim();
  const igUserId = (env.IG_USER_ID || "").trim();

  if (!isLive) {
    return {
      ok: true,
      mode: "dry_run",
      reason: "META_DIRECT_LIVE is not 'on' (safe dry run)",
      item,
      caption,
      facebook: { attempted: false },
      instagram: {
        attempted: false,
        skippedReason: igUserId ? "dry_run" : "IG_USER_ID not configured",
      },
    };
  }

  if (!pageId || !token) {
    return {
      ok: false,
      mode: "blocked",
      reason: "missing_FB_PAGE_ID_or_FB_PAGE_ACCESS_TOKEN",
      item,
      caption,
    };
  }

  // Atomic 1-post-per-day claim BEFORE sending any external API request.
  const claimed = await claimMetaDay(env.DB, window.dateKey, nowIso);
  if (!claimed) {
    return { ok: false, mode: "blocked", reason: `daily_cap_reached_${window.dateKey}`, item };
  }

  const doFetch = opts.fetchImpl ?? fetch;
  const fbRes: MetaPublishResult["facebook"] = { attempted: true };
  const igRes: MetaPublishResult["instagram"] = { attempted: false };

  // 1. Official Facebook Business Page photo post: POST /{pageId}/photos
  try {
    const fbBody = new URLSearchParams({
      url: item.imageUrl,
      caption,
      published: "true",
      access_token: token,
    });
    const r = await doFetch(`${META_GRAPH_BASE}/${encodeURIComponent(pageId)}/photos`, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: fbBody.toString(),
    });
    const json = (await r.json().catch(() => ({}))) as { id?: string; post_id?: string; error?: { message?: string } };
    if (!r.ok || !json.id) {
      fbRes.error = json.error?.message || `HTTP ${r.status}`;
    } else {
      fbRes.id = json.post_id || json.id;
    }
  } catch (err) {
    fbRes.error = err instanceof Error ? err.message : String(err);
  }

  // 2. Official Instagram Business 2-step publish (only if IG_USER_ID set and image is JPEG)
  if (igUserId && isJpegImageUrl(item.imageUrl)) {
    igRes.attempted = true;
    try {
      const createBody = new URLSearchParams({
        image_url: item.imageUrl,
        caption,
        access_token: token,
      });
      const cRes = await doFetch(`${META_GRAPH_BASE}/${encodeURIComponent(igUserId)}/media`, {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: createBody.toString(),
      });
      const cJson = (await cRes.json().catch(() => ({}))) as { id?: string; error?: { message?: string } };
      if (!cRes.ok || !cJson.id) {
        igRes.error = cJson.error?.message || `create HTTP ${cRes.status}`;
      } else {
        const pubBody = new URLSearchParams({
          creation_id: cJson.id,
          access_token: token,
        });
        const pRes = await doFetch(`${META_GRAPH_BASE}/${encodeURIComponent(igUserId)}/media_publish`, {
          method: "POST",
          headers: { "Content-Type": "application/x-www-form-urlencoded" },
          body: pubBody.toString(),
        });
        const pJson = (await pRes.json().catch(() => ({}))) as { id?: string; error?: { message?: string } };
        if (!pRes.ok || !pJson.id) {
          igRes.error = pJson.error?.message || `publish HTTP ${pRes.status}`;
        } else {
          igRes.id = pJson.id;
        }
      }
    } catch (err) {
      igRes.error = err instanceof Error ? err.message : String(err);
    }
  } else if (!igUserId) {
    igRes.skippedReason = "IG_USER_ID not configured";
  } else {
    igRes.skippedReason = "image is not JPEG";
  }

  if (fbRes.id || igRes.id) {
    await markSlugPosted(env.DB, item.slug, nowIso);
  }

  return {
    ok: Boolean(fbRes.id || igRes.id),
    mode: "live",
    item,
    caption,
    facebook: fbRes,
    instagram: igRes,
  };
}
