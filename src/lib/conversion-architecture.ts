/**
 * Binding conversion graph for על האספלט.
 *
 * Marketing briefs may mention Whisper, pdf-parse, auto WhatsApp, or a
 * Driver-Shield payroll engine. Live product rules:
 * - Documents: pdfjs-dist + mammoth. Screening STT: Gemini assist, then Oded.
 * - Screening invites: manual wa.me. No WhatsApp Business API.
 * - CV / GoReady / screening reports: manager gate before client dispatch.
 * - MATCH scoring never reads GoReady. Vector 5 is CV-on-file only.
 * - מגן נהג in production is traffic-ticket OCR + letter draft — not a
 *   שווי-שימוש / דלק calculator. Vehicle, eshel, and car terms live on MATCH
 *   job/agent forms and in «לפני שחותמים».
 */

import { worldForHref } from "../config/site-areas.ts";
import { PRICES, priceLabel } from "../config/prices.ts";
import type { Audience, CrossSellOffer } from "./cross-sell-types";
import { matchAllowed } from "./match-visibility.ts";
import { INTERVIEW_PREP_LIVE, interviewPrepOfferAllowed } from "./interview-prep-availability.ts";

export type ConversionSlug =
  | "cv-polish"
  | "match"
  | "match-employer"
  | "interview-prep"
  | "right-timing"
  | "before-you-sign"
  | "candidate-screening"
  | "goready"
  | "driver-shield";

export interface ModuleNote {
  slug: ConversionSlug;
  audience: Audience | "both";
  trigger: string;
  rationale: string;
  honestLimit: string;
}

export const MODULE_NOTES: ModuleNote[] = [
  {
    slug: "cv-polish",
    audience: "job_seeker",
    trigger: "אחרי הרשמת MATCH או העלאת קו״ח גולמי",
    rationale: "בלי קו״ח קריא ל-ATS המועמד נחסם לפני שמעסיק רואה אותו.",
    honestLimit: "הקובץ הסופי נשלח רק אחרי WAITING_MANAGER_APPROVAL.",
  },
  {
    slug: "candidate-screening",
    audience: "employer",
    trigger: "אחרי בחירת פיינליסט בסינון הווידאו",
    rationale: "גיוס בלי חוזה שטח פותח חשיפה משפטית מיידית.",
    honestLimit: "אין גלאי מיקרו-הבעות. סיכום תוכן מההקלטה; עודד צופה. מייל למועמד אחרי תשלום, וגם wa.me למעסיק.",
  },
  {
    slug: "match",
    audience: "job_seeker",
    trigger: "כניסה למאגר או התקדמות מול משרה",
    rationale: "ההתאמה מביאה לשולחן; קו״ח וחוזה שומרים על העסקה.",
    honestLimit: "אין היכרות אוטומטית דו-צדדית. ציון 5 וקטורים בלי מגיעים מוכנים.",
  },
  {
    slug: "match-employer",
    audience: "employer",
    trigger: "הגדרת משרה / תנאי רכב ואשל בטופס MATCH",
    rationale: "תנאי ניידות קובעים כדאיות יותר משכר יבש; פיינליסטים דורשים סינון.",
    honestLimit: "חבילת רכב/אשל נשמרת בשדות MATCH. מגן נהג = דוחות תנועה, לא מחשבון מס.",
  },
  {
    slug: "before-you-sign",
    audience: "both",
    trigger: "הצעה מ-MATCH או בחירת מועמד בסינון",
    rationale: "חוזה הוא נקודת השיא של הגיוס — סיכון לשני הצדדים.",
    honestLimit: "תמיכה בהחלטה, לא ייעוץ משפטי. משבר/עימות → מגיעים מוכנים, לא ציון MATCH.",
  },
  {
    slug: "goready",
    audience: "job_seeker",
    trigger: "סכסוך תעסוקתי, משבר חוזי, או דיון מכריע",
    rationale: "בדיקת חוזה סטנדרטית לא מספיקה כשצריך ריכוז ראיות והצלבה.",
    honestLimit: "מנותק מ-MATCH. הדוח נוצר אוטומטית. איכות המסמך תלויה בקבצים שהועלו.",
  },
  {
    slug: "driver-shield",
    audience: "job_seeker",
    trigger: "סוכן שטח על הכביש (דוח) או משא ומתן על רכב ב-MATCH",
    rationale: "בלי רישיון אין פרנסה; תנאי רכב נסגרים בטופס המשרה ובחוזה.",
    honestLimit: "השירות עצמו מפענח דוח תעבורה. אין מנוע דלק/שווי שימוש חי.",
  },
  {
    slug: "right-timing",
    audience: "job_seeker",
    trigger: "היסוס האם לעזוב / לעבור לעצמאי",
    rationale: "אחרי בהירות כיוון — קו״ח או MATCH הופכים לצעד הבא.",
    honestLimit: "הדוח נוצר אוטומטית. עימות מעסיק → מגיעים מוכנים, לא MATCH.",
  },
  {
    slug: "interview-prep",
    audience: "job_seeker",
    trigger: "אחרי שדרוג קו״ח או לפני ראיון",
    rationale: "ATS פותח דלת; הראיון בודק שטח.",
    honestLimit: "סימולציה אנושית, לא ניתוח וידאו אוטומטי.",
  },
];

export const CONVERSION_OFFERS: Record<string, { audience: Audience; offers: CrossSellOffer[] }> = {
  "cv-polish": {
    audience: "job_seeker",
    offers: [
      {
        title: "קיבלתם הצעה לתפקיד בכיר? 15 שאלות לחוזה",
        description: "משרת אמון, בונוס ועמלות, אי-תחרות, אופציות ויציאה: רשימת שאלות לבדוק לפני שחותמים.",
        ctaLabel: "לצ'קליסט",
        ctaHref: "/services/before-you-sign/#senior-checklist",
        priceNote: "חינם",
      },
      {
        title: "קורות חיים לבכירים",
        description: "מסלול נפרד למנהלי מכירות ארציים וסמנכ״לים: P&L, הסכמי סחר והובלת צוות.",
        ctaLabel: "קורות חיים לבכירים",
        ctaHref: "/services/executive-resume/",
        priceNote: priceLabel("cv_executive"),
        priceServiceId: "cv_executive",
      },
      {
        title: "הכנה לראיון במכירות שטח",
        description: "קורות חיים מביאים לראיון. שם שואלים על יעדים, טריטוריה ולקוח שאמר לא. מתאמנים על זה לפני.",
        ctaLabel: "הכנה לראיון",
        ctaHref: "/services/interview-prep/",
        priceNote: "חינם",
      },
      {
        title: "קיבלת הצעה? בדיקת החוזה",
        description: "רכב, עמלות, אי-תחרות ותקופת ניסיון: מה כתוב מול מה שסוכם בראיון. לא ייעוץ משפטי.",
        ctaLabel: "בדיקת חוזה",
        ctaHref: "/services/before-you-sign/",
        priceNote: priceLabel("before_you_sign"),
        priceServiceId: "before_you_sign",
      },
    ],
  },
  match: {
    audience: "job_seeker",
    offers: [
      {
        title: "הקמת חוזה עבודה מותאם לשטח",
        description: "סגרתם שידוך? ניסוח הסכם עם יעדי מכירות, עמלות, נספח רכב והגנה על שני הצדדים.",
        ctaLabel: "להקמת חוזה שטח",
        ctaHref: "/services/contract-construction/?requestedBy=employee",
      },
      {
        title: "שדרוג קורות חיים למכירות שטח",
        description: "מנהל מכירות רוצה מספרים: כמה פתחת, איזה מחזור, אילו טמבוריות אתה מכיר — לפני שה-ATS זורק את הקובץ.",
        ctaLabel: "שדרוג קורות חיים",
        ctaHref: "/services/cv/",
        priceNote: priceLabel("cv_polish"),
        priceServiceId: "cv_polish",
      },
      {
        title: "לפני שאתה חותם",
        description: "התקדמת מול משרה? בדיקת חוזה — רכב, עמלות, אי-תחרות — לפני חתימה. לא ייעוץ משפטי.",
        ctaLabel: "בדיקת חוזה",
        ctaHref: "/services/before-you-sign/",
        priceNote: priceLabel("before_you_sign"),
        priceServiceId: "before_you_sign",
      },
      {
        title: "מגן נהג וערעורים",
        description: "סוכן בלי רישיון הוא סוכן בלי פרנסה. פענוח דוח וטיוטת מכתב — לא מחשבון שווי שימוש.",
        ctaLabel: "מגן נהג וערעורים",
        ctaHref: "/services/driver-shield/",
        priceServiceId: "driver_shield",
      },
    ],
  },
  "match-employer": {
    audience: "employer",
    offers: [
      {
        title: "הקמת חוזה עבודה לסוכן החדש",
        description: "סגרתם שידוך? חוזה שטח עם סודות מסחריים, יעדי מכירות, נספח רכב ודלק.",
        ctaLabel: "להפקת חוזה למעסיק",
        ctaHref: "/services/contract-construction/?requestedBy=employer",
      },
      {
        title: "חוזה העסקה אחרי בחירה",
        description: "תנאי רכב, אשל ועמלות שסימנתם במשרה צריכים להופיע בחוזה — לא רק בטופס MATCH.",
        ctaLabel: "בדיקת/הכנת חוזה",
        ctaHref: "/services/before-you-sign/",
        priceNote: priceLabel("before_you_sign"),
        priceServiceId: "before_you_sign",
      },
    ],
  },
  "interview-prep": {
    audience: "job_seeker",
    offers: [
      {
        title: "קיבלתם הצעה לתפקיד בכיר? 15 שאלות לחוזה",
        description: "משרת אמון, בונוס ועמלות, אי-תחרות, אופציות ויציאה: רשימת שאלות לבדוק לפני שחותמים.",
        ctaLabel: "לצ'קליסט",
        ctaHref: "/services/before-you-sign/#senior-checklist",
        priceNote: "חינם",
      },
      {
        title: "שדרוג קורות חיים לפני הראיון",
        description: "אם הקו״ח עדיין גנריים — כדאי לסדר אותם לפני הסימולציה.",
        ctaLabel: "שדרוג קורות חיים",
        ctaHref: "/services/cv/",
        priceNote: priceLabel("cv_polish"),
        priceServiceId: "cv_polish",
      },
      {
        title: "לפני שאתה חותם",
        description: "קיבלת הצעה? בדיקת חוזה עבודה לפני חתימה — לא ייעוץ משפטי.",
        ctaLabel: "בדיקת חוזה",
        ctaHref: "/services/before-you-sign/",
        priceNote: priceLabel("before_you_sign"),
        priceServiceId: "before_you_sign",
      },
    ],
  },
  "right-timing": {
    audience: "job_seeker",
    offers: [
      {
        title: "מאגר עסקים לפי ענף וטריטוריה",
        description: "החלטתם לפתוח טריטוריה או ענף חדש? מאגר אסטרטגי של עסקים ומפעלים לתכנון סבב השטח הראשון.",
        ctaLabel: "למאגר",
        ctaHref: "/database/",
        priceNote: `${PRICES.database_access} ₪ מחיר סופי לקטגוריה`,
        priceServiceId: "database_access",
      },
      {
        title: "MATCH למחפשי עבודה",
        description: "אם העיתוי נכון — אפשר להיכנס למאגר התאמות בלי לחשוף שם ומעסיק.",
        ctaLabel: "MATCH",
        ctaHref: "/services/match/",
        priceNote: "חינם בתקופת ההשקה",
      },
      {
        title: "שדרוג קורות חיים",
        description: "אחרי החלטת כיוון — קו״ח שטח קריא ל-ATS.",
        ctaLabel: "שדרוג קורות חיים",
        ctaHref: "/services/cv/",
        priceNote: priceLabel("cv_polish"),
        priceServiceId: "cv_polish",
      },
    ],
  },
  "before-you-sign": {
    audience: "job_seeker",
    offers: [
      {
        title: "החוזה חסר סעיפים? בונים אותו נכון",
        description: "הסכם עבודה לשטח עם יעדים, מדרגות עמלה ונספח רכב, מוכן להצגה למעסיק.",
        ctaLabel: "בניית חוזה עבודה",
        ctaHref: "/services/contract-construction/?requestedBy=employee",
      },
      {
        title: "מחשבון שכר, רכב ועמלות",
        description: "לפני שחותמים: כמה נשאר נטו אחרי שווי שימוש ברכב ועם מדרגות העמלה שהוצעו.",
        ctaLabel: "למחשבון",
        ctaHref: "/services/field-agent-calculator/",
        priceNote: "חינם",
      },
    ],
  },
  "candidate-screening": {
    audience: "employer",
    offers: [],
  },
  goready: {
    audience: "job_seeker",
    offers: [],
  },
  "employer-claim": {
    audience: "job_seeker",
    offers: [],
  },
  "driver-shield": {
    audience: "job_seeker",
    offers: [
      {
        title: "תנאי רכב ואשל בחוזה",
        description: "מגן נהג מטפל בדוח. חבילת רכב, שווי שימוש ואשל נסגרים בבדיקת החוזה — לא במחשבון אוטומטי כאן.",
        ctaLabel: "לפני שחותמים",
        ctaHref: "/services/before-you-sign/",
        priceNote: priceLabel("before_you_sign"),
        priceServiceId: "before_you_sign",
      },
      {
        title: "זכויות לסוכן שטח",
        description: "עזרה כשלדעתו נפגעו זכויות — שכר, תנאים או פיטורים, לא רק פיטורין.",
        ctaLabel: "זכויות לסוכן שטח",
        ctaHref: "/services/employer-claim/",
        priceServiceId: "employer_claim",
      },
    ],
  },
  "small-claim-filing": {
    audience: "job_seeker",
    offers: [
      {
        title: "מגיעים מוכנים — הכנת תיק מוצגים וראיות לדיון",
        description: "הצלבת ראיות, תמלולי הקלטות והודעות וואטסאפ לתיק מוצגים מסודר לקראת הדיון בבית המשפט.",
        ctaLabel: "להכנת תיק מוצגים",
        ctaHref: "/goready/",
        priceNote: priceLabel("goready"),
        priceServiceId: "goready",
      },
      {
        title: "מחשבון מועדים — עד מתי מגישים?",
        description: "חישוב המועד האחרון להגשה או למענה לפי סוג ההליך, כולל הסעיף בחוק. חינם ובלי הרשמה.",
        ctaLabel: "למחשבון המועדים",
        ctaHref: "/tools/deadlines/",
        priceNote: "חינם",
      },
    ],
  },
  "statement-of-defense": {
    audience: "job_seeker",
    offers: [
      {
        title: "מגיעים מוכנים — הכנה לדיון והורדת הלחץ",
        description: "מסדרים את המסמכים מול הטענות בכתב התביעה ומתרגלים את השאלות שיישאלו בדיון. מגיעים עם סדר בראש.",
        ctaLabel: "להכנה לדיון",
        ctaHref: "/goready/",
        priceNote: priceLabel("goready"),
        priceServiceId: "goready",
      },
      {
        title: "מחשבון מועדים — עד מתי מגישים?",
        description: "בדיקת המועד האחרון להגשת כתב הגנה או ערעור לפי הסעיף בחוק. חינם ובלי הרשמה.",
        ctaLabel: "למחשבון המועדים",
        ctaHref: "/tools/deadlines/",
        priceNote: "חינם",
      },
    ],
  },
};

/** Every page with these offers is a field service, so the legal services are not offered (Oded, 1.1.2027). */
const isLegalOffer = (href: string) => worldForHref(href) === "legal";

export function offersFor(slug: string, audience?: Audience): CrossSellOffer[] {
  if (slug === "goready") return [];
  if (slug === "interview-prep" && !INTERVIEW_PREP_LIVE) return [];
  const row = CONVERSION_OFFERS[slug];
  if (!row) return [];
  if (slug === "match-employer" && audience !== "employer") return [];
  if (slug === "candidate-screening" && audience !== "employer") return [];
  return row.offers.filter((o) => !isLegalOffer(o.ctaHref) && matchAllowed(o.ctaHref, o.title, o.description, o.ctaLabel) && interviewPrepOfferAllowed(o.ctaHref));
}
