/**
 * Contextual Next-Step Engine (site-wide).
 *
 * One map for the whole site: every service / tool page normalizes to a CanonicalServiceId,
 * and every id carries exactly two "natural next step" recommendations, each with a one-line
 * reason. Used by NextStepBanner.astro (service pages + post-payment success), by the SSR
 * order / delivery pages, by the blog "כלי עבודה משלים" block, and by the client-side
 * "מומלץ להמשך התהליך" badges (homepage cards + services menu).
 *
 * Privacy: the browser keeps only canonical service ids in localStorage. No personal data.
 */

import { worldForHref } from "../config/site-areas.ts";
import { interviewPrepOfferAllowed } from "../lib/interview-prep-availability.ts";

export type ServiceTrackCategory = "cv" | "legal" | "business";

export type CanonicalServiceId =
  | "cv"
  | "ats_check"
  | "cv_executive"
  | "interview"
  | "jobs"
  | "database"
  | "right_timing"
  | "field_calc"
  | "driver_shield"
  | "small_claims"
  | "goready"
  | "demand_letters"
  | "contracts"
  | "labor"
  | "deadlines"
  | "employers"
  | "documents"
  | "knowledge";

export interface ServiceInfo {
  title: string;
  href: string;
  ctaLabel: string;
  category: ServiceTrackCategory;
}

export interface ServiceRecommendation extends ServiceInfo {
  targetId: CanonicalServiceId;
  /** One sentence: why this is relevant right now. */
  reason: string;
}

export const COMPLETED_SERVICES_STORAGE_KEY = "alh_completed_services";
export const RECOMMENDED_BADGE_LABEL = "מומלץ להמשך התהליך";
export const NEXT_STEP_BANNER_HEADING = "הצעד הבא בתהליך שלך:";
export const ARTICLE_TOOL_HEADING = "כלי עבודה משלים לנושא זה";

export const SERVICE_INFO: Record<CanonicalServiceId, ServiceInfo> = {
  cv: { title: "שדרוג קורות חיים", href: "/services/cv/", ctaLabel: "לשדרוג קורות חיים ←", category: "cv" },
  ats_check: { title: "בדיקת קורות חיים חינם (ATS)", href: "/tools/ats-check/", ctaLabel: "לבדיקת ATS חינם ←", category: "cv" },
  cv_executive: { title: "קורות חיים לבכירים", href: "/services/executive-resume/", ctaLabel: "למסלול בכירים ←", category: "cv" },
  interview: { title: "הכנה לראיון עבודה", href: "/services/interview-prep/", ctaLabel: "להכנה לראיון ←", category: "cv" },
  jobs: { title: "משרות לסוכני שטח", href: "/shetach/jobs/", ctaLabel: "למשרות ←", category: "business" },
  database: { title: "מאגר לקוחות B2B", href: "/database/", ctaLabel: "למאגר לקוחות B2B ←", category: "business" },
  right_timing: { title: "בצומת החלטות", href: "/services/right-timing/", ctaLabel: "לבדיקת בצומת החלטות ←", category: "business" },
  field_calc: { title: "מחשבון סוכן שטח", href: "/services/field-agent-calculator/", ctaLabel: "למחשבון ←", category: "business" },
  driver_shield: { title: "מגן נהג וערעורים", href: "/services/driver-shield/", ctaLabel: "למגן נהג וערעורים ←", category: "legal" },
  small_claims: { title: "תביעה קטנה", href: "/services/small-claim-filing/", ctaLabel: "לעריכת תביעה קטנה ←", category: "legal" },
  goready: { title: "מגיעים מוכנים", href: "/goready/", ctaLabel: "לשירות מגיעים מוכנים ←", category: "legal" },
  demand_letters: { title: "מכתבי דרישה והתראה", href: "/documents/letters/demand/", ctaLabel: "למכתבי דרישה ←", category: "legal" },
  contracts: { title: "בדיקת חוזה לפני חתימה", href: "/services/before-you-sign/", ctaLabel: "לבדיקת חוזה ←", category: "legal" },
  labor: { title: "מסמכי עבודה וזכויות עובדים", href: "/services/labor/", ctaLabel: "למסמכי עבודה ←", category: "legal" },
  deadlines: { title: "מחשבון מועדים", href: "/tools/deadlines/", ctaLabel: "למחשבון המועדים ←", category: "legal" },
  employers: { title: "שירותים למעסיקים", href: "/services/#employers", ctaLabel: "לשירותי מעסיקים ←", category: "business" },
  documents: { title: "מסמכים ותבניות", href: "/documents/", ctaLabel: "למרכז המסמכים ←", category: "legal" },
  knowledge: { title: "מרכז הידע", href: "/blog/", ctaLabel: "למרכז הידע ←", category: "business" },
};

/** `ctaLabel` overrides the target's default button text for this one source (17.12.2026: traffic path). */
type RecSpec = { targetId: CanonicalServiceId; reason: string; ctaLabel?: string };

const RECS: Record<CanonicalServiceId, RecSpec[]> = {
  cv: [
    { targetId: "ats_check", reason: "בדיקה מהירה חינם בדפדפן האם מערכות הסינון (ATS) קוראות את הקובץ שלכם." },
    { targetId: "cv_executive", reason: "למנהלי מכירות ובכירים: מסלול ייעודי עם דגש על P&L, ניהול צוותים ומדדים עסקיים." },
    { targetId: "right_timing", reason: "מתלבטים אם לעבור תפקיד עכשיו? מיקוד החלטה ותוכנית פעולה ל־14 יום." },
    { targetId: "jobs", reason: "משרות שטח חדשות מכל הארץ, עם התאמת קורות החיים למשרה." },
  ],
  jobs: [
    { targetId: "cv", reason: "מתאימים את קורות החיים למשרת השטח לפני שמגישים." },
    { targetId: "interview", reason: "מתכוננים לשאלות שמנהלי מכירות שואלים בראיון." },
    { targetId: "field_calc", reason: "מחשבים שכר, עמלות ורכב לפני שחותמים." },
  ],
  ats_check: [
    { targetId: "cv", reason: "מצאתם פערים ב-ATS? אפשר לשדרג או לכתוב קורות חיים מותאמים למשרה." },
    { targetId: "cv_executive", reason: "למנהלים ובכירים: ניסוח ממוקד הישגים מסחריים והתאמת ATS." },
  ],
  cv_executive: [
    { targetId: "ats_check", reason: "בדיקה חינם בדפדפן לוודא שמערכות הסינון קוראות את קורות החיים בצורה נקייה." },
    { targetId: "cv", reason: "מסלול כתיבה ושדרוג קורות חיים לכל מקצוע ולסוכני שטח." },
  ],
  interview: [
    { targetId: "cv", reason: "קורות חיים מחודדים הם הבסיס לכל שאלה שתישאלו בראיון." },
    { targetId: "right_timing", reason: "לפני שמקבלים הצעה, כדאי לבדוק אם זה העיתוי הנכון למעבר ולמו״מ." },
  ],
  database: [
    { targetId: "cv", reason: "כשפונים ללקוחות ולמעסיקים חדשים, קורות חיים מותאמי ATS פותחים את הדלת." },
    { targetId: "knowledge", reason: "מדריכים מעשיים מהשטח לפתיחת לקוחות, תמחור וניהול טריטוריה." },
  ],
  right_timing: [
    { targetId: "cv", reason: "אחרי שהוחלט על הצעד, קורות חיים מותאמים הם הכלי הראשון לביצוע." },
    { targetId: "database", reason: "למי שהחליט לצאת לשטח: מיפוי נקודות מכירה ולקוחות חדשים." },
  ],
  field_calc: [
    { targetId: "database", reason: "אחרי שחישבתם את הכדאיות, המאגר מראה איפה נמצאים הלקוחות בטריטוריה." },
    { targetId: "contracts", reason: "לפני שחותמים על תנאי עמלות ורכב, כדאי לעבור על החוזה." },
  ],
  driver_shield: [
    { targetId: "goready", reason: "למי שמבקש להישפט וצריך להתכונן לדיון בבית המשפט לתעבורה.", ctaLabel: "לדיון מגיעים מוכנים ←" },
    { targetId: "deadlines", reason: "לוודא שהבקשה מוגשת בתוך המועד הקבוע בחוק." },
  ],
  small_claims: [
    { targetId: "goready", reason: "לתרגול וסימולציה לקראת הדיון בבית המשפט." },
    { targetId: "deadlines", reason: "לבדוק את המועדים להגשה, לכתב הגנה ולתגובה." },
  ],
  goready: [
    { targetId: "small_claims", reason: "למי שעדיין לא סידר את כתב הטענות והנספחים." },
    { targetId: "deadlines", reason: "לוודא שאף מועד בהליך לא מתפספס לפני הדיון." },
  ],
  demand_letters: [
    { targetId: "small_claims", reason: "אם המכתב לא נענה, הצעד הבא הוא כתב תביעה קטנה מסודר." },
    { targetId: "deadlines", reason: "לחשב עד מתי לחכות לתשובה ומתי להגיש." },
  ],
  contracts: [
    { targetId: "labor", reason: "אם התנאים כבר הורעו או לא שולמו, מסמכי העבודה מסדרים את הדרישה." },
    { targetId: "demand_letters", reason: "כשהצד השני לא עומד בהסכם, מכתב דרישה מסודר הוא הצעד הראשון." },
    { targetId: "right_timing", reason: "עומדים לפני חתימה או שינוי תפקיד? סידור החלופות והתזמון הנכון למהלך." },
  ],
  labor: [
    { targetId: "goready", reason: "לקראת שימוע או בירור: סידור ראיות וציר זמן לפני הפגישה." },
    { targetId: "contracts", reason: "לבדוק מה בדיוק נחתם לפני שמגישים דרישה או מתפטרים." },
    { targetId: "right_timing", reason: "שוקלים התפטרות או שינוי בתנאי ההעסקה? השוואת אפשרויות ותוכנית ל־14 יום." },
  ],
  deadlines: [
    { targetId: "small_claims", reason: "אחרי שהמועד ברור, אפשר לסדר את כתב התביעה או ההגנה." },
    { targetId: "demand_letters", reason: "לשלוח התראה מסודרת לפני שהמועד מתקרב." },
  ],
  employers: [
    { targetId: "database", reason: "לאיתור לקוחות ונקודות מכירה לצוות השטח החדש." },
    { targetId: "contracts", reason: "לבדוק את חוזה ההעסקה לפני שהעובד מתחיל." },
  ],
  documents: [
    { targetId: "demand_letters", reason: "רוב הסכסוכים מתחילים במכתב דרישה ברור וממוספר." },
    { targetId: "small_claims", reason: "כשאין מענה למכתב, תביעה קטנה היא ההמשך הטבעי." },
  ],
  knowledge: [
    { targetId: "cv", reason: "להפוך את מה שלמדתם לקורות חיים שעוברים סינון ATS." },
    { targetId: "database", reason: "7,425 נקודות מכירה וקניינים לכניסה מהירה לשטח." },
  ],
};

function resolve(spec: RecSpec): ServiceRecommendation {
  return { targetId: spec.targetId, reason: spec.reason, ...SERVICE_INFO[spec.targetId], ...(spec.ctaLabel ? { ctaLabel: spec.ctaLabel } : {}) };
}

/** A target that is switched off (e.g. interview prep) is never recommended. */
const offerable = (id: CanonicalServiceId) => interviewPrepOfferAllowed(SERVICE_INFO[id].href);

export const SERVICE_RECOMMENDATIONS: Record<CanonicalServiceId, ServiceRecommendation[]> = Object.fromEntries(
  (Object.keys(RECS) as CanonicalServiceId[]).map((id) => [id, RECS[id].filter((s) => offerable(s.targetId)).map(resolve)]),
) as Record<CanonicalServiceId, ServiceRecommendation[]>;

/** Ordered: the first matching rule wins (specific paths before broad ones). */
const RULES: [CanonicalServiceId, RegExp][] = [
  ["ats_check", /^ats_check$|\/tools\/(ats-check|resume-builder)(\/|$)/],
  ["cv", /^(cv|cv_polish|cv_executive|cv_custom|cv_custom_bilingual|cv_senior)$|\/services\/(cv|cv-polish|cv-senior|cv-custom|executive-resume)(\/|$)|\/cv-polish\/|\/cv-custom\/|קורות חיים/],
  ["interview", /^interview(_prep)?$|\/services\/interview-prep|\/tools\/interview-questions|ראיון עבודה/],
  ["labor", /^(labor|labor_claim|employer_claim|worsened_terms)$|\/services\/(labor|labor-claim|employer-claim|tviat-maavid|worsened-terms)(\/|$)|\/documents\/letters\/(hearing|termination|conditions)(\/|$)|זכויות עובדים/],
  ["driver_shield", /^(driver_shield|driver_nomination|fine_transfer|report_transfer)$|driver-shield|driver-nomination|driver-report|fine-transfer|report-transfer|traffic-report|מגן נהג/],
  ["small_claims", /^(small_claims|small_claim_filing|statement_of_defense)$|small-claim|statement-of-defense|תביעה קטנה|כתב הגנה/],
  ["goready", /^(goready|employer_claim_prep)$|goready|evidence-index|evidence-transcript/],
  ["demand_letters", /^(demand_letters|deposit_recovery|deal_cancellation|flight_compensation)$|\/documents\/letters\/demand(\/|$)|demand-letter|deposit-recovery|deal-cancellation|flight-compensation|legal-demand|\/services\/consumer\/|\/services\/rent|\/tools\/debt-calculator|מכתב דרישה|פנייה מוקדמת/],
  ["contracts", /^(before_sign|contract_generation|contract_check|contract_review)$|before-you-sign|contract-|\/services\/legal-tech\/contract-check|\/documents\/agreements\/(nda|mou|lease)(\/|$)|בדיקת חוזה/],
  ["right_timing", /^right_timing$|right-timing|timing-analysis|בצומת החלטות/],
  ["field_calc", /^field_calc$|field-agent-calculator/],
  ["deadlines", /^deadlines$|\/tools\/deadlines|מחשבון מועדים/],
  ["employers", /^employers$|candidate-|\/services\/screening|\/services\/onboarding|onboarding-checklist|employer-circles|match-employer/],
  ["database", /^(database|database_access)$|\/database(\/|$)|\/b2b(\/|$)|\/tools\/new-client|match-candidate|מאגר/],
  ["documents", /^(documents|doc_document|doc_agreement|doc_proofread|doc_article(?:_[a-z]+)*)$|\/documents(\/|$)/],
  ["knowledge", /^(knowledge|blog)$|\/blog(\/|$)|מרכז הידע/],
];

function normalizePath(path: string): string {
  const clean = path.split(/[?#]/)[0].trim().toLowerCase();
  if (!clean) return "/";
  return clean.endsWith("/") ? clean : `${clean}/`;
}

/** Excludes any recommendation pointing at the current service or page path itself. */
export function filterSelfRecommendations(
  items: readonly ServiceRecommendation[],
  currentKey?: CanonicalServiceId | null,
  currentPathname?: string | null,
): ServiceRecommendation[] {
  const currentNorm = currentPathname ? normalizePath(currentPathname) : null;
  const pathKey = currentPathname ? normalizeServiceKey(currentPathname) : null;
  return items.filter((item) => {
    if (currentKey && item.targetId === currentKey) return false;
    if (pathKey && item.targetId === pathKey) return false;
    if (currentNorm && normalizePath(item.href) === currentNorm) return false;
    return true;
  });
}

/** Normalizes a payment serviceId, a URL path or a Hebrew service name into a CanonicalServiceId. */
export function normalizeServiceKey(input: string | null | undefined): CanonicalServiceId | null {
  if (!input) return null;
  const raw = String(input).trim().toLowerCase();
  if (!raw) return null;
  for (const [id, re] of RULES) if (re.test(raw)) return id;
  return null;
}

export function getRecommendationsForService(
  serviceOrPath: string | null | undefined,
  currentPathname?: string | null,
): ServiceRecommendation[] {
  const key = normalizeServiceKey(serviceOrPath);
  if (!key) return [];
  // A field service never offers a legal one (Oded, 1.1.2027); the legal services keep recommending each other.
  const list = worldForHref(currentPathname || SERVICE_INFO[key].href) === "field"
    ? SERVICE_RECOMMENDATIONS[key].filter((r) => worldForHref(r.href) === "field")
    : SERVICE_RECOMMENDATIONS[key];
  return filterSelfRecommendations(list, key, currentPathname);
}

/** Completed / visited ids (from localStorage) → ids to badge as "מומלץ להמשך התהליך". */
export function getRecommendedTargetIdsForCompleted(completedInputs: readonly string[]): CanonicalServiceId[] {
  const done = new Set<CanonicalServiceId>();
  for (const item of completedInputs) {
    const key = normalizeServiceKey(item);
    if (key) done.add(key);
  }
  const out = new Set<CanonicalServiceId>();
  for (const id of done) for (const rec of SERVICE_RECOMMENDATIONS[id]) if (!done.has(rec.targetId)) out.add(rec.targetId);
  return Array.from(out);
}

/** Plain id → [target ids] map for the small client script (no regex shipped to the browser). */
export function recommendationGraph(): Record<string, string[]> {
  return Object.fromEntries(
    (Object.keys(SERVICE_RECOMMENDATIONS) as CanonicalServiceId[]).map((id) => [id, SERVICE_RECOMMENDATIONS[id].map((r) => r.targetId)]),
  );
}

/** Pages that should not get the automatic banner (hubs, legal pages, Arabic pages). */
export function autoBannerServiceForPath(pathname: string): CanonicalServiceId | null {
  const p = pathname.toLowerCase();
  if (/^\/ar(\/|$)/.test(p)) return null;
  if (/^\/services\/?$|^\/services\/legal-tech\/?$/.test(p)) return null;
  // A switched-off service shows only its neutral notice, with no suggestions in its place.
  if (!interviewPrepOfferAllowed(p)) return null;
  if (!/^\/(services|tools|goready|database|b2b|documents|small-claims)(\/|$)/.test(p)) return null;
  return normalizeServiceKey(p);
}

const ARTICLE_RULES: [CanonicalServiceId[], RegExp][] = [
  [["driver_shield", "deadlines"], /דוח|תנועה|נהג|חניה|נקודות|רישיון/],
  [["small_claims", "goready"], /תביע|בית משפט|כתב הגנה|דיון|פסק דין/],
  [["demand_letters", "small_claims"], /חוב|גבייה|גביה|התראה|פיקדון|צרכנ|החזר/],
  [["labor", "goready"], /שימוע|פיטור|התפטר|שכר|זכויות עובד|פנסי|הלנת/],
  [["contracts", "labor"], /חוזה|הסכם|חתימה|תנאי העסקה|אי.?תחרות/],
  [["cv", "interview"], /קורות חיים|ראיון|גיוס|השמה|מגייס|ATS/i],
  [["database", "cv"], /מכירות שטח|סוכני שטח|סוכן שטח|לקוחות|B2B|קניינ|טריטורי|נקודות מכירה|מכירה/i],
  [["right_timing", "cv"], /החלטה|עיתוי|תזמון|מעבר|קריירה/],
];

/** Blog → practical tools for the article's topic (title + labels). Always returns two. */
export function getToolsForArticle(title: string, labels: readonly string[] = []): ServiceRecommendation[] {
  const hay = [title, ...labels].join(" ");
  const ids = ARTICLE_RULES.find(([, re]) => re.test(hay))?.[0] ?? (["cv", "database"] as CanonicalServiceId[]);
  return ids.filter(offerable).map((id) => {
    const reason = RECS.knowledge.find((r) => r.targetId === id)?.reason ?? ARTICLE_REASONS[id];
    return { targetId: id, reason, ...SERVICE_INFO[id] };
  });
}

const ARTICLE_REASONS: Record<CanonicalServiceId, string> = {
  cv: "להפוך את מה שלמדתם לקורות חיים שעוברים סינון ATS.",
  ats_check: "בדיקת התאמת קורות החיים לסינון ATS בדפדפן, בחינם.",
  cv_executive: "מסמך קורות חיים ייעודי למנהלים ולתפקידי בכירים.",
  interview: "תרגול השאלות שחוזרות בראיונות לתפקידי שטח ומכירות.",
  database: "נקודות מכירה וקניינים לפי טריטוריה וענף, לכניסה מהירה לשטח.",
  right_timing: "לסדר את ההחלטה ולבחור צעד ברור לשבועיים הקרובים.",
  field_calc: "לחשב שכר, עמלות ורכב לפני שמקבלים הצעה.",
  driver_shield: "בקשה לביטול דוח או להישפט, מנוסחת לפי מה שקרה בפועל.",
  small_claims: "כתב תביעה או הגנה מסודר בסעיפים, עם ספר נספחים ממוספר.",
  goready: "ציר זמן, נספחים ותרגול שאלות לקראת דיון או שימוע.",
  demand_letters: "מכתב דרישה מסודר וממוספר, לפני שפונים לבית המשפט.",
  contracts: "לעבור על הסעיפים הרגישים לפני שחותמים.",
  labor: "מכתבי דרישה, התפטרות ושימוע לפי הנסיבות שלכם.",
  deadlines: "לחשב את המועד האחרון להגשה לפי סוג ההליך.",
  employers: "סינון והערכת מועמדים לתפקידי שטח.",
  documents: "מסמך משפטי או עסקי מוכן.",
  jobs: "משרות שטח מכל הארץ, מתעדכנות כל יום.",
  knowledge: "מדריכים מעשיים מהשטח.",
};

function escapeHtml(value: string): string {
  return value.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);
}

/** Inline script that records a canonical id in localStorage (no personal data). */
export function markCompletedScript(canonicalKey: CanonicalServiceId): string {
  return `<script>(function(){try{var k=${JSON.stringify(COMPLETED_SERVICES_STORAGE_KEY)},s=${JSON.stringify(canonicalKey)};var a=JSON.parse(localStorage.getItem(k)||"[]");if(!Array.isArray(a))a=[];if(a.indexOf(s)===-1){a.push(s);localStorage.setItem(k,JSON.stringify(a.slice(-20)));}}catch(e){}})();</script>`;
}

/** Standalone Hallmark block for SSR pages (order page, delivered documents). */
export function renderNextStepBannerHtml(
  serviceOrPath: string | null | undefined,
  options?: { markCompleted?: boolean },
): string {
  const canonicalKey = normalizeServiceKey(serviceOrPath);
  if (!canonicalKey) return "";
  const currentPathname = typeof serviceOrPath === "string" && serviceOrPath.startsWith("/") ? serviceOrPath : undefined;
  const items = getRecommendationsForService(serviceOrPath, currentPathname);
  if (!items.length) return "";
  const cards = items
    .map(
      (item) => `
      <a href="${escapeHtml(item.href)}" style="display:flex;align-items:center;justify-content:space-between;gap:12px;padding:12px 14px;background:#FFFFFF;border:1px solid #E3D6C2;border-radius:12px;text-decoration:none;color:#2E2118;">
        <span style="min-width:0;display:block;">
          <span style="display:block;font-weight:700;font-size:0.95rem;color:#2E2118;margin-bottom:2px;">${escapeHtml(item.title)}</span>
          <span style="display:block;font-size:0.84rem;color:#6B5A4C;line-height:1.45;">${escapeHtml(item.reason)}</span>
        </span>
        <span style="flex-shrink:0;font-size:0.82rem;font-weight:700;color:#2E2118;white-space:nowrap;">${escapeHtml(item.ctaLabel)}</span>
      </a>`,
    )
    .join("");
  const script = options?.markCompleted ?? true ? markCompletedScript(canonicalKey) : "";
  return `<aside class="no-print ah-next-step" dir="rtl" aria-label="${escapeHtml(NEXT_STEP_BANNER_HEADING)}" style="margin-top:20px;padding:16px 18px;background:#FAFAFA;border:1px solid #E3D6C2;border-radius:16px;color:#2E2118;font-family:'Heebo',system-ui,sans-serif;">
      <p style="margin:0 0 10px;font-size:0.85rem;font-weight:700;color:#2E2118;">${escapeHtml(NEXT_STEP_BANNER_HEADING)}</p>
      <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(230px,1fr));gap:10px;">${cards}</div>
    </aside>${script}`;
}
