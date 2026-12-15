/**
 * DRAFT keyword lists per target domain, for the rule-based ATS-style
 * keyword-match report emailed to Oded alongside each resume submission.
 * This is a first pass from general professional terminology, not something
 * Oded has reviewed yet — the spec explicitly calls for building these
 * together with him. Treat this as a starting point to refine, not a
 * finished list.
 *
 * This is a plain keyword-presence check (substring match against the
 * extracted resume text), not AI/ML in any sense. Never describe it as such
 * in user-facing copy - see RESUME_UPLOAD_COPY_NOTE in resume-upload
 * components.
 */

import type { RESUME_TARGET_DOMAINS } from "../consts";

export type TargetDomain = (typeof RESUME_TARGET_DOMAINS)[number]["value"];

export const ATS_KEYWORDS: Record<string, string[]> = {
  "field-sales": [
    "סוכן שטח", "נציג מכירות", "מכירות שטח", "יעדי מכירות", "עמידה ביעדים",
    "פיתוח לקוחות", "שימור לקוחות", "סגירת עסקאות", "ניהול תיק לקוחות",
    "טריטוריה", "משא ומתן", "רישיון נהיגה", "רכב צמוד", "CRM",
    "פתיחת לקוחות חדשים", "מכירות B2B", "מכירות B2C", "סיורי לקוחות",
  ],
  "executive-sales": [
    "מנהל מכירות", "מנהל אזור", "סמנכ\"ל", "P&L", "הסכמי סחר", "צוות שטח",
    "יעד אזורי", "מנהל מסחרי", "KAM", "ניהול סוכנים", "מחזור מכירות",
    "הסכמי הפצה", "בונוס ניהולי", "KPI", "forecast", "pipeline",
  ],
  construction: [
    "מנהל עבודה", "פיקוח בנייה", "קבלן", "הנדסאי בניין", "בטיחות בעבודה",
    "אתר בנייה", "היתרי בנייה", "תקן ישראלי", "ניהול קבלני משנה",
    "לוחות זמנים", "פיקוח הנדסי", "ניהול תקציב פרויקט", "שלד", "גמר",
    "תוכניות עבודה", "ציוד הנדסי",
  ],
  industry: [
    "מנהל ייצור", "בקרת איכות", "שרשרת אספקה", "תפעול", "תחזוקה", "ISO",
    "שיפור תהליכים", "ניהול מלאי", "בטיחות תעשייתית", "קו ייצור",
    "לוגיסטיקה", "ERP", "ניהול צוות ייצור", "יעילות תפעולית",
  ],
  hightech: [
    "פיתוח תוכנה", "Agile", "Scrum", "ניהול מוצר", "DevOps", "Cloud",
    "בדיקות תוכנה", "QA", "Full Stack", "Backend", "Frontend",
    "ניהול פרויקטים טכנולוגיים", "SQL", "Python", "React", "AWS",
  ],
};

export interface KeywordMatchResult {
  domain: string;
  matched: string[];
  missing: string[];
  matchPercent: number;
}

/**
 * Plain substring match, case-insensitive for Latin terms (SQL/AWS/etc),
 * exact for Hebrew (Hebrew has no case). No stemming/fuzzy matching - a
 * deliberate simplicity choice consistent with describing this honestly as
 * "keyword matching," not an NLP system.
 */
const KEYWORD_ALIASES: Record<string, string[]> = {
  "סוכן שטח": ["field sales", "field representative", "field agent", "territory rep"],
  "נציג מכירות": ["sales representative", "sales rep", "account representative"],
  "מכירות שטח": ["field sales", "outside sales"],
  "יעדי מכירות": ["sales targets", "sales quota", "quota"],
  "עמידה ביעדים": ["quota attainment", "target achievement", "exceeded targets", "hit targets"],
  "פיתוח לקוחות": ["business development", "client acquisition", "account development"],
  "שימור לקוחות": ["account retention", "customer retention", "client retention"],
  "סגירת עסקאות": ["closing deals", "deal closing"],
  "ניהול תיק לקוחות": ["account management", "client portfolio", "account manager"],
  "טריטוריה": ["territory", "regional", "region"],
  "משא ומתן": ["negotiation", "negotiating", "contracts"],
  "רישיון נהיגה": ["driver license", "driving license"],
  "רכב צמוד": ["company car", "vehicle"],
  "פתיחת לקוחות חדשים": ["new business", "new accounts", "prospecting"],
  "מכירות B2B": ["b2b sales", "b2b"],
  "מכירות B2C": ["b2c sales", "b2c"],
  "סיורי לקוחות": ["field visits", "client visits", "on-site visits"],
  "מנהל מכירות": ["sales manager", "head of sales", "director of sales"],
  "מנהל אזור": ["regional manager", "regional sales manager", "area manager", "territory manager"],
  "סמנכ\"ל": ["vp sales", "vp of sales", "vice president"],
  "הסכמי סחר": ["trade agreements", "commercial agreements", "vendor agreements"],
  "צוות שטח": ["field team", "field reps", "sales team", "managed reps"],
  "יעד אזורי": ["regional target", "regional quota", "territory target"],
  "מנהל מסחרי": ["commercial manager", "commercial director", "business unit manager"],
  "ניהול סוכנים": ["team leadership", "sales management", "managing reps", "managed"],
  "מחזור מכירות": ["revenue", "sales volume", "turnover", "revenue growth"],
  "הסכמי הפצה": ["distribution agreements", "channel partners"],
  "בונוס ניהולי": ["executive bonus", "management bonus", "incentive"],
};

export function matchKeywords(resumeText: string, domain: string): KeywordMatchResult {
  const haystack = resumeText.toLowerCase();
  const keywords = ATS_KEYWORDS[domain] ?? ATS_KEYWORDS["field-sales"];
  const matched: string[] = [];
  const missing: string[] = [];

  for (const keyword of keywords) {
    const aliases = KEYWORD_ALIASES[keyword] ?? [];
    const candidates = [keyword, ...aliases];
    if (candidates.some((term) => haystack.includes(term.toLowerCase()))) {
      matched.push(keyword);
    } else {
      missing.push(keyword);
    }
  }

  return {
    domain,
    matched,
    missing,
    matchPercent: Math.round((matched.length / keywords.length) * 100),
  };
}
