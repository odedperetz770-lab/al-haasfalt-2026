/**
 * Rule-based ATS readiness score (0-100) for a CV, in five indicators.
 * Composes the existing engines (matchKeywords + checkAts): no new engine, no AI,
 * no network. Runs in the visitor's browser; the text is never uploaded.
 */
import { hasIlPhone } from "./il-phone.ts";
import { checkAts, type AtsCheck } from "./ats-check.ts";
import { ATS_KEYWORDS, matchKeywords, type KeywordMatchResult } from "./ats-keywords.ts";

export interface AtsIndicator {
  id: "keywords" | "sections" | "contact" | "measurable" | "length";
  title: string;
  points: number;
  max: number;
  ok: boolean;
  detail: string;
}

export interface CvAtsScore {
  score: number;
  indicators: AtsIndicator[];
  domain: string;
  keywords: KeywordMatchResult;
}

// Titles for indicators that have no existing wording in ats-check.ts.
export const CV_ATS_COPY = {
  keywordsTitle: "מילות מפתח לתחום",
  contactTitle: "פרטי קשר",
  measurableTitle: "הישגים מדידים",
  sectionsTitleFallback: "כותרות פרקים מוכרות",
  lengthTitleFallback: "אורך",
  noText: "אין טקסט לבדיקה.",
  keywordsAll: "נמצאו כל מילות המפתח של התחום.",
  keywordsFound: (found: number, total: number, missing: string[]) =>
    `נמצאו ${found} מתוך ${total}. חסרות: ${missing.join(", ")}.`,
  contactMissing: (missing: string[]) => `חסר: ${missing.join(" ו")}.`,
  contactEmail: "מייל",
  contactPhone: "טלפון",
  contactAll: "נמצאו מייל וטלפון.",
  noAchievementLines: "לא נמצאו שורות הישגים לבדיקה.",
  measurableShare: (withNumber: number, total: number) =>
    `${withNumber} מתוך ${total} שורות כוללות מספר, אחוז או סכום.`,
} as const;

const MAX = { keywords: 30, sections: 20, contact: 15, measurable: 20, length: 15 } as const;
const DEFAULT_DOMAIN = "field-sales";

/** CvPolishForm track value (general / field_agent / executive) to an ATS_KEYWORDS key. */
export function domainForTrack(track: string, salesDomain?: string): string {
  if (track === "field_agent") return "field-sales";
  if (track === "executive") return "executive-sales";
  if (salesDomain && Object.prototype.hasOwnProperty.call(ATS_KEYWORDS, salesDomain)) return salesDomain;
  return DEFAULT_DOMAIN;
}

const EMAIL_RE = /[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/;
const MEASURE_RE = /[0-9%₪]/;

function find(checks: AtsCheck[], id: string): AtsCheck | undefined {
  return checks.find((c) => c.id === id);
}

export function computeCvAtsScore(text: string, opts: { domain?: string; achievementsText?: string } = {}): CvAtsScore {
  const domain = opts.domain && ATS_KEYWORDS[opts.domain] ? opts.domain : DEFAULT_DOMAIN;
  const clean = (text ?? "").replace(/ /g, " ").trim();
  const keywords = matchKeywords(clean, domain);
  const ats = checkAts(clean);
  const headings = find(ats.checks, "headings");
  const dates = find(ats.checks, "dates");
  const readable = find(ats.checks, "readable");
  const lengthCheck = find(ats.checks, "length");

  // 1. keywords
  const kwPoints = clean ? Math.round((keywords.matchPercent * MAX.keywords) / 100) : 0;
  const kwMissing = keywords.missing.slice(0, 5);
  const kw: AtsIndicator = {
    id: "keywords",
    title: CV_ATS_COPY.keywordsTitle,
    points: kwPoints,
    max: MAX.keywords,
    ok: kwPoints >= MAX.keywords * 0.6,
    detail: !clean
      ? CV_ATS_COPY.noText
      : kwMissing.length
        ? CV_ATS_COPY.keywordsFound(keywords.matched.length, keywords.matched.length + keywords.missing.length, kwMissing)
        : CV_ATS_COPY.keywordsAll,
  };

  // 2. sections: headings (14) + dates (6), both from checkAts
  const secPoints = (headings?.ok ? 14 : 0) + (dates?.ok ? 6 : 0);
  const sections: AtsIndicator = {
    id: "sections",
    title: headings?.title ?? CV_ATS_COPY.sectionsTitleFallback,
    points: secPoints,
    max: MAX.sections,
    ok: secPoints === MAX.sections,
    detail: [headings?.detail, dates && !dates.ok ? dates.detail : ""].filter(Boolean).join(" ") || CV_ATS_COPY.noText,
  };

  // 3. contact: email (8) + phone (7)
  const hasEmail = EMAIL_RE.test(clean);
  const hasPhone = hasIlPhone(clean);
  const contactPoints = (hasEmail ? 8 : 0) + (hasPhone ? 7 : 0);
  const contactMissing = [hasEmail ? "" : CV_ATS_COPY.contactEmail, hasPhone ? "" : CV_ATS_COPY.contactPhone].filter(Boolean);
  const contact: AtsIndicator = {
    id: "contact",
    title: CV_ATS_COPY.contactTitle,
    points: contactPoints,
    max: MAX.contact,
    ok: contactPoints === MAX.contact,
    detail: !clean ? CV_ATS_COPY.noText : contactMissing.length ? CV_ATS_COPY.contactMissing(contactMissing) : CV_ATS_COPY.contactAll,
  };

  // 4. measurable: share of achievement lines with a digit, % or shekel sign
  const hasAchievements = Boolean(opts.achievementsText?.trim());
  const source = hasAchievements ? (opts.achievementsText as string) : clean;
  const lines = source
    .split(/\r?\n/)
    .map((l) => l.replace(/^[\s•·\-–*]+/, "").trim())
    // In the whole-text fallback, skip short lines (headings, contact details).
    .filter((l) => (hasAchievements ? l.length > 0 : l.split(/\s+/).length >= 4));
  const withNumber = lines.filter((l) => MEASURE_RE.test(l)).length;
  const share = lines.length ? withNumber / lines.length : 0;
  const mPoints = Math.round(share * MAX.measurable);
  const measurable: AtsIndicator = {
    id: "measurable",
    title: CV_ATS_COPY.measurableTitle,
    points: mPoints,
    max: MAX.measurable,
    ok: share >= 0.5,
    detail: !lines.length
      ? CV_ATS_COPY.noAchievementLines
      : CV_ATS_COPY.measurableShare(withNumber, lines.length),
  };

  // 5. length: readable (5) + length (10), both from checkAts
  const lenPoints = (readable?.ok ? 5 : 0) + (lengthCheck?.ok ? 10 : 0);
  const length: AtsIndicator = {
    id: "length",
    title: lengthCheck?.title ?? CV_ATS_COPY.lengthTitleFallback,
    points: lenPoints,
    max: MAX.length,
    ok: lenPoints === MAX.length,
    detail: lengthCheck?.detail ?? readable?.detail ?? CV_ATS_COPY.noText,
  };

  const indicators = [kw, sections, contact, measurable, length];
  if (!clean) {
    for (const i of indicators) {
      i.points = 0;
      i.ok = false;
    }
    return { score: 0, indicators, domain, keywords };
  }
  const score = Math.max(0, Math.min(100, indicators.reduce((s, i) => s + i.points, 0)));
  return { score, indicators, domain, keywords };
}
