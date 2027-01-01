import { BW_LISTED } from "../data/business-website";
import { MATCH_CATEGORIES } from "./field-dictionary.ts";
import { BLOG_DUPLICATE_CANONICAL } from "./blog-duplicates.ts";
import { orgServices, candidateServices } from "../data/services.ts";
import { MATCH_ENABLED, isMatchHref, dropMatch } from "./match-visibility.ts";
import { isDraftFormat } from "../data/document-formats.ts";
import { interviewPrepOfferAllowed } from "./interview-prep-availability.ts";
import { SMALL_CLAIM_GUIDES } from "../data/small-claim-guides.ts";

export type IndexableLink = { href: string; title: string };

export const INDEX_ALIASES_TO_DROP = [
  // Order feedback (noindex) and three old template addresses that redirect (28.12.2026).
  "/feedback",
  "/templates/b2b-sales-nda-agreement",
  "/templates/memorandum-of-understanding",
  "/templates/residential-lease-agreement",
  "/match",
  // Private order-lookup area (noindex since 27.11.2026: it was showing in Search Console).
  "/account",
  "/ar/account",
  // Oded's lecture presentation: admin-only, never in the sitemap (28.11.2026).
  "/lecture-deck",
  // Redirect stubs and noindex pages: a sitemap lists only pages that should be indexed.
  "/small-claims",
  "/services/evidence-transcript",
  "/services/demand-letter-response",
  "/tools/new-client",
  "/services/consulting",
  "/services/circle",
  "/services/onboarding",
  "/services/legal-tech/driver-shield",
  "/trainings",
  "/register",
  "/trainings/b2b-field-agents",
  "/trainings/ceramics",
  "/services/cv-executive",
  "/services/contract-review",
  "/services/timing-analysis",
  "/services/tviat-maavid",
  "/database/ceramics",
  "/database/cnc-machining",
  "/database/technical-supplies",
  "/services/legal-tech/goready",
  "/ar/privacy",
  "/404",
  "/match/portal",
  // Alias pages: noindex + canonical to the real service page (Search Console 2026-09-25)
  "/refund",
  "/services/circles",
  "/services/employer-circles",
  "/services/cv-polish",
  "/services/cv-senior",
  "/services/screening",
  "/services/course",
  "/services/contract-employee",
  "/services/contract-employer",
  "/services/labor-claim",
  "/services/small-claims",
  "/services/small-claims-defense",
  "/services/goready",
  "/services/candidate-assessment",
  // Appeal aliases: same department as the main page, canonical points there
  "/appeal/supervision",
  "/appeal/business_licensing",
  "/appeal/building_inspection",
  // Private / in-app pages
  "/match/dashboard",
  "/goready/secure-upload",
  "/services/contract-construction/ai-review",
  ...Object.keys(BLOG_DUPLICATE_CANONICAL).map((id) => `/blog/${id}`),
] as const;

/**
 * Database category pages (/database/<category>/) are a shared template whose listing loads in the
 * browser: to a search engine each one is the same ~370 words. They stay noindex and out of the
 * sitemap until each has its own content (Oded, SEO list 18.12.2026). Set to true to index them again.
 */
export const DATABASE_CATEGORIES_INDEXABLE = false;
const DATABASE_CATEGORY_PATH = /^\/database\/[^/]+$/;
export function isThinDatabaseCategory(path: string): boolean {
  const normalized = path.replace(/\/$/, "") || "/";
  return !DATABASE_CATEGORIES_INDEXABLE && DATABASE_CATEGORY_PATH.test(normalized) && MATCH_CATEGORIES.some(([id]) => `/database/${id}` === normalized);
}

export function pathShouldNotBeInXmlSitemap(path: string): boolean {
  const normalized = path.replace(/\/$/, "") || "/";
  if (isThinDatabaseCategory(normalized)) return true;
  if (normalized === "/blog/porcelain" || normalized === "/database/ceramics_sanitary") return true;
  if (/^\/blog\/.*ceramics-blog-post/.test(normalized)) return true;
  // Intent map (Oded, SEO 18.12.2026): /services/cv/ is the CV money page; cv-custom (the order flow)
  // points its canonical there, so it is not listed on its own.
  if (normalized === "/services/cv-custom") return true;
  if (normalized.endsWith(".json")) return true;
  // Demo sites of the business-website service: samples only, noindex (28.12.2026).
  if (normalized === "/site") return true; // the short page that is shared in chats
  if (normalized === "/demo" || normalized.startsWith("/demo/")) return true;
  if (!BW_LISTED && normalized === "/services/business-website") return true;
  // The questionnaire, the client's own project page and the terms draft are noindex too.
  if (/^\/services\/business-website\/(start|project|terms)$/.test(normalized)) return true;
  if (normalized === "/admin" || normalized.startsWith("/admin/")) return true;
  if (!MATCH_ENABLED && isMatchHref(normalized)) return true;
  // Interview prep is off for now: its notice page stays out of the sitemap (it is noindex too).
  if (!interviewPrepOfferAllowed(normalized)) return true;
  // Template generators waiting for Oded's text (DRAFT_FORMATS) stay out of the sitemap.
  const tmpl = normalized.match(/^\/templates\/([^/]+)$/);
  if (tmpl && isDraftFormat(tmpl[1])) return true;
  return (INDEX_ALIASES_TO_DROP as readonly string[]).includes(normalized);
}

export const SITE_SECTION: IndexableLink[] = [
  { href: "/", title: "דף הבית" },
  { href: "/shetach/", title: "אספלט שטח — הבית של סוכני השטח" },
  { href: "/shetach/jobs/", title: "לוח משרות לסוכני שטח" },
  { href: "/legal/", title: "מסמכים ושירותים מיוחדים באמצעות AI" },
  { href: "/about/", title: "אודות עודד פרץ" },
  { href: "/contact/", title: "צור קשר" },
  { href: "/privacy/", title: "מדיניות פרטיות" },
  { href: "/terms/", title: "תנאי שימוש" },
  { href: "/accessibility/", title: "הצהרת נגישות" },
  { href: "/discretion/", title: "מדיניות דיסקרטיות" },
  { href: "/sitemap/", title: "מפת אתר (HTML)" },
];

function uniqueByHref(items: IndexableLink[]): IndexableLink[] {
  const seen = new Set<string>();
  const out: IndexableLink[] = [];
  for (const item of items) {
    if (seen.has(item.href)) continue;
    seen.add(item.href);
    out.push(item);
  }
  return out;
}

export const SERVICE_SECTION: IndexableLink[] = uniqueByHref([
  { href: "/services/", title: "מרכז השירותים" },
  { href: "/services/match/", title: "MATCH" },
  { href: "/goready/", title: "מגיעים מוכנים לדיון" },
  ...orgServices.map((s) => ({ href: s.href, title: s.title })),
  ...candidateServices
    .filter((s) => s.href !== "/database")
    .map((s) => ({ href: s.href, title: s.title })),
  { href: "/documents/", title: "מסמכים וחוזים" },
  { href: "/services/driver-shield/", title: "מגן נהג" },
  { href: "/appeal/", title: "ערעור על דוח עירוני (חינם)" },
  { href: "/services/labor/", title: "מסמכי עבודה וזכויות עובדים" },
  ...(BW_LISTED ? [{ href: "/services/business-website/", title: "אתר תדמית לעסק" }] : []),
  { href: "/services/field-agent-calculator/", title: "מחשבון שכר לסוכן שטח" },
  { href: "/services/labor/resignation-standard/", title: "מכתב התפטרות רגיל (חישוב הודעה מוקדמת)" },
  { href: "/services/labor/resignation-section-11a/", title: "התפטרות בדין מפוטר — הרעת תנאים (סעיף 11א)" },
  { href: "/services/labor/resignation-special/", title: "התפטרות עקב מצב בריאותי או הרחבת משפחה" },
  { href: "/services/labor/wage-demand/", title: "מכתב דרישת שכר, עמלות ופדיון חופשה" },
  { href: "/services/employer-claim/", title: "תביעה נגד מעסיק וזכויות עבודה" },
  { href: "/services/statement-of-defense/", title: "כתב הגנה לתביעה קטנה" },
  { href: "/templates/", title: "פורמטים ותבניות (חינם)" },
  { href: "/templates/legal/", title: "תבניות משפטיות בחינם" },
  { href: "/services/small-claims/guides/", title: "מדריכי הכנה לתביעה קטנה" },
  ...SMALL_CLAIM_GUIDES.map((g) => ({
    href: `/services/small-claims/guides/${g.slug}/`,
    title: `מדריך תביעה קטנה: ${g.shortTitle}`,
  })),
]);

export const DATABASE_SECTION: IndexableLink[] = [
  { href: "/database/", title: "מאגר עסקים לפי אזור וקטגוריה" },
  ...MATCH_CATEGORIES.map(([id, label]) => ({ href: `/database/${id}/`, title: `מאגר: ${label}` })),
];

export const TOOL_SECTION: IndexableLink[] = uniqueByHref([
  { href: "/tools/ats-check/", title: "בדיקת קורות חיים חינם (ATS)" },
  { href: "/tools/resume-builder/", title: "בונה קורות חיים · חינם" },
  { href: "/tools/evidence-index/", title: "אינדקס ראיות ונספחים לדיון" },
  { href: "/tools/debt-calculator/", title: "מחשבון חוב ומכתב דרישה" },
  { href: "/tools/deadlines/", title: "מחשבון מועדים משפטיים" },
  { href: "/tools/interview-questions/", title: "10 שאלות לראיון סוכן שטח" },
  { href: "/tools/onboarding-checklist/", title: "צ׳קליסט חפיפה" },
]);

export const BLOG_HUB_SECTION: IndexableLink[] = [
  { href: "/blog/", title: "ארכיון הידע" },
  { href: "/blog/family-company-pros-cons/", title: "יתרונות וחסרונות בחברה משפחתית" },
];

export function sitemapFilterPath(pageUrl: string): boolean {
  try {
    const path = new URL(pageUrl).pathname;
    return !pathShouldNotBeInXmlSitemap(path);
  } catch {
    return true;
  }
}

// MATCH hidden until relaunch (src/lib/match-visibility.ts).
for (const section of [SITE_SECTION, SERVICE_SECTION, DATABASE_SECTION, TOOL_SECTION, BLOG_HUB_SECTION]) dropMatch(section, (l) => [l.href, l.title]);
