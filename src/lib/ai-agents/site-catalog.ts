import { dropMatch } from "../match-visibility.ts";
import {
  contractIntent,
  isExcluded,
  matchCatalog as matchIn,
  triage,
  type Audience,
  type CatalogEntry,
  type FixedConfig,
  type TriageResult,
} from "./catalog-match.ts";
import { PRICES } from "../../config/prices.ts";
import { verifiedFactText } from "../legal-facts.ts";
import { SMALL_CLAIMS_CEILING_ILS } from "../small-claims-ceiling.ts";
import { isHiddenRoute, normalizeHref, visibleSources } from "./service-sources.ts";

/**
 * One catalog for the site assistant (server AI dispatcher + browser
 * fallback): every service it may send someone to, who it is for, why, and
 * the words people actually type. The list of services comes from the site's
 * own data (service-sources.ts); ROUTING below only adds who each one is for
 * and the words people use. A paused / MATCH / flag-hidden page is never offered.
 */

export type { Audience, CatalogEntry, TriageResult };
export { contractIntent, isExcluded };

interface RoutingRow {
  /** Link of the service (as in the site's menus / cards). */
  href: string;
  category: string;
  audience: Audience;
  keywords: string[];
  /** Existing wording kept as is; otherwise the source's own title / text is used. */
  name?: string;
  why?: string;
  /** A real page that is in no menu or card list. */
  standalone?: boolean;
}

const ROUTING: RoutingRow[] = [
  // ⚖️ legal
  { category: "driver_shield", audience: "legal", name: "מגן נהג", href: "/services/driver-shield/", why: "דוח תנועה או חניה: בודקים את הדוח, רואים כמה זמן נשאר, ומנסחים בקשת ביטול או המרה באזהרה.", keywords: ["דוח", "דו\"ח", "קנס", "חניה", "חנייה", "משטרה", "תנועה", "תעבורה", "נקודות", "מצלמה", "מהירות", "רמזור", "שלילה", "פסילה", "המרה באזהרה", "אזהרה", "ערעור חניה", "דוח עירייה", "מפנ\"א", "התיישנות דוח"] },
  { category: "small_claims", audience: "legal", name: "תביעה קטנה", href: "/services/small-claim-filing/", why: `מישהו חייב לכם כסף (עד ${SMALL_CLAIMS_CEILING_ILS.toLocaleString("he-IL")} ₪): מקבלים טיוטת כתב תביעה וספר נספחים מוכן להגשה בנט המשפט.`, keywords: ["תביעה קטנה", "לתבוע", "חייב לי", "חייבים לי", "לא החזיר", "לא סיפק", "החזר כספי", "ספק", "מוסך", "קבלן", "שיפוצניק", "הובלה", "מוביל", "נט המשפט", "נזק"] },
  { category: "statement_of_defense", audience: "legal", name: "כתב הגנה", href: "/services/statement-of-defense/", why: "תבעו אתכם בתביעה קטנה: מקבלים טיוטת כתב הגנה ותזכורת ללוח הזמנים.", keywords: ["תבעו אותי", "תבעו", "נתבעתי", "נגדי", "כתב הגנה", "קיבלתי תביעה", "תביעה נגדי", "להתגונן"] },
  { category: "contracts", audience: "legal", name: "בדיקת חוזה עבודה לפני חתימה", href: "/services/before-you-sign/", why: "קיבלתם חוזה עבודה או סוכנות: בודקים אותו מול מה שסוכם, עמלות, רכב ודיני העבודה לפני שחותמים.", keywords: ["חוזה עבודה", "הסכם עבודה", "הסכם העסקה", "חוזה סוכן", "לפני שחותמים", "סעיף אי תחרות", "אי תחרות", "תנאי העסקה", "בדיקת חוזה", "בדיקת חוזה עבודה"] },
  { category: "residential_lease", audience: "legal", name: "חוזה שכירות דירה למגורים", href: "/documents/agreements/lease/", why: "הסכם שכירות דירה בלתי מוגנת: מגן על זכויות השוכר והמשכיר לפי חוק שכירות הוגנת.", keywords: ["חוזה שכירות", "הסכם שכירות", "שכירות דירה", "חוזה דירה", "להשכיר דירה", "לשכור דירה", "משכיר דירה", "שוכר דירה", "שכירות בלתי מוגנת", "שכירות"] },
  { category: "wages_labor", audience: "legal", name: "זכויות מול המעסיק / דרישת שכר", href: "/services/employer-claim/", standalone: true, why: "לא שילמו שכר או עמלות, או שהורעו התנאים: בונים דרישת שכר וריכוז מסמכים מסודר מול המעסיק.", keywords: ["לא שילם", "לא שולמו", "עמלות לא שולמו", "לא שילמו עמלות", "אי תשלום עמלות", "אי תשלום שכר", "עמלות", "שכר", "משכורת", "פיטורים", "פוטרתי", "שימוע", "פנסיה", "פיצויים", "הלנת"] },
  { category: "goready", audience: "legal", name: "מגיעים מוכנים — הכנה לדיון", href: "/goready/", why: "דיון או שימוע באופק: מסדרים את הטענות והמסמכים ומתרגלים את השאלות, כדי להגיע רגועים יותר.", keywords: ["דיון", "ראיות", "הצלבה", "חשבוניות", "עו\"ד", "עורך דין", "בית משפט", "שימוע", "לחוץ", "פחד", "מסמכים"] },
  { category: "demand_letter", audience: "legal", name: "מכתב התראה", href: "/documents/letters/demand/", why: "לפני שתובעים — מכתב התראה רשמי לחייב שלא עומד בהסכם.", keywords: ["מכתב התראה", "התראה לפני", "דרישת תשלום", "חוב של לקוח", "לקוח לא משלם"] },
  { category: "deposit_recovery", audience: "legal", name: "השבת פיקדון", href: "/services/deposit-recovery/", why: "המשכיר או המעסיק לא מחזיר פיקדון: מכתב דרישה מסודר להשבה.", keywords: ["פיקדון", "ערבות", "החזרת פיקדון", "משכיר לא מחזיר", "בעל הבית"] },
  { category: "worsened_terms", audience: "legal", href: "/services/worsened-terms/", keywords: ["הרעת תנאים", "הורעו", "הורידו לי", "קיצצו לי", "שינו לי את התנאים"] },
  { category: "deal_cancellation", audience: "legal", href: "/services/deal-cancellation/", keywords: ["ביטול עסקה", "לבטל עסקה", "לבטל הזמנה", "לבטל מנוי", "ביטול רכישה"] },
  { category: "labor_letters", audience: "legal", href: "/services/labor/", keywords: ["מכתב התפטרות", "להתפטר", "התפטרות", "הודעה על תנאי עבודה", "זימון לשימוע", "דרישת שכר"] },
  { category: "demand_letter_response", audience: "legal", href: "/services/demand-letter-response/", keywords: ["קיבלתי מכתב התראה", "קיבלתי מכתב דרישה", "לענות למכתב", "מענה למכתב"] },
  { category: "flight_compensation", audience: "legal", href: "/services/flight-compensation/", keywords: ["טיסה", "הטיסה בוטלה", "עיכוב טיסה", "חוק שירותי תעופה", "חברת תעופה"] },
  { category: "spam", audience: "legal", href: "/services/consumer/spam/", keywords: ["ספאם", "הודעות פרסומת", "דבר פרסומת", "סמס פרסומי"] },
  { category: "technician", audience: "legal", href: "/services/consumer/technician/", keywords: ["טכנאי", "איחור טכנאי", "טכנאי לא הגיע", "חלון זמן"] },
  { category: "contract_construction", audience: "legal", href: "/services/contract-construction/", keywords: ["בניית חוזה עבודה", "הקמת חוזה עבודה"] },
  { category: "employee_contract", audience: "legal", href: "/services/contract-construction/?requestedBy=employee", keywords: ["להכין חוזה עבודה", "לנסח חוזה עבודה", "חוזה עבודה חדש"] },
  { category: "evidence_transcript", audience: "legal", href: "/services/evidence-transcript/", standalone: true,
    // TODO: תוכן ממתין לאישור עודד — the page is hidden (EVIDENCE_TRANSCRIPT_LIVE=false); this wording is never shown while the flag is off.
    name: "תמליל הקלטה", why: "תמליל ממוספר של הקלטה, לשימוש כראיה.", keywords: ["תמליל", "תמלול", "הקלטה"] },

  // 📂 documents ("כל מסמך ומסמך")
  { category: "documents", audience: "legal", name: "קטלוג מסמכים ותבניות", href: "/documents/", why: "צריכים מסמך אחר: מכתב, בקשה או טיוטת הסכם, לפי נושא.", keywords: ["תבנית", "טופס"] },
  { category: "doc_mou", audience: "legal", href: "/documents/agreements/mou/", keywords: ["זיכרון דברים", "זכרון דברים", "מזכר הבנות", "mou"] },
  { category: "doc_nda", audience: "legal", href: "/documents/agreements/nda/", keywords: ["הסכם סודיות", "סודיות", "nda", "אי גילוי"] },
  { category: "doc_power_of_attorney", audience: "legal", href: "/documents/agreements/power-of-attorney/", keywords: ["ייפוי כוח", "יפוי כוח", "מיופה כוח"] },
  { category: "doc_undertaking", audience: "legal", href: "/documents/agreements/undertaking/", keywords: ["כתב התחייבות", "התחייבות להחזר חוב", "התחייבות לקוח", "התחייבות ספק"] },
  { category: "doc_independent_contractor", audience: "legal", href: "/documents/agreements/independent-contractor/", keywords: ["קבלן עצמאי", "נותן שירות", "סוכן עצמאי", "הסכם פרילנסר"] },
  { category: "doc_vaad_committee", audience: "legal", href: "/documents/agreements/vaad-bayit-committee/", keywords: ["פרוטוקול ועד בית", "בחירת ועד בית", "אסיפת דיירים"] },
  { category: "doc_vaad_bank", audience: "legal", href: "/documents/agreements/vaad-bayit-bank/", keywords: ["חשבון בנק ועד בית", "מורשי חתימה ועד בית", "פתיחת חשבון לוועד"] },
  { category: "doc_guarantee", audience: "legal", href: "/documents/agreements/guarantee/", keywords: ["כתב ערבות", "ערב לחוב", "ערב לשכירות", "ערבות אישית"] },
  { category: "doc_demand", audience: "legal", href: "/documents/letters/demand/", keywords: ["דרישת חוב", "גביית חוב", "מכתב דרישה"] },
  { category: "doc_hearing", audience: "employer", href: "/documents/letters/hearing/", keywords: ["זימון לשימוע", "לזמן לשימוע", "מכתב שימוע"] },
  { category: "doc_termination", audience: "legal", href: "/documents/letters/termination/", keywords: ["מכתב פיטורין", "מכתב פיטורים", "מכתב התפטרות", "הודעת התפטרות", "לפטר עובד"] },
  { category: "doc_conditions", audience: "employer", href: "/documents/letters/conditions/", keywords: ["הודעה על תנאי עבודה", "הודעה לעובד", "תנאי עבודה"] },
  { category: "doc_proofread", audience: "legal", href: "/documents/proofreading/", keywords: ["הגהה", "ליטוש", "שגיאות כתיב", "לתקן ניסוח", "לשפר ניסוח"] },
  { category: "doc_article", audience: "legal", href: "/documents/articles/", keywords: ["מאמר", "בלוג", "פוסט לבלוג", "תוכן לאתר"] },

  // 🎯 field agents
  { category: "cv_polish", audience: "agent", name: "קורות חיים לסוכני שטח", href: "/services/cv/", why: "קורות חיים שמראים מיד מה עשיתם בשטח — טריטוריה, נקודות, יעדים — ועוברים מערכות סינון.", keywords: ["קורות חיים", "קו\"ח", "cv", "רזומה", "ats"] },
  { category: "cv_executive", audience: "agent", name: "קורות חיים לבכירים", href: "/services/executive-resume/", standalone: true, why: "מנהלי מכירות ומנהלי אזור: קורות חיים שנבנים סביב היקף הניהול, הצוות והסכמי הסחר.", keywords: ["מנהל מכירות", "מנהל אזור", "בכיר", "סמנכ\"ל", "ניהול צוות"] },
  { category: "ats_check", audience: "agent", href: "/tools/ats-check/", keywords: ["בדיקת קורות חיים", "בדיקת ats", "מערכות סינון", "עוברים סינון"] },
  { category: "shetach_jobs", audience: "agent", name: "לוח משרות לסוכני שטח", href: "/shetach/jobs/", standalone: true, why: "משרות שטח מכל הארץ לסוכנים, מנהלי אזור ומנהלי תיקי לקוחות — עם התאמת קורות חיים לכל משרה.", keywords: ["לוח משרות", "משרות שטח", "משרות לסוכני שטח", "מודעות דרושים", "מנהל אזור"] },
  { category: "match_candidate", audience: "agent", name: "MATCH — משרות שטח (חינם)", href: "/services/match-candidate/", standalone: true, why: "מחפשים עבודה בדיסקרטיות: נכנסים למאגר בחינם, והשם נשאר חסוי עד שתאשרו.", keywords: ["מחפש עבודה", "עבודה חדשה", "משרה", "להחליף עבודה", "דרושים", "הצעת עבודה"] },
  { category: "right_timing", audience: "agent", name: "בצומת החלטות", href: "/services/right-timing/", why: "עומדים בצומת דרכים — מעבר עבודה, עסקה או החלטה חשובה: דוח אישי שמחבר ניתוח מעשי עם מפת לידה וחלונות זמן.", keywords: ["מתי", "עיתוי", "בצומת החלטות", "צומת דרכים", "מתלבט", "החלטה קשה", "לחתום או לחכות", "מפת לידה", "חלונות זמן", "מזל", "אסטרולוגיה", "להתפטר", "לעזוב"] },
  { category: "field_calculator", audience: "agent", name: "מחשבון שכר ותנאי שטח (חינם)", href: "/services/field-agent-calculator/", why: "לפני שחותמים על חבילה: רואים כמה באמת נשאר ביד אחרי בסיס, עמלות ושווי רכב.", keywords: ["כמה נשאר", "נטו", "שווי שימוש", "חבילת שכר", "בסיס ועמלות", "רכב צמוד", "מחשבון"] },
  // Paused: filtered out while the route is paused (isPausedRoute).
  { category: "interview_prep", audience: "agent", name: "הכנה לראיון עבודה", href: "/services/interview-prep/", why: "יש ראיון במכירות שטח: מתרגלים את השאלות על יעדים, טריטוריה ולקוח שאמר לא.", keywords: ["ראיון", "ראיון עבודה", "הכנה לראיון", "שאלות בראיון"] },
  { category: "b2b_database_agent", audience: "agent", name: "מאגר לקוחות B2B", href: "/database/", why: "טריטוריה חדשה או סוכן חדש בשטח: אלפי עסקים, חנויות ומפעלים לפי אזור וענף — זמינים בקליק.", keywords: ["לקוחות חדשים", "לידים", "רשימת עסקים", "רשימת חנויות", "רשימת לקוחות", "מאגר לקוחות", "לקוחות באזור", "מאגר", "טריטוריה", "טריטוריה חדשה", "סוכן חדש", "נקודות מכירה", "טמבוריות", "מפעלים", "לקוחות פוטנציאליים"] },

  // 💼 employers
  { category: "match_employer", audience: "employer", name: "MATCH — גיוס סוכן שטח (חינם)", href: "/services/match-employer/", standalone: true, why: "מחפשים סוכן שטח: מפרסמים משרה בחינם ומקבלים התאמות מהמאגר לפי אזור וענף.", keywords: ["מחפש סוכן", "לגייס", "גיוס", "דרוש סוכן", "משרת שטח", "סוכן חדש"] },
  { category: "employer_contract", audience: "employer", name: "חוזה לסוכן החדש", href: "/services/contract-construction/?requestedBy=employer", why: "מחתימים סוכן חדש: טיוטת חוזה שטח שנבדקה מול דיני העבודה.", keywords: ["להחתים", "חוזה לסוכן", "חוזה העסקה", "הסכם העסקה"] },
  { category: "b2b_database_employer", audience: "employer", name: "מאגר B2B לעסקים", href: "/database/", why: "מיפוי עסקים ונקודות מכירה בטריטוריה — לתכנון מערך השטח.", keywords: ["מיפוי", "טריטוריות", "נקודות מכירה", "מאגר עסקים"] },
  { category: "lectures", audience: "employer", name: "הרצאה לצוות מכירות שטח", href: "/services/lectures/", why: "רוצים לחזק את הצוות: הרצאה על מה שקורה באמת בקו השטח.", keywords: ["הרצאה", "כנס", "ישיבת צוות", "הדרכה לצוות"] },
  { category: "business_website", audience: "employer", name: "אתר תדמית לעסק", href: "/services/business-website/", standalone: true, why: "אתר תדמית ברמה קולנועית לעסק קטן או עצמאי ב-1,199 ₪ מחיר סופי (ב-3 פעימות, ללא מנוי חודשי), כולל שנתיים דומיין ואחסון בבעלות מלאה.", keywords: ["אתר תדמית", "בניית אתר", "אתר לעסק", "להקים אתר", "אתרי תדמית", "דומיין לעסק"] },
];

/** Visible source links that no ROUTING row covers (the coverage test must find none). */
export function uncoveredSources(): string[] {
  const covered = new Set(ROUTING.map((r) => normalizeHref(r.href)));
  return visibleSources()
    .map((s) => s.href)
    .filter((h) => !covered.has(h));
}

function buildCatalog(): CatalogEntry[] {
  const sources = new Map(visibleSources().map((s) => [s.href, s]));
  const out: CatalogEntry[] = [];
  for (const row of ROUTING) {
    const url = normalizeHref(row.href);
    if (isHiddenRoute(url)) continue;
    const src = sources.get(url);
    if (!src && !row.standalone) continue;
    const name = row.name ?? src?.title;
    const why = row.why ?? (src?.text || src?.title);
    if (!name || !why) continue;
    out.push({ category: row.category, audience: row.audience, name, url, why, keywords: row.keywords });
  }
  return out;
}

export const SITE_CATALOG: CatalogEntry[] = buildCatalog();

export const DEFAULT_ROUTE_BY_AUDIENCE: Record<Audience, string> = {
  legal: "/services/legal-tech/",
  agent: "/services/",
  employer: "/services/#employers",
};

/** Best catalog entry by keyword hits; an audience hint breaks ties and filters. */
export function matchCatalog(text: string, audience?: Audience | null): CatalogEntry | null {
  return matchIn(text, audience, SITE_CATALOG);
}

/** Match, one clarifying question's options, or nothing. */
/** Price and verified legal rule for the assistant's fixed answers (server and widget use the same values). */
export const FIXED_CONFIG: FixedConfig = {
  cvPriceIls: PRICES.cv_polish,
  lawyerRuleText: verifiedFactText("small-claims-representation-s63"),
};

export function triageCatalog(text: string, audience?: Audience | null): TriageResult {
  return triage(text, audience, SITE_CATALOG, FIXED_CONFIG);
}

export function catalogEntry(category: string): CatalogEntry | undefined {
  return SITE_CATALOG.find((e) => e.category === category);
}

/** The minimal copy the browser needs (serialised into the page as JSON). */
export function assistantCatalog(): CatalogEntry[] {
  return SITE_CATALOG.map(({ category, audience, name, url, why, keywords }) => ({ category, audience, name, url, why, keywords }));
}

// MATCH hidden until relaunch (src/lib/match-visibility.ts).
dropMatch(SITE_CATALOG, (e) => [e.url, e.name]);
