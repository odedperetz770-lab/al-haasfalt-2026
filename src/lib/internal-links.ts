import { isQuietPath } from "../config/site-areas.ts";
import { priceLabel } from "../config/prices.ts";
import { MATCH_ENABLED, matchAllowed } from "./match-visibility.ts";
import { interviewPrepOfferAllowed } from "./interview-prep-availability.ts";
export type InternalLink = { href: string; title: string };

const MATCH: InternalLink = { href: "/services/match/", title: "MATCH — חיבור סוכני שטח B2B למעסיקים" };
const SCREENING: InternalLink = { href: "/services/match-employer/", title: "גיוס סוכני שטח B2B" };
const ASSESSMENT: InternalLink = { href: "/tools/interview-questions/", title: "שאלות לראיון סוכן שטח" };
const CV: InternalLink = { href: "/services/cv/", title: "שדרוג קורות חיים למכירות שטח" };
const INTERVIEW: InternalLink = { href: "/services/interview-prep/", title: "הכנה לראיון עבודה" };
const INTERVIEW_TOOL: InternalLink = { href: "/tools/interview-questions/", title: "שאלות לראיון סוכן שטח" };
const ONBOARDING_TOOL: InternalLink = { href: "/tools/onboarding-checklist/", title: "צ׳קליסט חפיפה" };
const LECTURES: InternalLink = { href: "/services/lectures/", title: "הרצאה למכירות שטח" };
const CONTRACT: InternalLink = { href: "/services/before-you-sign/", title: "בדיקת חוזה עבודה לסוכני שטח" };
const CONTRACT_BUILD: InternalLink = { href: "/services/contract-construction/", title: "בניית והקמת חוזה עבודה לשטח" };
const EMPLOYER_CLAIM: InternalLink = { href: "/services/employer-claim/", title: "בדיקת זכויות והכנת טיוטת תביעה מול מעסיק" };
const GOREADY: InternalLink = { href: "/goready/", title: "מגיעים מוכנים - מערך הראיות המוגן של עודד פרץ" };
const DATABASE: InternalLink = { href: "/database/", title: "מאגר הנתונים המסחרי הארצי B2B" };
const CALC: InternalLink = { href: "/services/field-agent-calculator/", title: "מחשבון סוכני שטח ושווי רכב" };
const DRIVER: InternalLink = { href: "/services/driver-shield/", title: "מגן נהג וערעורים - פענוח והקלה בדוחות תעבורה" };
const MATCH_EMPLOYER: InternalLink = { href: "/services/match-employer/", title: "גיוס סוכני שטח B2B למעסיקים" };
const MATCH_CANDIDATE: InternalLink = { href: "/services/match-candidate/", title: "פרופיל דיסקרטי לסוכני שטח" };

/** Real Blogger labels → site pages. Only topics that already exist as pages. */
const LABEL_TO_LINKS: Record<string, InternalLink[]> = {
  "גיוס והשמה": [MATCH, SCREENING, ASSESSMENT],
  "גיוס סוכני שטח": [MATCH, SCREENING, ASSESSMENT],
  "גיוס אנשי מכירות שטח": [MATCH, SCREENING],
  "גיוס מנהלי מכירות שטח": [ASSESSMENT, MATCH],
  "השמה של אנשי מכירות שטח": [MATCH, CV, INTERVIEW],
  "ראיון עבודה לסוכן שטח": [INTERVIEW, INTERVIEW_TOOL, CV],
  "ראיונות עבודה": [INTERVIEW, INTERVIEW_TOOL],
  "חברות השמה": [MATCH, SCREENING],
  "גיוס": [MATCH, SCREENING],
  "טעויות בגיוס אנשי מכירות שטח": [ASSESSMENT, SCREENING],
  "מכירות שטח עבודה חדשה": [MATCH, CV, INTERVIEW],
  "מעבר של סוכני שטח מתחום לתחום": [MATCH, ONBOARDING_TOOL],
  "בנית מערך מכירות שטח": [ONBOARDING_TOOL],
  "ניהול סוכני שטח": [ONBOARDING_TOOL],
  "הרצאת מכירות שטח": [LECTURES],
  "שירות": [LECTURES],
  "מערכות יחסים עסקיות": [LECTURES],
  "שחיקה של סוכני שטח": [LECTURES],
  "קורס מכירות שטח": [LECTURES],
  "עמלות": [CALC],
  "CRM": [DATABASE],
  "זכויות עובדים": [EMPLOYER_CLAIM, GOREADY],
  "משפטי": [GOREADY, EMPLOYER_CLAIM],
};

const TITLE_RULES: { re: RegExp; links: InternalLink[] }[] = [
  { re: /קורות חיים|קו״ח|קו"ח/, links: [CV, INTERVIEW] },
  { re: /ראיון/, links: [INTERVIEW, INTERVIEW_TOOL] },
  { re: /חפיפה|קליטת/, links: [ONBOARDING_TOOL] },
  { re: /חוזה|העסקה|לפני שחותמים/, links: [CONTRACT, CONTRACT_BUILD] },
  { re: /משפט|תביע|הלנת/, links: [GOREADY, EMPLOYER_CLAIM] },
  { re: /דוח תנועה|נהיג|מגן נהג/, links: [DRIVER] },
  { re: /MATCH|משרה|חיפוש עבודה/, links: [MATCH, MATCH_CANDIDATE] },
  { re: /גיוס סוכן|דרוש סוכן/, links: [MATCH_EMPLOYER, MATCH] },
  { re: /מחשבון|שווי שימוש/, links: [CALC] },
  { re: /מאגר|טריטור|נקודות מכירה/, links: [DATABASE] },
];

function uniqueLinks(items: InternalLink[], max = 3): InternalLink[] {
  const seen = new Set<string>();
  const out: InternalLink[] = [];
  for (const item of items) {
    if (seen.has(item.href) || !matchAllowed(item.href, item.title) || !interviewPrepOfferAllowed(item.href)) continue;
    seen.add(item.href);
    out.push(item);
    if (out.length >= max) break;
  }
  return out;
}

/** Services/tools to show on a blog article from its real labels and title. */
export function relatedServicesForPost(labels: string[], title = "", documents = false): InternalLink[] {
  const collected: InternalLink[] = [];
  for (const label of labels) {
    const mapped = LABEL_TO_LINKS[label];
    if (mapped) collected.push(...mapped);
  }
  const hay = `${title} ${labels.join(" ")}`;
  for (const rule of TITLE_RULES) {
    if (rule.re.test(hay)) collected.push(...rule.links);
  }
  // Document services are offered only beside the hidden document articles (Oded, 1.1.2027).
  return uniqueLinks(documents ? collected : collected.filter((l) => !isQuietPath(l.href)), 3);
}

/** Labels that actually appear on Blogger posts — for service → archive blocks. */
export const SERVICE_RELATED_LABELS: Record<string, string[]> = {
  "/services/match": ["גיוס והשמה", "השמה של אנשי מכירות שטח", "גיוס סוכני שטח", "מכירות שטח עבודה חדשה"],
  "/services/match-candidate": ["גיוס והשמה", "השמה של אנשי מכירות שטח", "מכירות שטח עבודה חדשה", "ראיון עבודה לסוכן שטח"],
  "/services/match-employer": ["גיוס והשמה", "גיוס סוכני שטח", "השמה של אנשי מכירות שטח"],
  "/services/interview-prep": ["ראיון עבודה לסוכן שטח", "ראיונות עבודה", "השמה של אנשי מכירות שטח"],
  "/services/cv-polish": ["ראיון עבודה לסוכן שטח", "השמה של אנשי מכירות שטח", "גיוס סוכני שטח"],
  "/services/lectures": ["הרצאת מכירות שטח", "קורס מכירות שטח", "ללמוד מכירות שטח"],
  "/services/field-agent-calculator": ["עמלות", "שחיקה של סוכני שטח"],
  "/services/before-you-sign": ["סוכני שטח", "ניהול סוכני שטח"],
  "/services/employer-claim": ["סוכני שטח", "זכויות עובדים"],
  "/goready": ["סוכני שטח", "ניהול סוכני שטח"],
  "/database": ["מכירות שטח", "אסטרטגיות מכירה", "סוכני שטח"],
};

export type TopicServiceCta = {
  href: string;
  title: string;
  prompt: string;
  anchor: string;
};

/** In-article service CTA from labels/title — Oded-approved strings only. */
export function topicServiceCta(labels: string[], title = "", documents = false): TopicServiceCta | null {
  const hay = `${title} ${labels.join(" ")}`;
  if (documents && /חוזה|לפני שחותמים|הסכם העסקה|תנאי העסקה/.test(hay)) {
    return {
      href: "/services/before-you-sign/",
      title: CONTRACT.title,
      prompt: "רוצה לבדוק את החוזה לפני שאתה חותם?",
      anchor: `לבדיקת חוזה ב-${priceLabel("before_you_sign")}`,
    };
  }
  if (/טריטור|נקודות מכירה|מאגר|קו חלוקה|CRM/.test(hay)) {
    return {
      href: "/database/",
      title: DATABASE.title,
      prompt: "צריך רשימת נקודות מכירה מפולחת לטריטוריה שלך?",
      anchor: "כניסה למאגר B2B",
    };
  }
  if (MATCH_ENABLED && /גיוס|השמה|MATCH|משרה|חיפוש עבודה|קורות חיים|ראיון/.test(hay)) {
    return {
      href: "/services/match/",
      title: MATCH.title,
      prompt: "רוצה למצוא משרה בדיסקרטיות מלאה?",
      anchor: "כניסה למערכת MATCH",
    };
  }
  const related = relatedServicesForPost(labels, title, documents);
  const first = related[0];
  if (!first) return null;
  if (first.href === "/services/before-you-sign/") {
    return {
      href: first.href,
      title: first.title,
      prompt: "רוצה לבדוק את החוזה לפני שאתה חותם?",
      anchor: `לבדיקת חוזה ב-${priceLabel("before_you_sign")}`,
    };
  }
  if (first.href === "/database/") {
    return {
      href: first.href,
      title: first.title,
      prompt: "צריך רשימת נקודות מכירה מפולחת לטריטוריה שלך?",
      anchor: "כניסה למאגר B2B",
    };
  }
  if (MATCH_ENABLED && (first.href === "/services/match/" || first.href === "/services/match-candidate/")) {
    return {
      href: "/services/match/",
      title: MATCH.title,
      prompt: "רוצה למצוא משרה בדיסקרטיות מלאה?",
      anchor: "כניסה למערכת MATCH",
    };
  }
  return {
    href: first.href,
    title: first.title,
    prompt: first.title,
    anchor: first.title,
  };
}
