/**
 * C1 + C2 + C3 (27.12.2026):
 * Single source of truth for Asfalt Legal differentiation across all legal service & document pages:
 * - C1: "מה קורה אחרי שמורידים את המסמך" box (only verified official fees/deadlines; otherwise explicit fallback)
 * - C2: Visible one-time price in the header area from src/config/prices.ts (no price changes)
 * - C3: "נבנה על ידי עודד פרץ" trust line with existing photo, without claiming legal advice.
 */
import { PRICES, priceLabel } from "../config/prices";

export type PriceKey = keyof typeof PRICES;

export interface LegalPageMeta {
  priceKey?: PriceKey;
  /** Optional free label when the tool itself is free (not used for paid pages). */
  priceOverride?: string;
  where: string;
  fee: string;
  deadline: string;
  nextStep: string;
  sourceLabel?: string;
  sourceUrl?: string;
}

const FALLBACK_CHECK = "בדקו באתר הרשות השופטת / הרשות הרלוונטית";

const SMALL_CLAIMS_SOURCE = {
  sourceLabel: "הרשות השופטת — תביעות קטנות (gov.il)",
  sourceUrl: "https://www.gov.il/he/service/filing_a_small_claim",
};

const COURTS_NET_SOURCE = {
  sourceLabel: "אתר נט המשפט — הרשות השופטת",
  sourceUrl: "https://www.court.gov.il/ngcs.web.site/homepage.aspx",
};

const AGREEMENT_DEFAULT: LegalPageMeta = {
  priceKey: "doc_agreement",
  where: "שומרים שני עותקים חתומים — אחד לכל צד (אפשר לשלוח למייל או להדפיס ולחתום ידנית).",
  fee: "אין אגרת מדינה לחתימה בין צדדים פרטיים (למעט מקרים הדורשים נוטריון או רישום — בדקו באתר הרשות הרלוונטית).",
  deadline: "מומלץ לחתום לפני תחילת הביצוע או העברת כספים.",
  nextStep: "עברו על כל הסעיפים, השלימו פרטים פתוחים אם נשארו, וחתמו עם תאריך.",
};

const LETTER_DEFAULT: LegalPageMeta = {
  priceKey: "doc_document",
  where: "שולחים לצד השני בדואר רשום עם אישור מסירה ובמקביל במייל או בוואטסאפ, כדי שיהיה תיעוד.",
  fee: "אין אגרת בית משפט בשלב מכתב הדרישה (עלות דואר רשום בלבד אם שולחים בדואר).",
  deadline: "מציינים במכתב מועד תגובה סביר (בדרך כלל 7–14 ימים) ושומרים אישור שליחה.",
  nextStep: "אם לא התקבל מענה במועד, שוקלים הגשת תביעה קטנה או פנייה לייעוץ משפטי.",
};

const MAP: Record<string, LegalPageMeta> = {
  "/services/small-claim-filing": {
    priceKey: "small_claim_filing",
    where: "מגישים אונליין באתר נט המשפט (הזדהות ממשלתית GovID) או במזכירות בית המשפט לתביעות קטנות.",
    fee: "1% מסכום התביעה (מינימום 50 ₪; בדקו עדכון אגרות באתר הרשות השופטת לפני התשלום).",
    deadline: "תקופת התיישנות כללית בתביעות אזרחיות: בדקו באתר הרשות השופטת / הרשות הרלוונטית.",
    nextStep: "מצרפים את הנספחים הממוספרים כ-PDF, משלמים את האגרה ושומרים את מספר התיק.",
    ...SMALL_CLAIMS_SOURCE,
  },
  "/services/statement-of-defense": {
    priceKey: "statement_of_defense",
    where: "מגישים בתיק הקיים בנט המשפט (GovID) או במזכירות בית המשפט שבו נפתחה התביעה.",
    fee: "הגשת כתב הגנה בתביעה קטנה פטורה מאגרה (בדקו באתר הרשות השופטת במקרה של תביעה שכנגד).",
    deadline: "30 יום מיום קבלת כתב התביעה (תביעות קטנות).",
    nextStep: "מעלים את כתב ההגנה והנספחים לפני תום המועד ושומרים אישור הגשה.",
    sourceLabel: "gov.il — הגשת כתב הגנה - תביעות קטנות",
    sourceUrl: "https://www.gov.il/he/service/statement_of_defense_in_small_claims",
  },
  "/services/driver-shield": {
    priceKey: "driver_shield",
    where: "שולחים לגוף שרשם את הדוח (אתר משטרת ישראל / פניות נהגים או אגף החניה ברשות המקומית).",
    fee: "אין אגרה להגשת בקשה לביטול דוח או להמרה באזהרה.",
    deadline: "המועדים לבקשת ביטול או להישפט כתובים על גבי הדוח. בדקו אותם שם או באתר המשטרה / הרשות.",
    nextStep: "מצרפים צילום של הדוח ותמונות מהמקום ושומרים אישור הגשה ומספר פנייה.",
    sourceLabel: "משטרת ישראל — פניות נהגים (gov.il)",
    sourceUrl: "https://www.gov.il/he/service/drivers_inquiries_forms",
  },
  "/appeal": {
    priceKey: "driver_shield",
    where: "מגישים באתר הרשות המקומית שהנפיקה את הדוח או בדואר רשום לאגף החניה.",
    fee: "אין אגרה להגשת ערעור על דוח חניה עירוני.",
    deadline: "המועדים לבקשת ביטול או להישפט כתובים על גבי הדוח. בדקו אותם שם או באתר המשטרה / הרשות.",
    nextStep: "שומרים צילום מסך של אישור הפנייה וממתינים להחלטה בכתב לפני תשלום.",
    sourceLabel: "רשות מקומית / gov.il",
    sourceUrl: "https://www.gov.il/he/service/drivers_inquiries_forms",
  },
  "/goready": {
    priceKey: "goready",
    where: "מדפיסים עותק מסודר לתיק הדיון ומביאים איתכם לאולם בית המשפט (ולא כקובץ הגשה מחייב).",
    fee: "אין אגרה נוספת להכנת תיק הדיון.",
    deadline: "מומלץ להשלים כמה ימים לפני מועד הדיון הקבוע בהזמנה לדין.",
    nextStep: "עוברים על ציר הזמן, מסמנים את הנספחים העיקריים ומתרגלים פתיחה של 2 דקות.",
    ...COURTS_NET_SOURCE,
  },
  "/services/goready": {
    priceKey: "goready",
    where: "מדפיסים עותק מסודר לתיק הדיון ומביאים איתכם לאולם בית המשפט.",
    fee: "אין אגרה נוספת להכנת תיק הדיון.",
    deadline: "מומלץ להשלים כמה ימים לפני מועד הדיון הקבוע בהזמנה לדין.",
    nextStep: "עוברים על ציר הזמן, מסמנים את הנספחים העיקריים ומתרגלים פתיחה של 2 דקות.",
    ...COURTS_NET_SOURCE,
  },
  "/services/demand-letter-response": {
    priceKey: "demand_letter_response",
    where: "שולחים לשולח מכתב ההתראה (או לעורך דינו) במייל ובדואר רשום עם אישור מסירה.",
    fee: "אין אגרת בית משפט בשלב המענה למכתב התראה.",
    deadline: "עונים בתוך המועד שצוין במכתב שקיבלתם (או בהקדם האפשרי).",
    nextStep: "שומרים את אישור המשלוח ואת כל התכתובות למקרה שההליך ימשיך.",
  },
  "/services/before-you-sign": {
    priceKey: "before_you_sign",
    where: "מסמך פנימי לעיון שלכם לפני החתימה — משתמשים ברשימת הנקודות בשיחה עם המעסיק.",
    fee: "אין אגרה.",
    deadline: "לפני שחותמים על החוזה.",
    nextStep: "עוברים על הפערים שמצאתם ומבקשים לתקן בכתב לפני החתימה.",
  },
  "/services/contract-construction": {
    priceKey: "contract_check",
    where: "שולחים לצד השני לעיון ולחתימה ושומרים עותק חתום אצל כל צד.",
    fee: "אין אגרה.",
    deadline: "לפני תחילת העבודה (חוק הודעה לעובד מחייב מסירת תנאי העבודה תוך 30 יום מתחילת העבודה).",
    nextStep: "חותמים על ההסכם ונספח הרכב/עמלות ושומרים עותק דיגיטלי ופיזי.",
    sourceLabel: "חוק הודעה לעובד (ויקיטקסט)",
    sourceUrl: "https://he.wikisource.org/wiki/חוק_הודעה_לעובד_ולמועמד_לעבודה_(תנאי_עבודה_והליכי_מיון_וקבלה_לעבודה)",
  },
  "/services/deal-cancellation": {
    ...LETTER_DEFAULT,
    priceKey: "deal_cancellation",
    deadline: "מועדי ביטול עסקה תלויים בסוג העסקה (מכר מרחוק, שירות או מוצר) — בדקו באתר הרשות להגנת הצרכן או באתר gov.il.",
    sourceLabel: "הרשות להגנת הצרכן ולסחר הוגן (gov.il)",
    sourceUrl: "https://www.gov.il/he/departments/consumer_protection_and_fair_trade_authority",
  },
  "/services/deposit-recovery": {
    ...LETTER_DEFAULT,
    priceKey: "deposit_recovery",
  },
  "/services/flight-compensation": {
    ...LETTER_DEFAULT,
    priceKey: "flight_compensation",
    where: "שולחים למחלקת פניות הציבור של חברת התעופה (מייל / טופס רשמי) ושומרים אישור פנייה.",
    deadline: "בדקו באתר הרשות השופטת / הרשות הרלוונטית את מועדי הפנייה וההתיישנות לפי חוק שירותי תעופה.",
  },
  "/services/employer-claim": {
    ...LETTER_DEFAULT,
    priceKey: "employer_claim",
    where: "שולחים למעסיק בדואר רשום ובמייל; אם לא הוסדר, תביעות עבודה מוגשות לבית הדין האזורי לעבודה.",
    fee: FALLBACK_CHECK,
    deadline: FALLBACK_CHECK,
    ...COURTS_NET_SOURCE,
  },
  "/services/worsened-terms": {
    ...LETTER_DEFAULT,
    priceKey: "worsened_terms",
    where: "שולחים למעסיק בכתב (מייל + עותק מודפס/דואר רשום) ונותנים הזדמנות לתקן את ההרעה.",
    deadline: "חשוב להתריע סמוך לשינוי בתנאים ולא להמתין זמן ממושך.",
  },
  "/services/consumer/spam": {
    ...LETTER_DEFAULT,
    priceKey: "doc_document",
    where: "שולחים למפרסם במייל/דואר רשום בצירוף צילומי מסך של ההודעות ובקשת ההסרה.",
    deadline: FALLBACK_CHECK,
  },
  "/services/consumer/technician": {
    ...LETTER_DEFAULT,
    priceKey: "doc_document",
    where: "שולחים לחברת השירות בצירוף תיעוד מועד התיאום ושעת ההגעה בפועל.",
    deadline: FALLBACK_CHECK,
  },
  "/services/labor": {
    ...LETTER_DEFAULT,
    priceKey: "doc_document",
  },
  "/services/labor/hearing-notice": { ...LETTER_DEFAULT, priceKey: "doc_document" },
  "/services/labor/resignation-standard": { ...LETTER_DEFAULT, priceKey: "labor_resignation_standard" },
  "/services/labor/resignation-section-11a": { ...LETTER_DEFAULT, priceKey: "labor_resignation_section_11a" },
  "/services/labor/resignation-special": { ...LETTER_DEFAULT, priceKey: "labor_resignation_special" },
  "/services/labor/terms-of-employment": { ...LETTER_DEFAULT, priceKey: "doc_document" },
  "/services/labor/wage-demand": { ...LETTER_DEFAULT, priceKey: "labor_wage_demand" },
  "/documents/agreements/power-of-attorney": {
    ...AGREEMENT_DEFAULT,
    where: "מוסרים את המקור החתום למיופה הכוח (בצירוף צילום ת.ז. של המייפה אם הגוף מבקש).",
    fee: "אין אגרה בייפוי כוח רגיל; במקרים הדורשים אימות נוטריוני חל תעריף נוטריונים (בדקו באתר משרד המשפטים).",
    nextStep: "וודאו מראש מול הגוף המטפל שאין דרישה לייפוי כוח נוטריוני או טופס פנימי שלו.",
  },
  "/documents/agreements/vaad-bayit-committee": {
    ...AGREEMENT_DEFAULT,
    where: "תולים עותק בלוח המודעות של הבניין ושומרים את המקור חתום בתיק הוועד יחד עם רשימת הנוכחים.",
    nextStep: "מעבירים העתק לדיירים ומעדכנים את ספקי הבניין על חברי הוועד החדשים.",
  },
  "/documents/agreements/vaad-bayit-bank": {
    ...AGREEMENT_DEFAULT,
    where: "מביאים את הפרוטוקול החתום לסניף הבנק יחד עם תעודות הזהות של מורשי החתימה.",
    nextStep: "בדקו מראש מול הסניף אם נדרש גם טופס פנימי של הבנק או חתימות נוספות של דיירים.",
  },
  "/documents/agreements/guarantee": {
    ...AGREEMENT_DEFAULT,
    where: "הערב חותם על כתב הערבות ומוסר עותק לנושה, תוך שמירת עותק חתום אצל הערב.",
    nextStep: "וודאו שתקרת הסכום ומועד הפקיעה ברורים לפני החתימה.",
  },
  "/documents/proofreading": {
    priceKey: "doc_proofread",
    where: "משתמשים בטקסט המלוטש לשליחה, פרסום או הגשה לפי הצורך שלכם.",
    fee: "אין אגרה נוספת.",
    deadline: "אין מועד חוקי קבוע — עוברים על רשימת התיקונים לפני שימוש.",
    nextStep: "בדקו שהעובדות והשמות בטקסט המלוטש מדויקים לפני השליחה.",
  },
  "/documents/articles": {
    priceKey: "doc_article",
    where: "מפרסמים באתר העסק, בבלוג או ברשתות החברתיות שלכם.",
    fee: "אין אגרה נוספת.",
    deadline: "אין מועד חוקי קבוע.",
    nextStep: "מוסיפים תמונה מתאימה ומפרסמים עם תיאור המטא המוכן.",
  },
};

export function legalPageMetaFor(pathname: string): LegalPageMeta | null {
  const clean = pathname.replace(/\/+$/, "") || "/";
  if (clean.startsWith("/ar/") || clean === "/ar") return null;
  if (MAP[clean]) return MAP[clean];
  if (clean.startsWith("/documents/agreements/")) return AGREEMENT_DEFAULT;
  if (clean.startsWith("/documents/letters/")) return LETTER_DEFAULT;
  return null;
}

export function legalHeaderPriceLabel(meta: LegalPageMeta): string {
  if (meta.priceOverride) return meta.priceOverride;
  if (meta.priceKey) return priceLabel(meta.priceKey);
  return "";
}
