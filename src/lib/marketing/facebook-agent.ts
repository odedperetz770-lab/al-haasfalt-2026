/**
 * Facebook Marketing Agent for al-haasfalt.com
 * Target page: FB_PAGE_ID (no default - must be set on purpose).
 * Live posting only when FB_LIVE_POSTING = "on"; otherwise every run is a dry run
 * (post generated + preview email, nothing sent to Facebook).
 *
 * Automated publishing: ONE post a day to the business page, in the noon window (FB_DAILY_SLOT).
 * The slot texts below are kept for the old fixed templates (admin templateIndex only):
 *   Slot 1 (07:30 - Morning): Field/traffic article + tools/contracts/driver shield.
 *   Slot 2 (13:00 - Noon): Business owners/managers article + WhatsApp connection, commercial contracts & B2B database.
 *   Slot 3 (19:00 - Evening): Career, commissions or contracts article + CV upgrade, contract check before signing and lease generator.
 *
 * Rules:
 * - Real blog insight from /blog/** + complementary service.
 * - Each post names only its own service's price (config/prices.ts); no blanket price claim.
 * - STRICT BAN ON ANY MENTION OF "ASPHALT MATCH" (removed).
 * - Generates "First Comment" (נוסח תגובה ראשונה) draft for Oded to copy into groups.
 * - 5 rotating authentic styles:
 *     1. Documentary field desk with espresso, keys, highlighted contract.
 *     2. Clean economic press typographic card (navy #1a2a4a, gold #f4a236).
 *     3. Close-up A4 contract with blue pen note.
 *     4. Driver seat POV on Israeli highway at sunrise.
 *     5. Clean tool display.
 * - Mandatory Hebrew badge: "אתר בהרצה | al-haasfalt.com"
 * - Clickable Link Card to official page + rich email notification to odedperetz770@gmail.com.
 */

import { PRICES, priceLabel } from "../../config/prices.ts";
import { buildMakePayload, makeLiveStatus, makeWebhookUrl, sendToMake } from "./make-publisher.ts";
import { isShabbatInIsrael } from "../shabbat.ts";
import { ODED_OPS_EMAIL, BRANDED_FROM_DEFAULT } from "../ops-contacts.ts";
import {
  type MarketingGroup,
  getNextMarketingGroup,
  markGroupScheduled,
  scanAndDiscoverMarketingGroups,
} from "./group-scanner.ts";
import { type PoolItem, type PoolKind, POOL_KINDS, REPEAT_WINDOW_DAYS, buildPoolPostText, isPausedTopic, pickPoolItem } from "./fb-pool.ts";

export const FB_OFFICIAL_PAGE_ID = "61568478185680";

/**
 * Facebook groups are off (Oded, 16.10.2026): posts go to the business page only. No group is
 * assigned to a post, the preview email has no group button, and the weekly group scan does not run.
 * Set to true to bring the group suggestions back.
 */
export const FB_GROUPS_ENABLED = false;
/**
 * One post a day to the business page (Oded, 16.10.2026), in the noon window (12:45-14:30 Israel).
 * The day is claimed in marketing_flags (fb-day:<date>), so a second run, the old
 * al-haasfalt-com-production copy writing to the same log, or a manual admin post cannot add another.
 */
export const FB_DAILY_SLOT: MarketingSlot = "noon";
export const fbDayClaimKey = (dateStr: string) => `fb-day:${dateStr}`;

/** Claims today's single post. True = this caller may post; false = today is already taken. */
export async function claimFacebookDay(db: any, dateStr: string, nowIso: string): Promise<boolean> {
  if (!db) return true;
  await db.prepare("CREATE TABLE IF NOT EXISTS marketing_flags (key TEXT PRIMARY KEY, value TEXT NOT NULL, updated_at TEXT NOT NULL)").run();
  const claim = await db.prepare("INSERT OR IGNORE INTO marketing_flags (key, value, updated_at) VALUES (?, 'claimed', ?)")
    .bind(fbDayClaimKey(dateStr), nowIso)
    .run();
  return !!claim.meta?.changes;
}

/** Gives today's claim back after a run that did not publish, so a later run (or a manual retry) can post. */
export async function releaseFacebookDay(db: any, dateStr: string): Promise<void> {
  if (!db) return;
  await db.prepare("DELETE FROM marketing_flags WHERE key = ?").bind(fbDayClaimKey(dateStr)).run().catch(() => null);
}

export const MANDATORY_BADGE_TEXT = 'אתר בהרצה | al-haasfalt.com';

export type MarketingSlot = "morning" | "noon" | "evening";
export type ImageStyle = "desk" | "card" | "contract" | "pov" | "tool";

export interface SlotDefinition {
  id: MarketingSlot;
  labelHe: string;
  targetAudience: string;
  preferredHourIsrael: number;
  preferredMinuteIsrael: number;
}

export const MARKETING_SLOTS: Record<MarketingSlot, SlotDefinition> = {
  morning: {
    id: "morning",
    labelHe: "סלוט בוקר (07:30) — סוכני שטח, תנועה והדרכים",
    targetAudience: "סוכני שטח בתחילת יום, נהגים, אנשי מכירות בדרכים",
    preferredHourIsrael: 7,
    preferredMinuteIsrael: 30,
  },
  noon: {
    id: "noon",
    labelHe: "סלוט צהריים (13:00) — בעלי עסקים, מנהלים ורשתות הפצה",
    targetAudience: "מנהלי מכירות, בעלי עסקים, סמנכ\"לי מסחר",
    preferredHourIsrael: 13,
    preferredMinuteIsrael: 0,
  },
  evening: {
    id: "evening",
    labelHe: "סלוט ערב (19:00) — קריירה, חוזים, עמלות ובדיקה לפני חתימה",
    targetAudience: "סוכנים ומנהלים שסיימו את יום העבודה ובוחנים את תנאי השכר, החוזים והקריירה שלהם",
    preferredHourIsrael: 19,
    preferredMinuteIsrael: 0,
  },
};

export interface PostTemplate {
  slug: string;
  title: string;
  articleUrl: string;
  serviceUrl: string;
  serviceName: string;
  hook: string;
  insight: string;
  ctaText: string;
  firstCommentHook: string;
  imageStyle: ImageStyle;
}

export const SLOT_TEMPLATES: Record<MarketingSlot, PostTemplate[]> = {
  morning: [
    {
      slug: "2026-08-07-blog-post_592",
      title: "\"אני אחזור אליך\" - למה זו ההבטחה הכי חשובה שסוכן שטח נותן",
      articleUrl: "https://al-haasfalt.com/blog/2026-08-07-blog-post_592/",
      serviceUrl: "https://al-haasfalt.com/services/field-agent-calculator/",
      serviceName: "מחשבון שכר לסוכן שטח וניהול תפוקה",
      hook: "בוקר טוב מהכביש. המשפט \"אני אחזור אליך בעוד שעה עם תשובה\" הוא המבחן האמיתי היחיד של סוכן שטח.",
      insight: "לקוח B2B שומע עשרות הבטחות בשבוע. כשאתה מתקשר בדיוק בשעה שאמרת — עוד לפני שסגרת מחיר, קנית אמינות. שטח לא נבנה על כריזמה, אלא על דיוק של שעון שוויצרי ועמידה במילה.",
      ctaText: "מתחילים את היום על האספלט? כל הכלים המקצועיים, מחשבוני השכר, מגן הנהג ובדיקות החוזים פתוחים עכשיו באתר:",
      firstCommentHook: "לסוכנים שמתחילים יום בדרכים — טיפ ששווה כסף וקישור לכל הכלים:",
      imageStyle: "pov",
    },
    {
      slug: "driver-shield-appeals",
      title: "חטפתם דוח תנועה או חניה בעבודה בשטח? אל תמהרו לשלם על אוטומט",
      articleUrl: "https://al-haasfalt.com/services/driver-shield/",
      serviceUrl: "https://al-haasfalt.com/services/driver-shield/",
      serviceName: `מגן נהג — הגשת ערעור על דוחות תנועה וחניה ב-${priceLabel("driver_shield")}`,
      hook: "עובדים בשטח וספגתם דוח חניה בפריקה וטעינה או דוח תנועה בעומס? עצרו רגע לפני התשלום.",
      insight: "למעלה מ-30% מדוחות התנועה והחניה העירוניים בישראל סובלים מפגמים מהותיים: היעדר תמרור כדין, צילום לקוי, זמני פריקה וטעינה חוקיים או אי-ציון נסיבות מקלות. ברגע שמשלמים — זו הודאה באשמה.",
      ctaText: `מערכת 'מגן נהג' באתר 'על האספלט' מנתחת את הדוח, בודקת פגמים פרוצדורליים ומייצרת מכתב ערעור רשמי — עכשיו ב-${priceLabel("driver_shield")}:`,
      firstCommentHook: `חטפתם דוח בעבודה בשטח? נוסח ערעור מנומק ובדיקת פגמים משפטיים ב-${priceLabel("driver_shield")}:`,
      imageStyle: "contract",
    },
    {
      slug: "2026-08-07-blog-post_07",
      title: "לא כריש, לא לוחץ: מקצועיות אמיתית לאורך כל תהליך המכירה",
      articleUrl: "https://al-haasfalt.com/blog/2026-08-07-blog-post_07/",
      serviceUrl: "https://al-haasfalt.com/goready/",
      serviceName: `מגיעים מוכנים — בדיקה וריכוז ראיות לפני דיון ב-${priceLabel("goready")}`,
      hook: "מי שחושב שמכירות שטח זה \"לשבת ללקוח על הווריד עד שיחתום\" — לא שרד שנה אחת על האספלט.",
      insight: "הלקוחות שלכם בעלי ניסיון. הם מריחים לחץ מקילומטרים. סוכן מקצועי שואל שאלות עומק, מאתר את צוואר הבקבוק במחסן או במדף, ונותן פתרון מסחרי מבוסס עובדות. כשעובדים מסודר — אין סכסוכים.",
      ctaText: `נכנסתם לסכסוך עמלות או מחלוקת מול לקוח/מעסיק? השירות מגיעים מוכנים מרכז ובודק את הראיות שלכם לפני דיון ב-${priceLabel("goready")}:`,
      firstCommentHook: `מחלוקת על עמלות או דיון משפטי בקרוב? בדיקת ראיות מסודרת ב-${priceLabel("goready")}:`,
      imageStyle: "desk",
    },
  ],
  noon: [
    {
      slug: "where-are-you-field-sales-management-trust",
      title: "\"איפה אתה?\" — שאלת האמון בניהול סוכני מכירות שטח",
      articleUrl: "https://al-haasfalt.com/blog/where-are-you-field-sales-management-trust/",
      serviceUrl: "https://al-haasfalt.com/database/",
      serviceName: `מאגר לקוחות ועסקים B2B לפי אזור וענף ב-${PRICES.database_access} ₪ כולל מע״מ לקטגוריה`,
      hook: "מנהלים ובעלי עסקים: השעה 13:00. אם אתם מרגישים צורך לפתוח אפליקציית מעקב כדי לראות איפה הסוכן — הבעיה איננה בסוכן.",
      insight: "סוכן שטח עצמאי הוא שותף להכנסות, לא פקיד שעון נוכחות. כשמודדים סוכן על תפוקות, רווחיות, גבייה ופתיחת נקודות חדשות — הוא לוקח אחריות מלאה על הטריטוריה. פיקוח מיקרו מייצר דיווחים מדויקים על ימי עבודה ריקים.",
      ctaText: `רוצים לתת לסוכן שטח שלכם לקוחות אמיתיים לפתוח? מאגר העסקים B2B של 'על האספלט' (טמבוריות, מחסנים, תעשייה) פתוח להורדה ב-${PRICES.database_access} ₪ כולל מע״מ לקטגוריה:`,
      firstCommentHook: `לבעלי עסקים ומנהלי מכירות — מאגר הלקוחות B2B לפי אזור וענף נעול כרגע ב-${PRICES.database_access} ₪ כולל מע״מ לקטגוריה:`,
      imageStyle: "card",
    },
    {
      slug: "the-3000-shekel-trap",
      title: "מלכודת ה-3,000 ש\"ח: למה חברות שורפות סוכני שטח טובים?",
      articleUrl: "https://al-haasfalt.com/blog/the-3000-shekel-trap/",
      serviceUrl: "https://al-haasfalt.com/services/contract-construction/",
      serviceName: "הקמת חוזה עבודה מותאם לשטח",
      hook: "חברות רבות מציעות לסוכן שטח 'שכר בסיס נמוך ועמלות בשמיים', ומתפלאות למה אחרי 4 חודשים הסוכן עוזב והטריטוריה נשרפת.",
      insight: "הוצאות הדלק, השחיקה ברכב והלחץ היומיומי של פתיחת קו דורשים יציבות. מודל תגמול נכון בונה יעדים מדורגים עם שכר יסוד הוגן ומדרגות רווחיות שקופות. כשחוזה העבודה עמום — הארגון משלם פי עשרה בגיוסים חוזרים.",
      ctaText: "בונים צוות או מעדכנים חוזה לסוכן? מערכת הקמת החוזים וההסכמים המסחריים של 'על האספלט' פתוחה כעת:",
      firstCommentHook: "הסכם עבודה מדויק לסוכן שטח בלי אי-הבנות בחודש השלישי:",
      imageStyle: "contract",
    },
    {
      slug: "2026-07-30-crm",
      title: "הידע הארגוני שאף מערכת CRM לא יכולה לשמור",
      articleUrl: "https://al-haasfalt.com/blog/2026-07-30-crm/",
      serviceUrl: "https://al-haasfalt.com/contact/",
      serviceName: "פנייה לשירותי ייעוץ וליווי שטח דרך טופס האתר",
      hook: "ב-CRM רשום שהלקוח מזמין אחת לחודש. מה שלא רשום — זה שאת ההזמנות הגדולות הוא סוגר רק ביום שלישי בבוקר, אחרי כוס תה עם הסוכן.",
      insight: "שטח זה אנשים, אמון ודינמיקה אישית. חברות שמשקיעות מיליונים בתוכנות ושוכחות להכשיר את הסוכנים על הניואנסים של הקשר האנושי — מאבדות לקוחות למתחרים רעבים יותר.",
      ctaText: "צריכים ליווי מסחרי, דיוק הסכמים או ייעוץ אישי למערך המכירות? פנו אלינו דרך טופס יצירת קשר באתר:",
      firstCommentHook: "רוצים לדייק את מערך המכירות או החוזים שלכם? פנייה דרך האתר:",
      imageStyle: "tool",
    },
  ],
  evening: [
    {
      slug: "2026-07-01-blog-post_52",
      title: "לפני שאתם שולחים קורות חיים — מה באמת מגייסים בשטח מחפשים?",
      articleUrl: "https://al-haasfalt.com/blog/2026-07-01-blog-post_52/",
      serviceUrl: "https://al-haasfalt.com/services/cv-polish/",
      serviceName: `שדרוג קורות חיים מקצועי לשטח ומערכות ATS ב-${priceLabel("cv_polish")}`,
      hook: "סיימתם את יום העבודה וחושבים על המשרה הבאה? אל תשלחו קורות חיים שמנוסחים כמו עובד משרד.",
      insight: "מנהל מכירות לא מתעניין ב'מוטיבציה גבוהה ויחסי אנוש מעולים'. הוא מחפש 3 דברים בלבד: גודל הטריטוריה שהחזקת, אחוז העמידה ביעדים, וכמה נקודות מכירה חדשות פתחת בשנה האחרונה. אם המספרים לא צועקים מהעמוד — הקובץ נזרק.",
      ctaText: `שדרגו את קורות החיים שלכם לשפת השטח המדויקת עם התאמה למערכות סינון (ATS) — עכשיו באתר 'על האספלט' ב-${priceLabel("cv_polish")}:`,
      firstCommentHook: `רוצים שקורות החיים שלכם יביאו ראיונות אמיתיים? שדרוג מקצועי לשטח ב-${priceLabel("cv_polish")}:`,
      imageStyle: "card",
    },
    {
      slug: "before-you-sign-commissions",
      title: "עמלות, גבייה וסעיפי קיזוז: 3 סעיפים שאסור לחתום עליהם בחוזה סוכן שטח",
      articleUrl: "https://al-haasfalt.com/services/before-you-sign/",
      serviceUrl: "https://al-haasfalt.com/services/before-you-sign/",
      serviceName: `בדיקת חוזה עבודה לפני חתימה ב-${priceLabel("before_you_sign")}`,
      hook: "לפני שאתם חותמים על חוזה עבודה חדש: האם שמתם לב לסעיף שמאפשר למעסיק לקזז לכם עמלה אם הלקוח שילם באיחור?",
      insight: "לפי חוק הגנת השכר והפסיקה המחייבת בישראל, גלגול סיכון האשראי של הלקוח על גבו של הסוכן מהווה לעיתים קרובות עבירה על החוק. סעיפי עמלות חייבים להיות מוגדרים ושקופים — כולל זכאות לעמלה גם בתקופת הודעה מוקדמת.",
      ctaText: `עומדים לחתום על חוזה עבודה או הסכם הפצה? העלו את החוזה לבדיקה מקצועית לפני חתימה באתר 'על האספלט' — עכשיו ב-${priceLabel("before_you_sign")}:`,
      firstCommentHook: `אל תחתמו בלי לבדוק — בדיקת חוזה עבודה והסכם הפצה ב-${priceLabel("before_you_sign")} באתר:`,
      imageStyle: "contract",
    },
    {
      slug: "2026-08-05-blog-post_05",
      title: "למה שאלות ראיון קלאסיות לא עובדות על אנשי מכירות שטח",
      articleUrl: "https://al-haasfalt.com/blog/2026-08-05-blog-post_05/",
      serviceUrl: "https://al-haasfalt.com/services/interview-prep/",
      serviceName: `סימולציית הכנה לראיון עבודה לסוכן שטח ב-${priceLabel("interview_prep")}`,
      hook: "\"מה התכונה השלילית שלך?\" — מי ששואל את זה סוכן מכירות בראיון, יקבל תשובה משויפת של שחקן.",
      insight: "ראיון של איש שטח צריך להיות מקצועי ומבוסס סימולציה: איך אתה פותח דלת אצל קניין קשה? איך אתה מגיב כשמתחרה חותך מחיר ב-15%? איך אתה מחלק שבוע עבודה בין 60 לקוחות? שם נמדד המקצוען.",
      ctaText: `יש לכם ראיון עבודה בקרוב? התכוננו עם סימולטור הראיונות המקצועי ומאגר השאלות והנורות האדומות של 'על האספלט' — ${priceLabel("interview_prep")}:`,
      firstCommentHook: `מתכוננים לראיון עבודה במכירות שטח? סימולציה ושאלות מפתח ב-${priceLabel("interview_prep")}:`,
      imageStyle: "desk",
    },
  ],
};

export interface GeneratedPost {
  slot: MarketingSlot;
  slotDefinition: SlotDefinition;
  template: PostTemplate;
  postText: string;
  firstComment: string;
  imageStyle: ImageStyle;
  articleUrl: string;
  serviceUrl: string;
  badgeText: string;
  svgImage: string;
  /** Pool posts: the item's own image (absolute https), rendered with the launch label. */
  imageSrc?: string;
  /** Pool article posts: topic illustration for the brand card. */
  art?: string;
  kind?: PoolKind;
  assignedGroup?: MarketingGroup;
  generatedAt: string;
}

/** A post built from one pool item (random field / ceramics / service) with its own image and link. */
export function generatePoolPost(slot: MarketingSlot, item: PoolItem, assignedGroup?: MarketingGroup): GeneratedPost {
  const template: PostTemplate = {
    slug: item.url,
    title: item.title,
    articleUrl: item.url,
    serviceUrl: item.url,
    serviceName: item.title,
    hook: "",
    insight: item.text,
    ctaText: "",
    firstCommentHook: "",
    imageStyle: "card",
  };
  return {
    slot,
    slotDefinition: MARKETING_SLOTS[slot],
    template,
    postText: buildPoolPostText(item),
    firstComment: `${item.title}
${item.url}`,
    imageStyle: "card",
    articleUrl: item.url,
    serviceUrl: item.url,
    badgeText: "",
    svgImage: "",
    imageSrc: item.image,
    art: item.art,
    kind: item.kind,
    assignedGroup,
    generatedAt: new Date().toISOString(),
  };
}

/** URLs posted in the repeat window and the kind of the latest pool post, from the D1 log. */
async function recentPoolHistory(db: any, now: Date): Promise<{ urls: Set<string>; lastKind: PoolKind | null }> {
  const urls = new Set<string>();
  let lastKind: PoolKind | null = null;
  if (!db) return { urls, lastKind };
  try {
    const since = new Date(now.getTime() - REPEAT_WINDOW_DAYS * 86400_000).toISOString().slice(0, 10);
    const { results } = await db
      .prepare("SELECT article_url, image_style FROM facebook_marketing_posts WHERE post_date >= ? ORDER BY created_at DESC")
      .bind(since)
      .all();
    for (const r of results || []) {
      urls.add(r.article_url);
      const k = String(r.image_style || "").replace(/^pool:/, "") as PoolKind;
      if (lastKind === null && String(r.image_style || "").startsWith("pool:") && POOL_KINDS.includes(k)) lastKind = k;
    }
  } catch {
    // table not created yet: nothing posted
  }
  return { urls, lastKind };
}

/**
 * Returns current Israel date & time information (Asia/Jerusalem timezone).
 */
export function getIsraelTimeInfo(date = new Date()): {
  year: number;
  month: number;
  day: number;
  hour: number;
  minute: number;
  dayOfWeek: number;
  dateStr: string;
  timeStr: string;
} {
  const formatter = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Jerusalem",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    weekday: "short",
    hourCycle: "h23",
  });
  const parts = formatter.formatToParts(date);
  const partMap: Record<string, string> = {};
  for (const p of parts) partMap[p.type] = p.value;

  const year = parseInt(partMap.year, 10);
  const month = parseInt(partMap.month, 10);
  const day = parseInt(partMap.day, 10);
  const hour = parseInt(partMap.hour, 10);
  const minute = parseInt(partMap.minute, 10);
  const dayOfWeek = date.getDay(); // 0 is Sunday, 6 is Saturday

  const dateStr = `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
  const timeStr = `${String(hour).padStart(2, "0")}:${String(minute).padStart(2, "0")}`;

  return { year, month, day, hour, minute, dayOfWeek, dateStr, timeStr };
}

/**
 * Detects which marketing slot is currently active based on Israel time:
 * - 07:15 to 09:00 -> morning
 * - 12:45 to 14:30 -> noon
 * - 18:45 to 20:30 -> evening
 * Returns null if not in an active slot window.
 */
export function detectCurrentSlot(now = new Date()): MarketingSlot | null {
  const { hour, minute } = getIsraelTimeInfo(now);
  const totalMinutes = hour * 60 + minute;

  // 07:15 - 09:00 (435 - 540)
  if (totalMinutes >= 435 && totalMinutes <= 540) return "morning";
  // 12:45 - 14:30 (765 - 870)
  if (totalMinutes >= 765 && totalMinutes <= 870) return "noon";
  // 18:45 - 20:30 (1125 - 1230)
  if (totalMinutes >= 1125 && totalMinutes <= 1230) return "evening";

  return null;
}

/**
 * Builds high-fidelity 1200x630 SVG graphic for the Facebook post image.
 * Guarantees zero AI slop, crisp Hebrew typography, and mandatory badge:
 * "אתר בהרצה | al-haasfalt.com"
 */
export function generatePostSvgCard(
  style: ImageStyle,
  title: string,
  category: string,
  badgeText: string = MANDATORY_BADGE_TEXT,
): string {
  const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  const cleanTitle = esc(title);
  const cleanBadge = esc(badgeText);
  const cleanCategory = esc(category);

  // Style-specific background themes:
  // 1. desk: warm deep graphite/leather desk with espresso cup & keys hint
  // 2. card: classic financial press navy #1a2a4a + gold #f4a236
  // 3. contract: clean white paper sheet on navy background with highlighter mark
  // 4. pov: sunrise orange/amber glow on dark asphalt highway
  // 5. tool: dark slate UI dashboard with gold accents
  let bgGradient = 'linear-gradient(135deg, #0A192F 0%, #172a45 60%, #0d1b2a 100%)';
  let accentColor = '#f4a236';
  let motifSvg = '';

  if (style === 'desk') {
    bgGradient = 'linear-gradient(135deg, #181e29 0%, #1e293b 50%, #0f172a 100%)';
    accentColor = '#f59e0b';
    motifSvg = `
      <!-- Espresso cup icon -->
      <g transform="translate(1030, 110)" stroke="#f59e0b" stroke-width="2.5" fill="none" opacity="0.85">
        <path d="M12 28h24c6 0 10-4 10-10s-4-10-10-10h-24v20z" fill="rgba(245,158,11,0.08)"/>
        <path d="M36 12h8a6 6 0 0 1 0 12h-8"/>
        <path d="M8 32h32" stroke-linecap="round"/>
        <path d="M18 4c0-2 2-2 2-4m6 4c0-2 2-2 2-4" stroke-linecap="round" opacity="0.6"/>
      </g>
      <!-- Highlighter mark hint -->
      <rect x="250" y="275" width="480" height="26" fill="#fef08a" opacity="0.22" rx="4"/>
    `;
  } else if (style === 'card') {
    bgGradient = 'linear-gradient(135deg, #101c33 0%, #1a2a4a 55%, #152238 100%)';
    accentColor = '#f4a236';
    motifSvg = `
      <!-- Editorial press grid -->
      <line x1="80" y1="180" x2="1120" y2="180" stroke="#f4a236" stroke-width="2" opacity="0.75"/>
      <line x1="80" y1="470" x2="1120" y2="470" stroke="#334155" stroke-width="1" opacity="0.5"/>
      <circle cx="1060" cy="110" r="28" fill="rgba(244,162,54,0.12)" stroke="#f4a236" stroke-width="1.5"/>
      <text x="1060" y="118" text-anchor="middle" font-family="Arial,sans-serif" font-weight="900" font-size="20" fill="#f4a236">§</text>
    `;
  } else if (style === 'contract') {
    bgGradient = 'linear-gradient(135deg, #0f172a 0%, #1e293b 60%, #111827 100%)';
    accentColor = '#38bdf8';
    motifSvg = `
      <!-- Contract paper card mockup -->
      <g transform="translate(860, 160)">
        <rect width="260" height="340" rx="12" fill="#ffffff" stroke="#cbd5e1" stroke-width="2" filter="drop-shadow(0 10px 25px rgba(0,0,0,0.4))"/>
        <line x1="25" y1="35" x2="160" y2="35" stroke="#1e293b" stroke-width="3" stroke-linecap="round"/>
        <line x1="25" y1="65" x2="235" y2="65" stroke="#94a3b8" stroke-width="2"/>
        <line x1="25" y1="90" x2="235" y2="90" stroke="#94a3b8" stroke-width="2"/>
        <!-- Yellow highlight on clause -->
        <rect x="25" y="112" width="210" height="18" fill="#fef08a" rx="2"/>
        <line x1="25" y1="120" x2="220" y2="120" stroke="#0f172a" stroke-width="2"/>
        <line x1="25" y1="145" x2="200" y2="145" stroke="#94a3b8" stroke-width="2"/>
        <!-- Blue pen note -->
        <path d="M190 220 c-10 15 -5 30 15 25 c10 -3 20 -15 15 -30" stroke="#2563eb" stroke-width="2" fill="none"/>
        <text x="210" y="275" font-family="Arial,sans-serif" font-size="13" font-weight="bold" fill="#2563eb" text-anchor="end">✓ בדיקת חוזה</text>
      </g>
    `;
  } else if (style === 'pov') {
    bgGradient = 'linear-gradient(135deg, #1c1917 0%, #292524 40%, #451a03 100%)';
    accentColor = '#fb923c';
    motifSvg = `
      <!-- Sunrise highway glow -->
      <ellipse cx="600" cy="300" rx="450" ry="160" fill="rgba(251,146,60,0.18)" filter="blur(40px)"/>
      <!-- Steering wheel & road perspective hint -->
      <path d="M520 630 L590 440 L610 440 L680 630" stroke="#fb923c" stroke-width="2" stroke-dasharray="16 12" fill="none" opacity="0.6"/>
    `;
  } else {
    // tool style
    bgGradient = 'linear-gradient(135deg, #091322 0%, #0f172a 60%, #1e1b4b 100%)';
    accentColor = '#10b981';
    motifSvg = `
      <!-- UI Tool badges -->
      <g transform="translate(880, 200)">
        <rect width="240" height="200" rx="16" fill="#1e293b" stroke="#334155" stroke-width="2"/>
        <rect x="20" y="25" width="200" height="40" rx="8" fill="#0f172a"/>
        <text x="180" y="50" font-family="Arial,sans-serif" font-size="14" font-weight="bold" fill="#38bdf8" text-anchor="start">5.00 ₪</text>
        <circle cx="45" cy="45" r="8" fill="#10b981"/>
        <rect x="20" y="85" width="140" height="12" rx="3" fill="#64748b"/>
        <rect x="20" y="110" width="180" height="12" rx="3" fill="#64748b"/>
        <rect x="20" y="145" width="200" height="32" rx="8" fill="#f4a236"/>
        <text x="120" y="166" font-family="Arial,sans-serif" font-size="13" font-weight="900" fill="#0f172a" text-anchor="middle">הפעלת כלי שטח ←</text>
      </g>
    `;
  }

  return `
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 630" width="1200" height="630" dir="rtl">
  <defs>
    <style>
      .title { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Arial, sans-serif; font-weight: 900; font-size: 46px; fill: #ffffff; line-height: 1.25; }
      .category { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Arial, sans-serif; font-weight: 800; font-size: 19px; fill: ${accentColor}; letter-spacing: 0.05em; text-transform: uppercase; }
      .badge-text { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Arial, sans-serif; font-weight: 900; font-size: 20px; fill: #0f172a; }
      .subtext { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Arial, sans-serif; font-weight: 600; font-size: 22px; fill: #cbd5e1; }
      .brand { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Arial, sans-serif; font-weight: 900; font-size: 26px; fill: #ffffff; }
    </style>
  </defs>

  <!-- Background -->
  <rect width="1200" height="630" fill="url(#bg)"/>
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#0a192f"/>
      <stop offset="60%" stop-color="#14243e"/>
      <stop offset="100%" stop-color="#070f1e"/>
    </linearGradient>
  </defs>

  ${motifSvg}

  <!-- Header: Brand mark -->
  <g transform="translate(80, 60)">
    <circle cx="20" cy="20" r="18" fill="#f4a236"/>
    <path d="M12 28 L20 12 L28 28 Z" fill="#0A192F"/>
    <text x="50" y="28" class="brand" text-anchor="start">על האספלט</text>
    <text x="180" y="28" font-family="Arial,sans-serif" font-size="16" font-weight="600" fill="#94a3b8">| הבית של סוכני השטח והעסקים בישראל</text>
  </g>

  <!-- Content Box -->
  <g transform="translate(80, 190)">
    <text x="0" y="0" class="category">${cleanCategory}</text>
    <foreignObject x="0" y="20" width="${style === 'contract' || style === 'tool' ? '760' : '960'}" height="240">
      <div xmlns="http://www.w3.org/1999/xhtml" style="direction: rtl; text-align: right; color: #ffffff; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Arial, sans-serif; font-weight: 900; font-size: 42px; line-height: 1.25;">
        ${cleanTitle}
      </div>
    </foreignObject>
  </g>

  <!-- Mandatory Badge Banner (Prominently anchored) -->
  <g transform="translate(80, 520)">
    <!-- Pill background with gold accent border -->
    <rect width="1040" height="58" rx="29" fill="#f4a236" filter="drop-shadow(0 6px 16px rgba(244,162,54,0.3))"/>
    <rect x="2" y="2" width="1036" height="54" rx="27" fill="#fbbf24"/>
    <!-- Icon indicator -->
    <circle cx="34" cy="29" r="8" fill="#15803d"/>
    <circle cx="34" cy="29" r="4" fill="#ffffff"/>
    <text x="540" y="36" class="badge-text" text-anchor="middle">
      ${cleanBadge}
    </text>
  </g>
</svg>
`.trim();
}

/**
 * Builds the complete post text and first-comment draft.
 */
export function buildPostText(template: PostTemplate, slot: MarketingSlot): { postText: string; firstComment: string } {
  const slotDef = MARKETING_SLOTS[slot];

  const postText = `
${template.hook}

${template.insight}

📌 ${template.ctaText}
👉 לקריאה המלאה ולכניסה לשירות: ${template.articleUrl}

⚡ תזכורת: אתר 'על האספלט' נמצא כעת בתקופת הרצה רשמית.

#מכירות_שטח #סוכני_שטח #על_האספלט #עסקים_בישראל #B2B #ניהול_מכירות
`.trim();

  const firstComment = `
${template.firstCommentHook}
קישור ישיר למאמר: ${template.articleUrl}
קישור ישיר לשירות: ${template.serviceUrl}

🔑 האתר פתוח לכולם עכשיו: https://al-haasfalt.com
לפניות ויצירת קשר: https://al-haasfalt.com/contact/
`.trim();

  return { postText, firstComment };
}

/**
 * Generates the complete post payload for a given slot.
 */
export function generateFacebookPost(
  slot: MarketingSlot,
  now = new Date(),
  overrideTemplateIndex?: number,
  assignedGroup?: MarketingGroup,
): GeneratedPost {
  const templates = SLOT_TEMPLATES[slot];
  const { day } = getIsraelTimeInfo(now);
  const index = typeof overrideTemplateIndex === "number" ? overrideTemplateIndex % templates.length : day % templates.length;
  const template = templates[index];

  const { postText, firstComment } = buildPostText(template, slot);
  const svgImage = generatePostSvgCard(template.imageStyle, template.title, MARKETING_SLOTS[slot].labelHe, MANDATORY_BADGE_TEXT);

  return {
    slot,
    slotDefinition: MARKETING_SLOTS[slot],
    template,
    postText,
    firstComment,
    imageStyle: template.imageStyle,
    articleUrl: template.articleUrl,
    serviceUrl: template.serviceUrl,
    badgeText: MANDATORY_BADGE_TEXT,
    svgImage,
    assignedGroup,
    generatedAt: new Date().toISOString(),
  };
}

export interface PublishResult {
  ok: boolean;
  slot: MarketingSlot;
  postId?: string;
  simulated: boolean;
  emailSent: boolean;
  emailError?: string;
  fbError?: string;
  post: GeneratedPost;
}

/**
 * Posts to Facebook Page Graph API (as a clickable Link Card)
 * and sends full notification email with First Comment draft to Oded Peretz.
 */
/**
 * Whether a run may post to Facebook for real. Three things must be set on purpose:
 * the token, the target page id, and FB_LIVE_POSTING=on. Anything missing = dry run.
 */
export function facebookLiveStatus(env: any): { ok: boolean; reason: string } {
  const token = env?.FB_PAGE_TOKEN || env?.FB_PAGE_ACCESS_TOKEN || env?.FACEBOOK_PAGE_ACCESS_TOKEN || env?.FB_ACCESS_TOKEN;
  const pageId = env?.FB_PAGE_ID || env?.FACEBOOK_PAGE_ID;
  if (!token) return { ok: false, reason: "no page token" };
  if (!pageId) return { ok: false, reason: "FB_PAGE_ID not set" };
  if (String(env?.FB_LIVE_POSTING || "").toLowerCase() !== "on") return { ok: false, reason: "FB_LIVE_POSTING is not on" };
  return { ok: true, reason: "live" };
}

export async function publishFacebookPost(
  env: any,
  post: GeneratedPost,
  options: { dryRun?: boolean; force?: boolean; renderImage?: (post: GeneratedPost) => Promise<string | null> } = {},
): Promise<PublishResult> {
  const pageId: string | undefined = env?.FB_PAGE_ID || env?.FACEBOOK_PAGE_ID;
  const pageAccessToken = env?.FB_PAGE_TOKEN || env?.FB_PAGE_ACCESS_TOKEN || env?.FACEBOOK_PAGE_ACCESS_TOKEN || env?.FB_ACCESS_TOKEN;
  const live = facebookLiveStatus(env);

  let fbPostId: string | undefined;
  let simulated = true;
  let fbError: string | undefined;
  // Rendered once (image + launch label) for both Make and the preview email.
  const imageUrlForEmail = options.renderImage ? await options.renderImage(post).catch(() => null) : null;
  // Every real post carries an image: the rendered card, else the item's own JPG/PNG (never SVG).
  const postImage = imageUrlForEmail || (post.imageSrc && !/\.svg(\?|$)/i.test(post.imageSrc) ? post.imageSrc : null);
  if (!postImage && !options.dryRun) fbError = "no image for the post - not published";

  // 1a. Make.com scenario (preferred when MAKE_WEBHOOK_URL is set): the Worker POSTs JSON, Make posts to the page.
  const viaMake = !!makeWebhookUrl(env);
  if (viaMake && makeLiveStatus(env).ok && !options.dryRun && postImage) {
    try {
      const res = await sendToMake(env, buildMakePayload(post, postImage, false));
      if (res.ok) {
        simulated = false;
        fbPostId = "make:accepted";
        console.log(`[FacebookAgent] Sent to Make (${post.slot})`);
      } else {
        fbError = res.error || "Make webhook failed";
      }
    } catch (err: any) {
      fbError = err?.message || "Make payload rejected";
    }
  } else if (viaMake) {
    console.log(`[FacebookAgent] Dry run (Make): ${options.dryRun ? "dryRun requested" : makeLiveStatus(env).reason}`);
  }

  // 1b. Facebook Graph API (only without Make, and only with token + page id + switch)
  if (!viaMake && live.ok && !options.dryRun && postImage) {
    try {
      // A photo post (image + text with the link inside), so the image is always shown.
      const fbUrl = `https://graph.facebook.com/v19.0/${pageId}/photos`;
      const res = await fetch(fbUrl, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          url: postImage,
          caption: post.postText,
          access_token: pageAccessToken,
        }),
      });

      const data: any = await res.json().catch(() => null);
      if (res.ok && (data?.post_id || data?.id)) {
        fbPostId = data.post_id || data.id;
        simulated = false;
        console.log(`[FacebookAgent] Successfully published post ${fbPostId} to page ${pageId}`);
      } else {
        fbError = data?.error?.message || `Facebook API error HTTP ${res.status}`;
        console.warn(`[FacebookAgent] Facebook publish returned error:`, fbError);
      }
    } catch (err: any) {
      fbError = err.message || "Network exception publishing to Facebook";
      console.error(`[FacebookAgent] Network exception:`, err);
    }
  } else if (!viaMake) {
    console.log(`[FacebookAgent] Dry run: ${options.dryRun ? "dryRun requested" : live.reason}`);
  }

  // Resolve assigned group from D1 or catalog if not already provided
  const assignedGroup = FB_GROUPS_ENABLED ? post.assignedGroup || (await getNextMarketingGroup(env?.DB, post.slot)) : undefined;
  post.assignedGroup = assignedGroup;

  // 2. Send Email to Oded Peretz (odedperetz770@gmail.com)
  let emailSent = false;
  let emailError: string | undefined;

  const resendApiKey = env?.RESEND_API_KEY;
  const adminEmail = ODED_OPS_EMAIL; // odedperetz770@gmail.com

  const emailSubject = `[על האספלט] סוכן שיווק פייסבוק: פוסט ${simulated ? "מוכן לפרסום" : "פורסם לדף"} (${post.slotDefinition.labelHe})`;

  const emailHtml = `
<div dir="rtl" style="font-family: Arial, sans-serif; background-color: #f1f5f9; padding: 25px; color: #0f172a; max-width: 700px; margin: 0 auto; border-radius: 16px;">
  <div style="background-color: #0A192F; color: #ffffff; padding: 24px; border-radius: 12px 12px 0 0; text-align: center;">
    <h2 style="margin: 0; color: #f4a236; font-size: 22px;">🤖 סוכן השיווק האוטומטי לפייסבוק</h2>
    <p style="margin: 6px 0 0; font-size: 14px; color: #cbd5e1;">על האספלט | דף יעד: ${pageId || "לא הוגדר"} | ${simulated ? "הדמיה, לא פורסם" : "פורסם"}</p>
    <div style="display: inline-block; margin-top: 10px; background: rgba(244,162,54,0.2); border: 1px solid #f4a236; border-radius: 20px; padding: 4px 14px; font-size: 13px; font-weight: bold; color: #fbbf24;">
      ${simulated ? "⚡ טיוטה מוכנה להעתקה ידנית" : "✅ פורסם בהצלחה לדף הפייסבוק!"}
    </div>
  </div>

  <div style="background-color: #ffffff; padding: 24px; border: 1px solid #e2e8f0; border-top: none; border-radius: 0 0 12px 12px;">
    <div style="margin-bottom: 20px; padding: 12px; background: #fffbeb; border-right: 4px solid #f59e0b; border-radius: 6px;">
      <p style="margin: 0; font-size: 14px; font-weight: bold; color: #92400e;">
        📌 ${post.slotDefinition.labelHe}
      </p>
      <p style="margin: 4px 0 0; font-size: 12px; color: #78350f;">
        קהל יעד: ${post.slotDefinition.targetAudience}
      </p>
    </div>

    ${assignedGroup ? `
    <!-- Prominent 1-Click Action Button for Facebook Group -->
    <div style="margin: 20px 0; padding: 18px; background-color: #f0fdf4; border: 2px solid #22c55e; border-radius: 12px; text-align: center;">
      <p style="margin: 0 0 6px; font-size: 14px; font-weight: bold; color: #15803d;">
        🎯 קבוצה פתוחה ששובצה מלוח הזמנים (צינון 7 ימים):
      </p>
      <p style="margin: 0 0 14px; font-size: 18px; font-weight: 900; color: #0f172a;">
        ${assignedGroup.name}
      </p>
      <a href="${assignedGroup.url}" target="_blank" style="display: inline-block; background-color: #1877F2; color: #ffffff; text-decoration: none; padding: 13px 26px; border-radius: 8px; font-size: 16px; font-weight: 900; box-shadow: 0 4px 12px rgba(24, 119, 242, 0.35);">
        📲 פתח את הקבוצה בלחיצה אחת לשיתוף מהנייד
      </a>
      <p style="margin: 10px 0 0; font-size: 12px; color: #64748b;">
        בלחיצה מהנייד נפתח דף הקבוצה בפייסבוק — העתק את הטקסט או את נוסח התגובה שלהלן והדבק ישירות!
      </p>
    </div>
    ` : ""}

    <h3 style="font-size: 16px; margin: 20px 0 8px; color: #1e293b;">📝 תוכן הפוסט (מוכן לשיתוף):</h3>
    <div style="background-color: #f8fafc; border: 1px solid #cbd5e1; border-radius: 8px; padding: 16px; font-size: 14px; line-height: 1.7; white-space: pre-wrap; color: #1e293b; user-select: all;">${post.postText}</div>

    <div style="margin-top: 25px; padding: 18px; background-color: #eff6ff; border: 2px dashed #3b82f6; border-radius: 10px;">
      <h3 style="font-size: 15px; margin: 0 0 8px; color: #1e40af;">💬 נוסח תגובה ראשונה (להעתקה לתגובה הראשונה על הפוסט):</h3>
      <p style="font-size: 12px; color: #3b82f6; margin: 0 0 8px;">להדבקה בתגובה הראשונה על הפוסט בדף:</p>
      <div style="background-color: #ffffff; border: 1px solid #bfdbfe; border-radius: 6px; padding: 12px; font-size: 13px; line-height: 1.6; white-space: pre-wrap; color: #1e3a8a; font-weight: 500; user-select: all;">${post.firstComment}</div>
    </div>

    <div style="margin-top: 25px;">
      <h3 style="font-size: 15px; margin: 0 0 8px; color: #1e293b;">🖼️ התמונה שתעלה עם הפוסט:</h3>
      <div style="border: 1px solid #e2e8f0; border-radius: 8px; overflow: hidden; background: #0A192F; padding: 10px; text-align: center;">
        ${imageUrlForEmail || post.imageSrc ? `<img src="${imageUrlForEmail || post.imageSrc}" alt="" style="max-width: 100%; height: auto; display: block; margin: 0 auto;">` : post.svgImage}
      </div>
    </div>

    <div style="margin-top: 25px; padding-top: 15px; border-top: 1px solid #e2e8f0; font-size: 12px; color: #64748b; text-align: center;">
      <p style="margin: 0;">קישור ישיר למאמר: <a href="${post.articleUrl}" style="color: #2563eb; font-weight: bold;">${post.articleUrl}</a></p>
      <p style="margin: 6px 0 0;">על האספלט · מערכת שיווק חכמה</p>
    </div>
  </div>
</div>
`.trim();

  if (resendApiKey) {
    try {
      const emailRes = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${resendApiKey}`,
          "Content-Type": "application/json; charset=utf-8",
        },
        body: JSON.stringify({
          from: env?.RESEND_FROM_EMAIL || BRANDED_FROM_DEFAULT,
          to: [adminEmail],
          subject: emailSubject,
          html: emailHtml,
        }),
      });

      if (emailRes.ok) {
        emailSent = true;
        console.log(`[FacebookAgent] Notification email sent to ${adminEmail}`);
      } else {
        emailError = await emailRes.text().catch(() => "Unknown Resend error");
        console.warn(`[FacebookAgent] Resend returned error:`, emailError);
      }
    } catch (e: any) {
      emailError = e.message || "Network exception sending email";
      console.error(`[FacebookAgent] Email send failed:`, e);
    }
  } else {
    console.log(`[FacebookAgent] RESEND_API_KEY not set - skipping email send`);
  }

  // 3. Save to D1 database table if available
  if (env?.DB) {
    try {
      await env.DB.exec(`
        CREATE TABLE IF NOT EXISTS facebook_marketing_posts (
          id TEXT PRIMARY KEY,
          slot TEXT NOT NULL,
          post_date TEXT NOT NULL,
          title TEXT NOT NULL,
          post_text TEXT NOT NULL,
          first_comment TEXT NOT NULL,
          article_url TEXT NOT NULL,
          service_url TEXT,
          image_style TEXT NOT NULL,
          fb_post_id TEXT,
          status TEXT NOT NULL,
          error_message TEXT,
          created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        );
      `).catch(() => null);

      const postId = crypto.randomUUID();
      const { dateStr } = getIsraelTimeInfo();
      await env.DB.prepare(`
        INSERT INTO facebook_marketing_posts (id, slot, post_date, title, post_text, first_comment, article_url, service_url, image_style, fb_post_id, status, error_message)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `).bind(
        postId,
        post.slot,
        dateStr,
        post.template.title,
        post.postText,
        post.firstComment,
        post.articleUrl,
        post.serviceUrl,
        post.kind ? `pool:${post.kind}` : post.imageStyle,
        fbPostId || null,
        simulated ? "simulated" : "published",
        fbError || null,
      ).run().catch((e: any) => console.warn("[FacebookAgent] DB log failed:", e));

      // Mark the assigned Facebook group as scheduled to enforce 7-day cooldown
      if (assignedGroup?.id) {
        await markGroupScheduled(env.DB, assignedGroup.id);
      }
    } catch (dbErr) {
      console.warn("[FacebookAgent] DB record exception:", dbErr);
    }
  }

  return {
    ok: !fbError,
    slot: post.slot,
    postId: fbPostId,
    simulated,
    emailSent,
    emailError,
    fbError,
    post,
  };
}

/**
 * Main scheduled execution hook called by the Cloudflare Worker cron trigger.
 * Checks Shabbat, detects active slot, verifies dedup in D1, generates and publishes post.
 */
export async function runScheduledFacebookAgent(
  env: any,
  now = new Date(),
  renderImage?: (post: GeneratedPost) => Promise<string | null>,
  loadPool?: () => Promise<PoolItem[]>,
): Promise<PublishResult | { skipped: string }> {
  // 0. The daily post can come from the Make campaign instead (src/lib/marketing/campaign-brief.ts).
  if (String(env?.FB_CAMPAIGN_MODE ?? "").toLowerCase() === "make") {
    return { skipped: "Daily post is handled by the Make campaign (FB_CAMPAIGN_MODE=make)" };
  }

  // 1. Shabbat check: Oded's rule: never post on Shabbat in Israel.
  if (isShabbatInIsrael(now)) {
    return { skipped: "Shabbat in Israel - no marketing operations" };
  }

  // 2. One post a day, in the daily window only.
  const activeSlot = detectCurrentSlot(now);
  if (activeSlot !== FB_DAILY_SLOT) {
    return { skipped: `Not the daily posting window (${FB_DAILY_SLOT})` };
  }

  const { dateStr } = getIsraelTimeInfo(now);

  // 3. Claim the day before the slow part, so the next minute's cron run cannot post again.
  try {
    if (!(await claimFacebookDay(env?.DB, dateStr, now.toISOString()))) return { skipped: `Already posted (or posting) on ${dateStr}` };
  } catch (e) {
    console.warn("[FacebookAgent] day claim failed", e);
    return { skipped: "Could not claim the day - not posting" };
  }

  // 5. Random pool item (field / ceramics / service); the fixed templates are only a fallback.
  const assignedGroup = FB_GROUPS_ENABLED ? await getNextMarketingGroup(env?.DB, activeSlot) : undefined;
  const pool = loadPool ? await loadPool().catch(() => []) : [];
  const { urls, lastKind } = await recentPoolHistory(env?.DB, now);
  // No pool means nothing to post: the old fixed templates include topics that are paused now.
  const item = pickPoolItem(pool.filter((i) => !isPausedTopic(i)), urls, lastKind);
  if (!item) {
    await releaseFacebookDay(env?.DB, dateStr);
    return { skipped: "Content pool is empty or could not be loaded" };
  }
  const post = generatePoolPost(activeSlot, item, assignedGroup);
  const result = await publishFacebookPost(env, post, { renderImage });
  // Not published (switch off, no image, Make/Facebook error): free the day for a retry in the window.
  if (result.simulated || !result.ok) await releaseFacebookDay(env?.DB, dateStr);
  return result;
}
