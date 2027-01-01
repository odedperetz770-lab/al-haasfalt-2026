/**
 * Home page v2 (design command v2, 19.12.2026): the home of the field services. The legal entries are used only by /legal/ pages.
 *
 * Content rule (CLAUDE.md fixed rule 4): every title and one-liner below is copied from text
 * that is already on the site, nothing new was written:
 *   - "hub"   = the service list at the top of src/pages/services/index.astro (title + desc)
 *   - "nav"   = NAV_LINKS in src/consts.ts (label + description)
 *   - "share" = SHARE_CARDS in src/data/share-cards.ts (headline + sub)
 *   - "svc"   = src/data/services.ts (title / purpose / description)
 *   - "hdr"   = the action labels of the service tiles in src/components/Header.astro
 *   - "junction" = src/content/junction-page.ts (approved home texts)
 * Images are existing site photos only (public/images/services, public/images/site, public/images/lecture),
 * resized/cropped into public/images/home/v2/ (no new or AI images).
 */

import { LEGAL_HUB_LABEL } from "../config/site-areas.ts";

export type World = "field" | "legal";

export interface HomeImage {
  /** Card size (640w). */
  src: string;
  alt: string;
}

export interface HomeSlide {
  href: string;
  title: string;
  line: string;
  cta: string;
  /** 1280w and 800w crops. */
  img1280: string;
  img800: string;
  alt: string;
}

export interface HomeService {
  href: string;
  title: string;
  line: string;
  image: HomeImage;
  world: World;
}

const S = (name: string, alt: string): HomeImage => ({ src: `/images/services/${name}-640.webp`, alt });
const H = (name: string, alt: string): HomeImage => ({ src: `/images/home/v2/card-${name}-640.webp`, alt });

export const WORLD_COPY: Record<World, { label: string; line: string; home: string; homeLabel: string }> = {
  // junction sign titles/subtitles
  field: { label: "שטח", line: "עבודה, קורות חיים, גיוס והרצאה", home: "/", homeLabel: "שירותי שטח" },
  legal: { label: "מסמכים", line: "דוחות, תביעות, מכתבים וחוזים", home: "/legal/", homeLabel: LEGAL_HUB_LABEL },
};

const slide = (k: string, alt: string) => ({
  img1280: `/images/home/v2/slide-${k}-1280.webp`,
  img800: `/images/home/v2/slide-${k}-800.webp`,
  alt,
});

export const SLIDES: Record<World, HomeSlide[]> = {
  field: [
    // Lecture first (1.7, 24.12.2026): "על האספלט · מכירות שטח שבונות יחסים"
    { href: "/services/lectures/", title: "על האספלט · מכירות שטח שבונות יחסים", line: "לכל מי שעובד מול לקוחות.", cta: "מה יש בהרצאה", ...slide("lecture", "אולם הרצאות מלא, קהל מול מסך עם תמונת כביש") },
    // nav label + nav description
    { href: "/services/cv/", title: "קורות חיים שמתאימים למשרה", line: "בנייה מאפס או שדרוג מותאם למערכות גיוס ומעסיקים", cta: "לשירות קורות חיים", ...slide("cv", "ידיים מחזיקות קורות חיים מודפסים ליד כוס קפה על שולחן עץ") },
    // share headline + share sub
    { href: "/database/", title: "טריטוריה חדשה? הלקוחות כבר ברשימה", line: "מאגר עסקים B2B לפי אזור וענף", cta: "למאגר העסקים", ...slide("database", "טלפון עם ניווט על לוח המחוונים של רכב סוכן שטח בדרך ללקוח") },
    // nav label + nav description
    { href: "/services/right-timing/", title: "בצומת החלטות", line: "תזמון מהלכי קריירה ומעברי תפקיד", cta: "לשירות בצומת החלטות", ...slide("crossroads", "אדם עומד בפיצול דרכים כפרית בשעת שקיעה ושוקל לאן להמשיך") },
  ],
  legal: [
    // share headline + svc purpose
    { href: "/services/small-claim-filing/", title: "תביעה קטנה בקליק", line: "כלי לכתיבת כתב תביעה קטנה בעצמכם, והנחיות הגשה בנט המשפט.", cta: "להתחיל תביעה קטנה", ...slide("small-claims", "קלסרים פתוחים, מחשבון ומסמכים על שולחן עץ לקראת הגשת תביעה קטנה") },
    // nav label + nav description, hdr action
    { href: "/services/driver-shield/", title: "מגן נהג וערעורים", line: "ערעור על דוחות חניה, עירוניים ומשטרה", cta: "למגן נהג", ...slide("driver-shield", "מעטפה עם דוח על מושב הרכב") },
    // share headline + svc purpose
    { href: "/services/before-you-sign/", title: "בדיקת חוזה עבודה", line: "לראות לפני החתימה אם מה שכתוב בחוזה תואם למה שסוכם איתכם.", cta: "לבדיקת החוזה", ...slide("letters", "יד עם עט חותמת על חוזה מודפס") },
    // nav label + nav description, hdr action
    { href: "/goready/", title: "מגיעים מוכנים", line: "לכל דיון: מעלים חומרים, מקבלים מסמך מסודר לדיון", cta: "כניסה לשירות מגיעים מוכנים", ...slide("legal-desk", "שולחן עבודה ליד חלון עם מסמכים ומעטפה, לפני דיון") },
  ],
};

/** Every service, in one uniform grid. Titles/one-liners: hub first, then nav, then share cards. */
export const ALL_SERVICES: HomeService[] = [
  // ── שטח ──
  { world: "field", href: "/services/lectures/", title: "על האספלט · מכירות שטח שבונות יחסים", line: "מכירות שטח שבונות יחסים: איך אמון ושירות הופכים להזמנות.", image: H("lecture", "אולם הרצאות מלא מול מסך") },
  { world: "field", href: "/services/cv/", title: "קורות חיים", line: "שדרוג או בנייה מאפס לסוכני שטח, מנהלים וכל מקצוע.", image: H("cv", "ידיים מחזיקות קורות חיים מודפסים ליד כוס קפה") },
  { world: "field", href: "/services/right-timing/", title: "בצומת החלטות", line: "ניתוח מיקוד החלטה ותוכנית פעולה ל-14 יום.", image: S("crossroads", "אדם עומד בפיצול דרכים כפרית בשעת שקיעה") },
  { world: "field", href: "/database/", title: "מאגר עסקים B2B", line: "מאגר אסטרטגי לפי ענף וטריטוריה", image: S("database", "פנים רכב של סוכן שטח עם טאבלט ומחברת על המושב") },
  { world: "field", href: "/tools/interview-questions/", title: "שאלות לראיון סוכן שטח", line: "10 שאלות מפתח + 100 להכנה · חינם", image: S("interview", "ראיון עבודה במשרד מואר, מועמדת ומראיינת ליד שולחן עץ") },
  { world: "field", href: "/shetach/jobs/", title: "לוח משרות לסוכני שטח", line: "משרות שטח מכל הארץ, עם התאמת קורות חיים לכל משרה", image: H("warehouse", "שני אנשי מכירות משוחחים בפתח מחסן בשעת ערב") },
  { world: "field", href: "/tools/ats-check/", title: "בדיקת ATS חינם", line: "בדיקה מהירה של קובץ קורות החיים מול מערכות סינון.", image: S("resume", "קורות חיים מודפסים על שולחן עבודה ליד מחשב נייד") },
  { world: "field", href: "/services/executive-resume/", title: "קורות חיים לבכירים", line: "מיצוב מנהלים בכירים ומנהלי מכירות עם מדדים עסקיים.", image: H("candidate", "שיחת ראיון ליד שולחן בחדר תצוגה") },
  { world: "field", href: "/services/field-agent-calculator/", title: "מחשבון סוכן שטח", line: "בדיקת שכר, עמלות, רכב ותנאי שטח מול הצעת עבודה.", image: S("field-car", "תיק דוגמאות ומחברת הזמנות על המושב ברכב של סוכן שטח") },
  { world: "field", href: "/tools/onboarding-checklist/", title: "צ׳קליסט קליטת סוכן שטח", line: "סדר פעולות לקליטה מקצועית של סוכן חדש בארגון.", image: H("first-day", "סוכן שטח הולך לרכב בכביש כפרי בבוקר") },
  { world: "field", href: "/tools/new-client/", title: "טופס פתיחת לקוח בשטח", line: "עם חתימה דיגיטלית", image: S("new-client", "סוכן שטח ובעלת חנות חותמת על טאבלט ליד הדלפק") },
  { world: "field", href: "/documents/articles/", title: "כל מאמר ומאמר", line: "מאמר לבלוג לפי נישה", image: S("recording", "טלפון ומחברת פתוחה על שולחן כתיבה") },
  { world: "field", href: "/documents/proofreading/", title: "הגהה וליטוש ניסוחים", line: "שיפור בהירות, דיוק ומבנה לטקסט קיים לפני שליחה.", image: S("proofreading", "עמוד מודפס בעריכה עם עט, ליד ספל קפה") },
  { world: "field", href: "/blog/", title: "ידע ומאמרים מהשטח", line: "מדריכים מעשיים במכירות שטח, חוזים וניהול טריטוריה.", image: { src: "/images/blog/nano/coffee-break-field-day-blog-640.webp", alt: "הפסקת קפה באמצע יום עבודה בשטח" } },
  // ── legal services: shown only under /legal/ (Oded, 1.1.2027) ──
  { world: "legal", href: "/services/small-claim-filing/", title: "הגשת תביעה קטנה", line: "ניסוח טיוטת כתב תביעה מסודרת לפי סעיפים ונספחים.", image: S("small-claim", "מסמכים ותיקייה על שולחן לקראת הגשת תביעה קטנה") },
  { world: "legal", href: "/services/statement-of-defense/", title: "כתב הגנה בתביעה קטנה", line: "מענה מסודר ומנומק כנתבע בתוך חלון 30 הימים.", image: S("defense", "ידיים מחזיקות מכתב ומעטפה ליד שולחן") },
  { world: "legal", href: "/services/driver-shield/", title: "מגן נהג", line: "ערעור, המרה לאזהרה או בקשה להישפט בדוח תנועה וחניה.", image: S("parking", "דוח חניה מתחת למגב של רכב חונה ברחוב אבן") },
  { world: "legal", href: "/services/before-you-sign/", title: "לפני שחותמים", line: "בדיקת חוזה עבודה מול מה שסוכם — עמלות, רכב ואי-תחרות.", image: H("letters", "יד עם עט חותמת על חוזה מודפס") },
  { world: "legal", href: "/goready/", title: "מגיעים מוכנים", line: "סידור ראיות, ציר זמן ושאלות תרגול לקראת דיון או שימוע.", image: S("binder", "קלסר מסודר עם חוצצים ומסמכים מוכנים") },
  { world: "legal", href: "/documents/letters/demand/", title: "מכתבי התראה מסחריים", line: "דרישת תשלום והתראה לפני תביעה B2B", image: S("letter", "מעטפה פתוחה ומכתב מקופל על שולחן ליד משקפי קריאה") },
  { world: "legal", href: "/services/demand-letter-response/", title: "מענה למכתב התראה", line: "קיבלתם דרישת תשלום? מענה מסודר", image: H("legal-desk", "שולחן ליד חלון עם מסמכים ומעטפה") },
  { world: "legal", href: "/services/contract-construction/", title: "בניית חוזה עבודה", line: "הסכם עבודה מותאם לשטח עם נספח רכב", image: S("contract", "ידיים עם עט מעל חוזה מודפס על שולחן עץ") },
  { world: "legal", href: "/services/worsened-terms/", title: "הרעת תנאים", line: "מכתב דרישה מנומק לדיני עבודה", image: H("car-letter", "מעטפה על מושב רכב של עובד שטח") },
  { world: "legal", href: "/services/labor/", title: "עובד מול מעסיק", line: "התפטרות, דרישת שכר, שימוע והודעה לעובד", image: H("binders", "קלסרים ומחשבון על שולחן עבודה") },
  { world: "legal", href: "/services/deposit-recovery/", title: "השבת פיקדון שכירות", line: "מכתב דרישה מסודר להחזר ערבות ופיקדון בתום שכירות.", image: S("deposit", "מפתחות דירה על שיש ריק בדירה שפונתה") },
  { world: "legal", href: "/services/flight-compensation/", title: "פיצוי על טיסה", line: "בדיקה וניסוח פנייה לפיצוי על עיכוב או ביטול טיסה.", image: S("flight", "מזוודה ותיק ליד חלון בשדה התעופה") },
  { world: "legal", href: "/services/consumer/spam/", title: "פיצוי על הודעות ספאם", line: "עד 1,000 ₪ לכל הודעה", image: S("spam", "טלפון על משטח מטבח עם התראות על המסך") },
  { world: "legal", href: "/services/consumer/technician/", title: "פיצוי על איחור טכנאי", line: "עד 600 ₪ לפי חוק הגנת הצרכן", image: S("technician", "כניסה לדירה עם שעון קיר ודלת סגורה, בהמתנה לטכנאי") },
  { world: "legal", href: "/services/deal-cancellation/", title: "ביטול עסקה", line: "הודעת ביטול חוקית ומנומקת", image: S("returns", "קופסת מוצר סגורה, שקית קנייה וקבלה על שולחן") },
  { world: "legal", href: "/documents/", title: "כל מסמך ומסמך", line: "מכתבי דרישה, התראות, הסכמים ומסמכים לשימוש עצמי.", image: S("contract", "חוזה מודפס ועט על שולחן עבודה") },
  { world: "legal", href: "/tools/deadlines/", title: "מחשבון מועדים", line: "חישוב מועדי הגשה, תגובה וערעור לפי ימי עבודה ופגרות.", image: S("calendar", "לוח שנה שולחני ותיקיות מסמכים מסודרות") },
  { world: "legal", href: "/tools/debt-calculator/", title: "מחשבון חוב", line: "ומכתב דרישה לתשלום", image: S("invoices", "מחשבון, חשבוניות וקפה על שולחן עבודה") },
  { world: "legal", href: "/tools/evidence-index/", title: "רשימת נספחים ממוספרת", line: "מוכנה להדפסה · חינם", image: S("binder", "קלסר עם חוצצים ומסמכים ממוספרים") },
];

/** The large "top services" cards of each world (hrefs from ALL_SERVICES). */
export const TOP_SERVICE_HREFS: Record<World, string[]> = {
  field: ["/tools/ats-check/", "/shetach/jobs/", "/services/field-agent-calculator/", "/tools/interview-questions/"],
  legal: ["/services/statement-of-defense/", "/documents/letters/demand/", "/services/deposit-recovery/", "/services/flight-compensation/"],
};

export const topServices = (world: World): HomeService[] =>
  TOP_SERVICE_HREFS[world].map((href) => {
    const s = ALL_SERVICES.find((x) => x.href === href);
    if (!s) throw new Error(`home-v2: unknown top service ${href}`);
    return s;
  });

/**
 * Legal top stories: real legal posts from the blog (rights, contracts, commissions, compensation).
 * Entry ids (file names). The first is the big story.
 */
export const LEGAL_STORY_IDS = [
  "field-sales-employment-contract-clauses",
  "the-3000-shekel-trap",
  "spam-lawsuit-compensation-guide",
  "2026-07-30-blog-post_30",
  "how-to-file-small-claim-israel-guide",
];

/** Blog topics that make a post "legal" (closed list in src/lib/blog-topics.ts). */
export const LEGAL_TOPICS = ["משפטי וזכויות", "גבייה ואשראי"];
/** Topics that are neither field sales nor legal (ceramics/tiles trainings). */
export const OFF_TOPICS = ["אריחי פורצלן וקרמיקה", "עיצוב ואדריכלות", "מדריכים טכניים"];
/** Field stories must carry at least one of these topics. */
export const FIELD_TOPICS = ["טכניקות מכירה", "ניהול סוכנים", "סיפורים מהשטח", "אמון ושירות ללקוח", "התנגדויות", "מעגלי סוכנים", "גיוס וראיונות"];
