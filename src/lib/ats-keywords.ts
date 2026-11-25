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
export function matchKeywords(resumeText: string, domain: string): KeywordMatchResult {
  const haystack = resumeText.toLowerCase();
  const keywords = ATS_KEYWORDS[domain] ?? ATS_KEYWORDS["field-sales"];
  const matched: string[] = [];
  const missing: string[] = [];

  for (const keyword of keywords) {
    if (haystack.includes(keyword.toLowerCase())) {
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
