/**
 * Free deadline calculator: "until when can I file?". Only deadlines whose text was
 * checked at the source (Hebrew Wikisource, 3.10.2026); each one names its section.
 * No AI and no opinion — date arithmetic only.
 *
 * Conservative on purpose: the day you received the document counts as day 1, so
 * "30 days" ends on start + 29 — never later than any reading of the law. If that
 * day is a Saturday we say "file by Friday" (earlier is always safe); holidays are
 * not computed, so the page says to check them.
 */

export interface DeadlineRule {
  id: string;
  /** What you are filing / doing. */
  label: string;
  /** What the start date is ("from the day you…"). */
  from: string;
  days: number;
  /** Section, in words. */
  source: string;
  sourceHref: string;
  note?: string;
  /** Service that helps with it, if any. */
  service?: { label: string; href: string };
}

const WS = "https://he.wikisource.org/wiki/";
const CPA = `${WS}חוק_סדר_הדין_הפלילי#סעיף_229`;
const DRIVER = { label: "מגן נהג — הכנת המכתב", href: "/services/driver-shield/" };

export const DEADLINE_RULES: DeadlineRule[] = [
  {
    id: "ticket-cancel",
    label: "בקשה לביטול דוח תנועה (משטרה)",
    from: "מיום שקיבלתם את הדוח",
    days: 30,
    source: "חוק סדר הדין הפלילי, סעיף 229(א)(1)",
    sourceHref: CPA,
    note: "בדוח של עירייה או מועצה — המועדים כתובים על הדוח עצמו, והם הקובעים.",
    service: DRIVER,
  },
  {
    id: "ticket-trial",
    label: "בקשה להישפט על דוח",
    from: "מיום שקיבלתם את הדוח",
    days: 90,
    source: "חוק סדר הדין הפלילי, סעיף 229(א)(2)",
    sourceHref: CPA,
    note: "לפי סעיף 229(ח), מי ששילם את הקנס נחשב כמי שהודה והורשע.",
    service: DRIVER,
  },
  {
    id: "ticket-trial-after-reject",
    label: "בקשה להישפט אחרי שבקשת הביטול נדחתה",
    from: "מיום שקיבלתם את ההחלטה על הדחייה",
    days: 30,
    source: "חוק סדר הדין הפלילי, סעיף 229(א)",
    sourceHref: CPA,
  },
  {
    id: "ticket-pay",
    label: "תשלום הקנס (אם לא הגשתם בקשה)",
    from: "מיום שקיבלתם את הדוח",
    days: 90,
    source: "חוק סדר הדין הפלילי, סעיף 229(א)",
    sourceHref: CPA,
    note: "אחרי המועד מתווספים לקנס תוספת פיגור וריבית (סעיף 229(ב)).",
  },
  {
    id: "small-claim-defense",
    label: "כתב הגנה בתביעה קטנה",
    from: "מיום שקיבלתם את כתב התביעה והזימון לדיון (נשלחים יחד)",
    days: 30,
    source: "תקנות שיפוט בתביעות קטנות (סדרי דין), תקנה 4",
    sourceHref: `${WS}תקנות_שיפוט_בתביעות_קטנות_(סדרי_דין)`,
    note: "אם לא מגישים בזמן, בית המשפט רשאי לתת פסק דין לפי כתב התביעה בלבד.",
    service: { label: "כתב הגנה — סידור מה שכתבתם", href: "/services/statement-of-defense/" },
  },
  {
    id: "distance-cancel-product",
    label: "ביטול קנייה מרחוק (אינטרנט / טלפון) — מוצר",
    from: "מיום שקיבלתם את המוצר, או את המסמך עם פרטי העסקה — המאוחר מביניהם",
    days: 14,
    source: "חוק הגנת הצרכן, סעיף 14ג(ג)(1)",
    sourceHref: `${WS}חוק_הגנת_הצרכן#סעיף_14ג`,
    note: "לא חל על כל מוצר — למשל מזון ומוצרים פסידים, ומוצרים שיוצרו במיוחד בשבילכם (סעיף 14ג(ד)).",
  },
  {
    id: "distance-cancel-service",
    label: "ביטול קנייה מרחוק — שירות",
    from: "מיום העסקה, או מיום שקיבלתם את המסמך עם פרטי העסקה — המאוחר מביניהם",
    days: 14,
    source: "חוק הגנת הצרכן, סעיף 14ג(ג)(2)",
    sourceHref: `${WS}חוק_הגנת_הצרכן#סעיף_14ג`,
    note: "בשירות שאינו מתמשך — לבטל לפחות 2 ימים שאינם ימי מנוחה לפני מועד השירות.",
  },
  {
    id: "refund-after-cancel",
    label: "העסק מחזיר את הכסף אחרי ביטול",
    from: "מיום שהעסק קיבל את הודעת הביטול",
    days: 14,
    source: "חוק הגנת הצרכן, סעיף 14ה",
    sourceHref: `${WS}חוק_הגנת_הצרכן#סעיף_14ה`,
  },
  {
    id: "employee-notice",
    label: "המעסיק מוסר לעובד הודעה בכתב על תנאי העבודה",
    from: "מיום תחילת העבודה",
    days: 30,
    source: "חוק הודעה לעובד ולמועמד לעבודה",
    sourceHref: `${WS}חוק_הודעה_לעובד_ולמועמד_לעבודה_(תנאי_עבודה_והליכי_מיון_וקבלה_לעבודה)`,
    service: { label: "פורמט חינמי של ההודעה", href: "/templates/work-conditions-notice/" },
  },
];

export interface DeadlineResult {
  /** The strict last day (receipt day = day 1), as YYYY-MM-DD. */
  last: string;
  /** Same date, or the Friday before when it falls on a Saturday. */
  fileBy: string;
  fellOnShabbat: boolean;
  /** Days from `today` to fileBy (negative = passed). */
  daysLeft: number;
}

const DAY = 86_400_000;
/** Dates as UTC midnight, so time zones never shift the day. */
const parse = (iso: string) => Date.UTC(+iso.slice(0, 4), +iso.slice(5, 7) - 1, +iso.slice(8, 10));
const fmt = (ms: number) => new Date(ms).toISOString().slice(0, 10);

export function computeDeadline(startIso: string, days: number, todayIso: string): DeadlineResult | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(startIso) || !/^\d{4}-\d{2}-\d{2}$/.test(todayIso)) return null;
  const last = parse(startIso) + (days - 1) * DAY;
  const fellOnShabbat = new Date(last).getUTCDay() === 6;
  const fileBy = fellOnShabbat ? last - DAY : last;
  return { last: fmt(last), fileBy: fmt(fileBy), fellOnShabbat, daysLeft: Math.round((fileBy - parse(todayIso)) / DAY) };
}

const WEEKDAYS = ["ראשון", "שני", "שלישי", "רביעי", "חמישי", "שישי", "שבת"];
export function hebrewDate(iso: string): string {
  const ms = parse(iso);
  const d = new Date(ms);
  return `יום ${WEEKDAYS[d.getUTCDay()]}, ${d.getUTCDate()}.${d.getUTCMonth() + 1}.${d.getUTCFullYear()}`;
}
