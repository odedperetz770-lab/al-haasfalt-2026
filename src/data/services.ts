import { PRICES, priceLabel } from "../config/prices.ts";
import { dropMatch } from "../lib/match-visibility.ts";
import { interviewPrepOfferAllowed } from "../lib/interview-prep-availability.ts";
export interface Service {
  icon: string;
  title: string;
  description: string;
  /** One-line: why this service exists — shown on the hub and home cards. */
  purpose: string;
  href: string;
  price?: string;
  badge?: string;
  /** Shown instead of a price where the service has none (e.g. lectures: by inquiry). */
  cta?: string;
}

export const orgServices: Service[] = [
  {
    icon: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" class="w-7 h-7"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6"/><path d="M16 13H8M16 17H8"/></svg>`,
    title: "בדיקת חוזה עבודה לפני חתימה",
    description:
      "השוואה אוטומטית של החוזה מול מה שסוכם איתכם: מה כתוב בחוזה בכל נושא (עמלות, רכב, אי-תחרות, הודעה מוקדמת), איפה יש פער, ומה לא מופיע בכלל. בלי חוות דעת.",
    purpose: "לראות לפני החתימה אם מה שכתוב בחוזה תואם למה שסוכם איתכם.",
    href: "/services/before-you-sign/",
    price: priceLabel("before_you_sign")
  },
  {
    icon: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" class="w-7 h-7"><path d="M12 3v10"/><path d="M8.5 8a3.5 3.5 0 0 0 7 0"/><path d="M12 13v3"/><path d="M7 21h10"/><path d="M8 16h8l-1 5H9l-1-5Z"/></svg>`,
    title: "הרצאות וסדנאות",
    description:
      "הרצאות וסדנאות מעשיות לארגונים מאת עודד פרץ — למעלה מ-25 שנות ניסיון בשטח. תוכן מותאם לכנס, ליום עיון או להכשרה פנים־ארגונית.",
    purpose: "להביא לאולם תוכן שטח אמיתי. אין הרצאה שנשלחת אוטומטית בלי שיחת התאמה.",
    href: "/services/lectures/",
    badge: "למעסיקים וארגונים",
    cta: "לפי פנייה / התאמת תכנים אישית"
  },
  {
    icon: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" class="w-7 h-7"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75"/></svg>`,
    title: "MATCH — פרסום משרת שטח",
    description:
      "משרת סוכן שטח B2B דיסקרטית לפי אזור וענף. כשיש התאמה — קודם למעסיק. שמות מטושטשים עד אישור. פרסום חינם בתקופת ההשקה.",
    purpose: "לחבר מעסיק שמחפש סוכן שטח B2B לסוכנים במאגר — לא לוח דרושים פתוח.",
    href: "/services/match-employer/",
    price: "חינם",
    badge: "MATCH"
  },
  {
    icon: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" class="w-7 h-7"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6"/><path d="M16 13H8M16 17H8"/></svg>`,
    title: "הקמת חוזה עבודה מותאם לשטח (מעסיק)",
    description:
      "הסדרת יחסי עבודה תקינים, נספחי רכב ועמלות מדורגות שמונעים תביעות עתידיות.",
    purpose: "הסדרת יחסי עבודה תקינים, נספחי רכב ועמלות מדורגות שמונעים תביעות עתידיות.",
    href: "/services/contract-construction/",
    badge: "טיוטה"
  },
];

export const candidateServices: Service[] = [
  {
    icon: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" class="w-7 h-7"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>`,
    title: "הזמן הנכון",
    description:
      "מתלבטים לגבי מעבר חברה, חתימה על חוזה חדש או יציאה לדרך עצמאית? חישוב מפת לידה ומעברים מקומי, יחד עם דוח ניתוח ממוקד בעברית הנשלח ישירות למייל עד 2 ימי עסקים (לרוב מהיר יותר). כלי עזר אישי לקבלת החלטה.",
    purpose: "כלי עזר ממוקד לקבלת החלטות בצומת דרכים מקצועי — לא הבטחת דיוק.",
    href: "/services/right-timing/",
    price: priceLabel("right_timing"),
    badge: "דוח"
  },
  {
    icon: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" class="w-7 h-7"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6"/><path d="M9 13h6M9 17h4"/></svg>`,
    title: "קורות חיים שמתאימים בדיוק למשרה",
    description:
      "קורות חיים שמתאימים בדיוק למשרה: בנייה מאפס או שדרוג קובץ קיים. התאמה מלאה למודעת הדרושים ולמערכות סינון (ATS), כולל גרסת Word ו-PDF.",
    purpose: "קורות חיים שמתאימים בדיוק למשרה — בנייה מאפס או שדרוג קובץ קיים.",
    href: "/services/cv/",
    price: priceLabel("cv_polish"),
    badge: "מוביל"
  },
  {
    icon: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" class="w-7 h-7"><path d="M12 20h9"/><path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z"/></svg>`,
    title: "הכנה לראיון שטח",
    description:
      "סימולציה אמיתית של ראיון מכירות, פיצוח שאלות מכשילות ודיוק מסרי עוצמה מול מנהל מסחרי.",
    purpose: "סימולציה אמיתית של ראיון מכירות, פיצוח שאלות מכשילות ודיוק מסרי עוצמה מול מנהל מסחרי.",
    href: "/services/interview-prep/",
    price: "חינם",
    badge: "סימולציה"
  },
  {
    icon: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" class="w-7 h-7"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75"/></svg>`,
    title: "MATCH — משרות שטח",
    description:
      "איתור משרות שטח בדיסקרטיות מלאה. השם והמעסיק הנוכחי שלך חסומים — החיבור נעשה רק כשיש התאמה אמיתית לטריטוריה שלך.",
    purpose: "איתור משרות שטח בדיסקרטיות מלאה — החיבור נעשה רק כשיש התאמה אמיתית לטריטוריה שלך.",
    href: "/services/match-candidate/",
    price: "חינם",
    badge: "MATCH"
  },
  {
    icon: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" class="w-7 h-7"><rect x="4" y="3" width="16" height="18" rx="2"/><path d="M8 7h8M8 11h8M8 15h5"/></svg>`,
    title: "מחשבון שכר, רכב ועמלות",
    description:
      "חישוב נטו אמיתי כולל שווי שימוש ברכב, דלקן ומדרגות עמלה — בלי הפתעות בתלוש.",
    purpose: "חישוב נטו אמיתי כולל שווי שימוש ברכב, דלקן ומדרגות עמלה — בלי הפתעות בתלוש.",
    href: "/services/field-agent-calculator/",
    badge: "חינם"
  },
  {
    icon: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" class="w-7 h-7"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6"/><path d="M16 13H8M16 17H8"/></svg>`,
    title: "בדיקת חוזה עבודה לפני חתימה",
    description:
      "השוואה אוטומטית של החוזה מול מה שסוכם איתכם: מה כתוב בחוזה בכל נושא (עמלות, רכב, אי-תחרות, הודעה מוקדמת), איפה יש פער, ומה לא מופיע בכלל. בלי חוות דעת.",
    purpose: "השוואת חוזה העבודה מול מה שסוכם, לפני חתימה.",
    href: "/services/before-you-sign/",
    price: priceLabel("before_you_sign")
  },
  {
    icon: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" class="w-7 h-7"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6"/><path d="M16 13H8M16 17H8"/></svg>`,
    title: "הקמת חוזה עבודה מותאם לשטח (צד עובד / צד מעסיק)",
    description:
      "הסדרת יחסי עבודה תקינים, נספחי רכב ועמלות מדורגות שמונעים תביעות עתידיות — מותאם לצד עובד או מעסיק.",
    purpose: "הקמת חוזה עבודה מותאם לשטח (צד עובד / צד מעסיק) עם נספחי רכב ועמלות.",
    href: "/services/contract-construction/",
    badge: "הסכם"
  },
  {
    icon: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" class="w-7 h-7"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>`,
    title: "מגיעים מוכנים – הכנה לכל דיון",
    description:
      "עבודה, שכירות, צרכנות, משפחה, ירושה, נזיקין או סכסוך עסקי: מעלים מסמכים, צילומי מסך והקלטות ומקבלים מסמך מסודר לדיון — ציר זמן, נספחים ממוספרים, סתירות ומה חסר.",
    purpose: "הכנה לדיון, שימוע או בירור בכל עניין משפטי — מסמך מסודר, אוטומטית.",
    href: "/goready/",
    price: priceLabel("goready"),
    badge: "ריכוז ראיות"
  },
  {
    icon: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" class="w-7 h-7"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>`,
    title: "מגן נהג",
    description:
      "דוח משטרה או עירוני: פענוח, טיוטת בקשה להקלה/ערעור, ופרטי הגשה רשמיים. אתם שולחים בעצמכם, עם הסבר מפורט לאן ואיך. לא ייעוץ משפטי.",
    purpose: "לסייע בהגשה למשטרה או לרשות מקומית מנתוני הדוח ומאגרי תעבורה — לא לבטל דוח אוטומטית.",
    href: "/services/driver-shield/",
    price: priceLabel("driver_shield"),
    badge: "בטא"
  },

  {
    icon: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" class="w-7 h-7"><ellipse cx="12" cy="5" rx="9" ry="3"/><path d="M21 12c0 1.66-4 3-9 3s-9-1.34-9-3"/><path d="M3 5v14c0 1.66 4 3 9 3s9-1.34 9-3V5"/></svg>`,
    title: "מאגר נתונים מסחרי",
    description:
      "מיפוי עסקים ולקוחות ממוקד לפי ענף ואזור גיאוגרפי. חוסך ימי עבודה בדרכים ומביא לקוחות מתעניינים ישר לסוכן (רכישה ישירה באתר).",
    purpose: "מיפוי עסקים ולקוחות ממוקד לפי ענף ואזור גיאוגרפי — חוסך ימי עבודה בדרכים ומביא לקוחות מתעניינים.",
    href: "/database/",
    price: `${PRICES.database_access} ₪ לקטגוריה`,
    badge: "דאטאבייס"
  },
  {
    icon: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" class="w-7 h-7"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6"/><path d="M9 15h6M9 11h6"/></svg>`,
    title: "סיוע בניסוח כתב תביעה קטנה (טיוטה)",
    description:
      "חייבים לכם כסף? כותבים בעצמכם כתב תביעה קטנה, בכלי שמסדר, ממספר ומכין נספחים, עם הסבר לאן ואיך מגישים. לא ייעוץ משפטי.",
    purpose: "כלי לכתיבת כתב תביעה קטנה בעצמכם, והנחיות הגשה בנט המשפט.",
    href: "/services/small-claim-filing/",
    price: priceLabel("small_claim_filing"),
    badge: "חדש"
  },
];

export const legalServices: Service[] = [
  {
    icon: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" class="w-7 h-7"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>`,
    title: "כתב הגנה — תביעה קטנה",
    description:
      "הוגשה נגדכם תביעה קטנה? יש לכם 30 יום. כותבים בעצמכם את כתב ההגנה, והכלי מסדר את התשובה שלכם לפי הסעיפים. לא ייעוץ משפטי.",
    purpose: "כלי לכתיבת כתב הגנה בעצמכם, עם תזכורת ל-30 הימים.",
    href: "/services/statement-of-defense/",
    price: priceLabel("statement_of_defense"),
    badge: "חדש"
  },
  {
    icon: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" class="w-7 h-7"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>`,
    title: "מגיעים מוכנים – הכנה לכל דיון",
    description:
      "עבודה, שכירות, צרכנות, משפחה, ירושה, נזיקין או סכסוך עסקי: מעלים מסמכים, צילומי מסך והקלטות ומקבלים מסמך מסודר לדיון — ציר זמן, נספחים ממוספרים, סתירות ומה חסר.",
    purpose: "הכנה לדיון, שימוע או בירור בכל עניין משפטי — מסמך מסודר, אוטומטית.",
    href: "/goready/",
    price: priceLabel("goready"),
    badge: "ריכוז ראיות"
  },
  {
    icon: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" class="w-7 h-7"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6"/><path d="M16 13H8M16 17H8"/></svg>`,
    title: "בדיקת חוזה עבודה לפני חתימה",
    description:
      "השוואה אוטומטית של החוזה מול מה שסוכם איתכם: מה כתוב בחוזה בכל נושא (עמלות, רכב, אי-תחרות, הודעה מוקדמת), איפה יש פער, ומה לא מופיע בכלל. בלי חוות דעת.",
    purpose: "השוואת חוזה העבודה מול מה שסוכם, לפני חתימה.",
    href: "/services/before-you-sign/",
    price: priceLabel("before_you_sign")
  },
  {
    icon: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" class="w-7 h-7"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6"/><path d="M16 13H8M16 17H8"/></svg>`,
    title: "הקמת חוזה עבודה – צד עובד",
    description:
      "הסדרת יחסי עבודה תקינים, נספחי רכב, דלקן ומדרגות עמלה מוגנות ומדויקות לסוכן השטח.",
    purpose: "הסדרת הסכם עבודה מותאם לשטח עבור העובד והסוכן.",
    href: "/services/contract-construction/?requestedBy=employee",
    badge: "הסכם עובד"
  },
  {
    icon: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" class="w-7 h-7"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6"/><path d="M16 13H8M16 17H8"/></svg>`,
    title: "הקמת חוזה עבודה – צד מעסיק",
    description:
      "הסדרת יחסי עבודה תקינים, נספחי רכב ומדרגות עמלה שמונעים מחלוקות ותביעות עתידיות.",
    purpose: "הסדרת הסכם עבודה מותאם לשטח עבור המעסיק והארגון.",
    href: "/services/contract-construction/?requestedBy=employer",
    badge: "הסכם מעסיק"
  },
  {
    icon: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" class="w-7 h-7"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6"/><path d="M9 15h6M9 11h6"/></svg>`,
    title: "סיוע בניסוח כתב תביעה קטנה (טיוטה)",
    description:
      "חייבים לכם כסף? טיוטת כתב תביעה קטנה מהעובדות שהזנתם, עם הכוונה לאיזה בית משפט ואיך מגישים בנט המשפט. לא ייעוץ משפטי.",
    purpose: "כלי לכתיבת כתב תביעה קטנה בעצמכם, והנחיות הגשה בנט המשפט.",
    href: "/services/small-claim-filing/",
    price: priceLabel("small_claim_filing"),
    badge: "תביעות קטנות"
  },

];

// MATCH hidden until relaunch: drop its rows from every list (src/lib/match-visibility.ts).
for (const list of [orgServices, candidateServices, legalServices]) dropMatch(list, (s) => [s.href, s.title]);

// Interview prep is off for now (src/lib/interview-prep-availability.ts): drop its card from every list.
for (const list of [orgServices, candidateServices, legalServices]) {
  for (let i = list.length - 1; i >= 0; i--) if (!interviewPrepOfferAllowed(list[i].href)) list.splice(i, 1);
}

export const allServices: Service[] = [...orgServices, ...candidateServices, ...legalServices];

/** ייעוץ, מעגלים, הרצאות וסינון — שירותי ארגון ייעודיים. השאר ממוקדים. */
const DEDICATED_ORG_HREFS = new Set([
  "/services/lectures",
]);

export const dedicatedOrgServices = allServices.filter((s) => DEDICATED_ORG_HREFS.has(s.href));
export const targetedServices = allServices
  .filter((s) => !DEDICATED_ORG_HREFS.has(s.href) && !legalServices.some((ls) => ls.href === s.href))
  .filter((s, index, self) => self.findIndex((t) => t.href === s.href) === index);

