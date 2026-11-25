/**
 * Israeli CV conventions, in one place for every CV prompt and every CV the site delivers.
 *
 * Source: skills-il/communication, israeli-cv-builder (MIT, reviewed 2026-09-01), checked
 * 6.11.2026. What it adds to our own rules: details an Israeli CV leaves out (age, marital and
 * family status, ID number, street address, the military profile number, a "did not serve" line),
 * military service written at corps level unless the customer named the unit, no first person,
 * direct modern Hebrew, and a photo never on the English version.
 *
 * Why the details stay off (the skill's reading of the Employment (Equal Opportunities) Law,
 * 1988): the law bans discrimination, not the question; if the EMPLOYER asks for such details,
 * the burden of proof moves to the employer (s. 9(ג)). A candidate who volunteers them loses
 * that advantage. The military profile is the one detail the employer may not ask for at all
 * (s. 2א). This file states CV rules only, not legal advice.
 */
import type { CvData } from "./cv-model.ts";

/** For Hebrew prompts (structure, tailor, polish). */
export const ISRAELI_CV_RULES_HE = `כללי קורות חיים בישראל:
- לא לכלול, גם אם מופיע במקור: גיל או תאריך לידה, מצב משפחתי, מספר ילדים, היריון או טיפולי פוריות, דת, מספר תעודת זהות, לאום או ארץ מוצא, כתובת מלאה (רק עיר), פרופיל צבאי, ציפיות שכר, "ממליצים יינתנו לפי בקשה", "ללא עבר פלילי".
- שירות צבאי או לאומי: רק אם המועמד שירת. חיל או סוג יחידה, תפקיד, דרגה ושנים, כפי שכתוב. אל תנחש יחידה מסוימת: אם כתוב "מודיעין", כתוב "חיל המודיעין". שירות לאומי או אזרחי נכתב בשמו. אם לא שירת: משמיטים את הפרק, ולעולם לא כותבים "לא שירת" או "פטור".
- סגנון: עברית ישירה ועכשווית ("הובלתי", "הקמתי", "הגדלתי"), בלי לשון מליצית. נקודות מתחילות בפועל, בלי "אני". מספרים במקום תארים.
- אורך: עמוד אחד; שני עמודים רק למי שיש לו יותר מ-10 שנות ניסיון. 3-5 נקודות לכל תפקיד. תקציר של 3-4 שורות, עם 2-3 מילות מפתח מהמשרה המבוקשת.
- טלפון בפורמט 0XX-XXXXXXX. מגדר: לפי מה שכתוב במקור, בלי להניח; אם לא ידוע, ניסוח ניטרלי.`;

/** For English and Arabic rewrites. */
export const ISRAELI_CV_RULES_EN = `Israeli CV rules:
- Never include, even if present in the source: age or date of birth, marital status, children, pregnancy, religion, ID number, nationality, full street address (city only), military profile number, salary expectations, "references available on request", "no criminal record".
- Military / national service only if the source shows it; corps level unless the source names the unit; never write "did not serve" or "exempt".
- Bullets start with an action verb, no "I". Phone as +972-XX-XXX-XXXX. Write from the facts, not word for word from the Hebrew.`;

/** A line that states a detail an Israeli CV leaves out. `\b` does not see Hebrew letters, so word edges are spelled out. */
const S = "(?<![\\p{L}\\d])";
const E = "(?![\\p{L}])";
const re = (src: string) => new RegExp(src.replaceAll("\\b<", S).replaceAll("\\b>", E), "iu");
const PROTECTED: RegExp[] = [
  re("תאריך\\s*לידה|\\b<נולד(?:תי|ה)?\\s*(?:ב-?)?\\s*\\d|\\b<גיל\\s*[:\\-]?\\s*\\d{2}|\\b<(?:בן|בת)\\s*\\d{2}\\b>(?!\\s*(?:לקוחות|עובדים|אנשים|נציגים|סניפים|שנים|שנות))|\\b<(?:date of birth|DOB|born (?:in|on))\\b>|\\b<age\\s*[:\\-]?\\s*\\d{2}"),
  re("מצב\\s*משפחתי|\\b<נשו(?:י|אה|אים)\\b>|\\b<רווק(?:ה)?\\b>|\\b<גרוש(?:ה)?\\b>|\\b<אלמ(?:ן|נה)\\b>|\\b<(?:married|single|divorced|widowed)\\b>|marital status"),
  re("\\+\\s*\\d+\\s*ילדים|\\d+\\s*ילדים|\\b<(?:הורה|אבא?|אמא?)\\s*ל-?\\s*\\d|\\b<\\d+\\s*children\\b>|\\b<(?:father|mother) of\\b>"),
  re("תעודת\\s*זהות|\\b<ת\\.?\\s?ז\\.?\\s*[:\\-]?\\s*\\d{5,9}|\\b<ID\\s*(?:no\\.?|number)\\s*[:\\-]?\\s*\\d{5,9}"),
  re("פרופיל\\s*(?:צבאי\\s*)?[:\\-]?\\s*(?:97|82|72|64|45|24|21)(?!\\d)|פרופיל\\s*צבאי|military profile|\\b<profile\\s*(?:97|82|72|64|45|21)(?!\\d)"),
  re("\\b<לא\\s*(?:שירת(?:תי|י|ה)?|עשית(?:י)?\\s*צבא)|פטור(?:ה)?\\s*(?:מ|מ-)?\\s*(?:שירות|צבא)|\\b<(?:did not serve|exempt(?:ed)? from (?:military )?service)"),
  re("ממליצים\\s*(?:יינתנו|ימסרו|לפי\\s*(?:בקשה|דרישה))|המלצות\\s*(?:יינתנו|לפי\\s*(?:בקשה|דרישה))|references (?:available )?(?:up)?on request"),
  re("ציפיות\\s*שכר|שכר\\s*מבוקש|expected salary|salary expectations"),
  re("ללא\\s*עבר\\s*פלילי|no criminal record"),
];

export function isProtectedDetail(line: string): boolean {
  return PROTECTED.some((re) => re.test(line));
}

/** City only: "רחוב הרצל 24, חולון" becomes "חולון". */
export function cityOnly(location: string | undefined): string | undefined {
  if (!location) return location;
  const parts = location.split(/[,،]/).map((p) => p.trim()).filter(Boolean);
  if (parts.length > 1 && /\d|רח(?:וב|')\s|street|st\.|דירה|apt/i.test(parts.slice(0, -1).join(" "))) return parts[parts.length - 1];
  if (parts.length === 1 && /^(?:רח(?:וב|')\s|\D*\s\d+\s*$)/.test(parts[0])) return undefined;
  return location;
}

/**
 * Removes the details above from a CV, whatever wrote them (the customer's file, the form or
 * the model). Lines and summary sentences that state one are dropped; the service line is dropped
 * when it says the person did not serve, and a profile number inside it is cut out.
 */
export function scrubIsraeliCv(cv: CvData): { cv: CvData; removed: string[] } {
  const out: CvData = structuredClone(cv);
  const removed: string[] = [];
  const keep = (lines: string[] | undefined) => (lines ?? []).filter((l) => (isProtectedDetail(l) ? (removed.push(l), false) : true));
  const sentences = (text: string) => {
    const parts = text.split(/(?<=[.!?])\s+|\s*[·|•]\s*/);
    const kept = parts.filter((s) => (isProtectedDetail(s) ? (removed.push(s), false) : true));
    return kept.length === parts.length ? text : kept.join(" ").trim();
  };
  out.basics = { ...out.basics, summary: sentences(out.basics.summary ?? ""), label: isProtectedDetail(out.basics.label ?? "") ? "" : out.basics.label };
  const city = cityOnly(out.basics.location);
  if (city !== out.basics.location) {
    if (out.basics.location) removed.push(out.basics.location);
    out.basics.location = city;
  }
  for (const w of out.work) {
    w.highlights = keep(w.highlights);
    if (w.summary) w.summary = sentences(w.summary);
  }
  out.achievements = out.achievements ? keep(out.achievements) : out.achievements;
  out.extras = out.extras ? keep(out.extras) : out.extras;
  out.skills = keep(out.skills);
  if (out.service) {
    if (/(?<![\p{L}])לא\s*שירת|פטור|did not serve|exempt/iu.test(out.service)) {
      removed.push(out.service);
      out.service = "";
    } else {
      const cut = out.service.replace(/[,·;]?\s*(?:פרופיל(?:\s*צבאי)?|profile)\s*[:\-]?\s*\d{2}\b/gi, "").trim();
      if (cut !== out.service) removed.push(out.service);
      out.service = cut;
    }
  }
  // A photo never goes on the English version (Israeli convention for every role).
  if (out.lang === "en" && out.photo) {
    out.photo = undefined;
    removed.push("photo (English version)");
  }
  return { cv: out, removed };
}

/** Same rule for short text lists (the polish suggestion: summary and bullets). */
export function scrubLines(lines: string[]): string[] {
  return lines.filter((l) => !isProtectedDetail(l));
}

export function scrubText(text: string): string {
  const parts = text.split(/(?<=[.!?])\s+/);
  return parts.filter((s) => !isProtectedDetail(s)).join(" ");
}
