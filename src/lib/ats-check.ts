/**
 * Free ATS readiness check for a CV — deterministic rules only, no AI (AI runs only
 * after payment). Runs in the visitor's browser; the file is never uploaded.
 * Each check states what it looked for, what was found, and exactly what to do about it,
 * so a visitor with no HR background knows the next step (Oded, 5.11.2026: "no
 * recommendations at the end, hard to understand what to do").
 */
import { findIlPhones } from "./il-phone.ts";
import { isProtectedDetail } from "./cv-israeli-rules.ts";

export interface AtsCheck {
  id: string;
  ok: boolean;
  title: string;
  /** What was found, in plain words. */
  detail: string;
  /** What to do, as one instruction. Set when the check failed (or advice applies). */
  fix?: string;
  /** A short example of the fix. */
  example?: string;
  /** Advice only: shown, but not counted in the passed total. */
  advice?: boolean;
}

export interface AtsResult {
  checks: AtsCheck[];
  passed: number;
  words: number;
  /** What the check read from the CV, so the visitor can see it read correctly. */
  found: { name?: string; email?: string; phone?: string };
  /** One plain sentence: how the CV stands. */
  verdict: { level: "good" | "fix" | "unreadable"; text: string };
  /** Whether the text looks like an actual CV rather than unrelated prose. */
  looksLikeCv?: boolean;
  /** The fixes, most important first (failed checks, then advice). */
  actions: string[];
}

const HEADINGS: Array<{ name: string; re: RegExp }> = [
  { name: "ניסיון תעסוקתי", re: /ניסיון\s*(תעסוקתי|מקצועי)?|נסיון|experience|employment|work history/i },
  { name: "השכלה", re: /השכלה|לימודים|education/i },
  { name: "כישורים", re: /כישורים|מיומנויות|יכולות|skills/i },
];

/** Order of importance when listing what to fix: an unread contact detail costs the interview. */
const PRIORITY = ["readable", "phone", "email", "headings", "dates", "symbols", "length", "achievements", "summary", "sensitive", "service"];

/** Oded, 19.12.2026: pasted text that is too short is not "an image or a scan"; that message is only for an
 *  uploaded file with no readable text. */
export const ATS_MIN_CHARS = 200;
export const ATS_SHORT_PASTE_MSG = "הטקסט קצר מדי לבדיקה. הדביקו את כל קורות החיים (לפחות 200 תווים)";

/** What to tell the visitor before running the check, or null when the text can be checked.
 *  Empty input gets null too (the page has its own "upload or paste first" line). */
export function atsPasteProblem(raw: string, fromFile: boolean): string | null {
  const len = raw.replace(/\u00A0/g, " ").trim().length;
  if (fromFile || len === 0 || len >= ATS_MIN_CHARS) return null;
  return ATS_SHORT_PASTE_MSG;
}

export function checkAts(raw: string, opts: { source?: "file" | "paste" } = {}): AtsResult {
  const source = opts.source ?? "file";
  const text = raw.replace(/\u00A0/g, " ").trim();
  const words = text ? text.split(/\s+/).filter(Boolean).length : 0;
  const checks: AtsCheck[] = [];
  const found: AtsResult["found"] = {};

  const readable = text.length >= ATS_MIN_CHARS;
  if (!readable && source === "paste") {
    checks.push({ id: "readable", ok: false, title: "המערכת מצליחה לקרוא את הטקסט", detail: ATS_SHORT_PASTE_MSG });
    return {
      checks,
      passed: 0,
      words,
      found,
      verdict: { level: "unreadable", text: ATS_SHORT_PASTE_MSG },
      actions: [],
    };
  }
  checks.push({
    id: "readable",
    ok: readable,
    title: "המערכת מצליחה לקרוא את הטקסט",
    detail: readable ? `נקראו ${words.toLocaleString("he-IL")} מילים.` : "כמעט לא נקרא טקסט מהקובץ.",
    fix: readable
      ? undefined
      : "הקובץ הוא כנראה תמונה או סריקה, ומערכות סינון לא קוראות תמונות. פתחו את קורות החיים ב-Word (או ב-Google Docs) ושמרו מחדש: קובץ ← שמירה בשם ← PDF.",
  });
  if (!readable) {
    return {
      checks,
      passed: 0,
      words,
      found,
      verdict: { level: "unreadable", text: "מערכת סינון לא תצליח לקרוא את קורות החיים האלה, כך שהם עלולים להיפסל עוד לפני שאדם יראה אותם. זה הדבר הראשון לתקן." },
      actions: [checks[0].fix!],
    };
  }

  const emailMatch = text.match(/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/);
  if (emailMatch) found.email = emailMatch[0];
  const lines = text.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  for (const line of lines.slice(0, 6)) {
    const cleaned = line
      .replace(/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g, "")
      .replace(/(?:\+?972|0)[-\s.()]*5\d[-\s.\d]{6,10}/g, "")
      .replace(/[|·•]+/g, " ")
      .replace(/\s+/g, " ")
      .trim();
    const parts = cleaned.split(" ").filter((w) => /^[\p{L}'"-]{2,20}$/u.test(w));
    if (
      parts.length >= 2 &&
      parts.length <= 4 &&
      !/^(קורות\s*חיים|ניסיון|השכלה|כישורים|תקציר|curriculum\s*vitae|resume|cv)$/i.test(cleaned)
    ) {
      found.name = parts.join(" ");
      break;
    }
  }
  checks.push({
    id: "email",
    ok: !!emailMatch,
    title: "כתובת מייל",
    detail: emailMatch ? `נמצאה: ${emailMatch[0]}` : "לא נמצאה כתובת מייל כטקסט.",
    fix: emailMatch ? undefined : "כתבו את המייל במילים בראש העמוד, ליד השם. אייקון של מעטפה או קישור בלי הכתובת עצמה לא נקראים.",
    example: emailMatch ? undefined : "israel.israeli@gmail.com",
  });

  const phones = findIlPhones(text);
  if (phones[0]) found.phone = phones[0].phone;
  checks.push({
    id: "phone",
    ok: phones.length > 0,
    title: "מספר טלפון",
    detail: phones.length ? `נמצא: ${phones.map((p) => p.phone).join(", ")}` : "לא נמצא מספר טלפון ישראלי בטקסט.",
    fix: phones.length ? undefined : "כתבו את הנייד בספרות, בראש העמוד ליד השם והמייל. אם הוא מופיע רק בתוך תמונה, אייקון או תיבת טקסט מעוצבת, מערכת הסינון לא רואה אותו.",
    example: phones.length ? undefined : "נייד: 052-1234567",
  });

  const foundHeadings = HEADINGS.filter((h) => h.re.test(text)).map((h) => h.name);
  const missing = HEADINGS.filter((h) => !foundHeadings.includes(h.name)).map((h) => h.name);
  checks.push({
    id: "headings",
    ok: foundHeadings.length >= 2,
    title: "כותרות פרקים מוכרות",
    detail: missing.length ? `חסרות כותרות: ${missing.join(", ")}.` : "נמצאו כותרות ניסיון, השכלה וכישורים.",
    fix: missing.length
      ? `הוסיפו כותרת נפרדת לכל פרק, במילים הרגילות שמערכות הסינון מחפשות: ${missing.map((m) => `«${m}»`).join(", ")}. כותרות יצירתיות כמו «המסע שלי» לא מזוהות.`
      : undefined,
  });

  const years = new Set(text.match(/\b(19[6-9]\d|20[0-4]\d)\b/g) ?? []);
  checks.push({
    id: "dates",
    ok: years.size >= 2,
    title: "תאריכים לתפקידים",
    detail: years.size >= 2 ? `נמצאו ${years.size} שנים שונות.` : "כמעט אין שנים בטקסט.",
    fix: years.size >= 2 ? undefined : "כתבו ליד כל תפקיד שנת התחלה ושנת סיום. בלי שנים המערכת לא יודעת כמה ניסיון יש לכם, ומסננת לפי זה.",
    example: years.size >= 2 ? undefined : "2021–2024 · סוכן שטח, חברת מזון בע״מ",
  });

  const lengthOk = words >= 150 && words <= 1200;
  checks.push({
    id: "length",
    ok: lengthOk,
    title: "אורך",
    detail: words < 150 ? `${words} מילים — קצר מאוד.` : words > 1200 ? `${words} מילים — ארוך מאוד.` : `${words} מילים — אורך מקובל.`,
    fix: lengthOk
      ? undefined
      : words < 150
        ? "הוסיפו לכל תפקיד 2-4 שורות: מה עשיתם ומה השגתם. המערכת מחפשת מילים מהמודעה, ובטקסט קצר אין לה מה למצוא."
        : "קצרו לעמוד עד שניים: השאירו את 10-15 השנים האחרונות ואת מה שרלוונטי למשרה, ומחקו תיאורים חוזרים.",
  });

  const odd = (text.match(/[\uE000-\uF8FF\u{1F300}-\u{1FAFF}☀-➿]/gu) ?? []).length;
  checks.push({
    id: "symbols",
    ok: odd <= 3,
    title: "סמלים ואייקונים",
    detail: odd <= 3 ? "אין כמעט אייקונים מיוחדים." : `נמצאו ${odd} סמלים או אייקונים.`,
    fix: odd <= 3 ? undefined : "החליפו אייקונים (טלפון, מעטפה, כוכבים לדירוג כישורים) במילים. מערכת סינון קוראת אותם כתווים משובשים, ולפעמים מפספסת בגללם את הפרטים שלידם.",
    example: odd <= 3 ? undefined : "במקום ☎ 052-1234567 כתבו: נייד: 052-1234567",
  });

  // Advice only (never lowers the score).
  const numbers = (text.match(/\d[\d,.]*\s*(%|אחוז|₪|ש["״]?ח|מיליון|אלף|לקוחות|נקודות|סניפים)/g) ?? []).length;
  checks.push({
    id: "achievements",
    ok: numbers >= 2,
    advice: true,
    title: "טיפ: הישגים במספרים",
    detail: numbers >= 2 ? `נמצאו ${numbers} הישגים עם מספרים. מצוין: זה מה שמגייסים מחפשים.` : "כמעט אין הישגים במספרים.",
    fix: numbers >= 2 ? undefined : "לכל תפקיד, כתבו לפחות הישג אחד עם מספר: אחוז גידול, היקף מכירות, מספר לקוחות שפתחתם. משפט עם מספר משכנע יותר מתיאור כללי.",
    example: numbers >= 2 ? undefined : "הגדלתי את המכירות בטריטוריה ב-18% בשנה, ופתחתי 35 לקוחות חדשים",
  });
  const summary = /תקציר|פרופיל|על\s*עצמי|קצת\s*עליי|summary|profile|objective/i.test(text);
  checks.push({
    id: "summary",
    ok: summary,
    advice: true,
    title: "טיפ: תקציר בראש העמוד",
    detail: summary ? "יש פסקת תקציר או פרופיל." : "לא נמצאה פסקת תקציר בראש העמוד.",
    fix: summary ? undefined : "הוסיפו מתחת לשם 2-3 שורות: מי אתם, כמה שנות ניסיון, ובמה אתם חזקים. מגייס קורא את השורות האלה ראשונות, ולפעמים רק אותן.",
    example: summary ? undefined : "סוכן שטח עם 8 שנות ניסיון בענף המזון, פתיחת לקוחות וניהול קו חלוקה בצפון",
  });
  const service = /שירות\s*(צבאי|לאומי|אזרחי)|צה["״']?ל|צבא(?![\p{L}])|IDF|military service|national service/iu.test(text);
  checks.push({
    id: "service",
    ok: service,
    advice: true,
    title: "טיפ: שירות צבאי או לאומי",
    detail: service ? "נמצא אזכור לשירות. מקובל לכתוב חיל ותפקיד ושנים, בשורה אחת." : "לא נמצא שירות צבאי או לאומי.",
    // Many candidates did not serve; that is never a defect, so the tip only covers those who did.
    fix: service ? undefined : "אם שירתם (צבאי, לאומי או אזרחי), הוסיפו שורה אחת: חיל או מסגרת, תפקיד ושנים. אם לא שירתם, לא כותבים על זה כלום, וזה בסדר גמור.",
    example: service ? undefined : "2012–2015 · שירות צבאי, חיל האוויר, מש״קית מבצעים",
  });
  // Details an Israeli CV leaves out (cv-israeli-rules.ts, the same list the CV service enforces).
  const sensitiveLines = text.split(/\n|(?<=[.!?])\s+/).filter((l) => isProtectedDetail(l)).map((l) => l.trim().slice(0, 60));
  const sensitive = sensitiveLines.length > 0;
  checks.push({
    id: "sensitive",
    ok: !sensitive,
    advice: true,
    title: "טיפ: פרטים שלא כותבים בקורות חיים בישראל",
    detail: sensitive ? `נמצא: ${sensitiveLines.slice(0, 3).join(" · ")}` : "אין גיל, מצב משפחתי, תעודת זהות, פרופיל צבאי או פרטים דומים. מצוין.",
    fix: sensitive
      ? "מחקו גיל ותאריך לידה, מצב משפחתי וילדים, תעודת זהות, כתובת מלאה (השאירו רק עיר), פרופיל צבאי, ציפיות שכר ו\"ממליצים לפי בקשה\". אין בהם צורך, והם חושפים אתכם להטיה. אם לא שירתתם, לא כותבים על זה."
      : undefined,
  });
  const scored = checks.filter((c) => !c.advice);
  const passed = scored.filter((c) => c.ok).length;
  const failed = scored.filter((c) => !c.ok);
  const adviceTips = checks.filter((c) => c.advice && c.fix);
  const rank = (c: AtsCheck) => PRIORITY.indexOf(c.id);
  const actions = [...failed.sort((a, b) => rank(a) - rank(b)), ...adviceTips.sort((a, b) => rank(a) - rank(b))]
    .map((c) => c.fix!)
    .filter(Boolean);

  const looksLikeCv =
    foundHeadings.length > 0 ||
    years.size > 0 ||
    !!emailMatch ||
    phones.length > 0 ||
    /קורות\s*חיים|resume|cv|משרה|עבודה/i.test(text);

  const missingPhone = failed.some((c) => c.id === "phone");
  const missingEmail = failed.some((c) => c.id === "email");
  const contactMissing = missingPhone || missingEmail;
  const contactMissingMsg =
    missingPhone && missingEmail
      ? "המערכת לא מצאה דרך ליצור איתכם קשר."
      : missingPhone
        ? "המערכת לא מצאה מספר טלפון."
        : "המערכת לא מצאה כתובת אימייל.";
  const totalToFix = actions.length;
  const verdictPrefix = !looksLikeCv ? "זה לא נראה כמו קורות חיים (חסרים פרטים, כותרות ותאריכי תפקידים). " : "";
  const extraAdviceNote =
    failed.length > 0 && adviceTips.length > 0
      ? ` (ובנוסף ${adviceTips.length === 1 ? "טיפ אחד" : `${adviceTips.length} טיפים`} לשיפור)`
      : "";
  const countPhrase =
    totalToFix === 1
      ? "יש דבר אחד שכדאי לתקן לפני ששולחים"
      : `יש ${failed.length === 1 ? "נושא אחד" : `${failed.length} נושאים`} לתיקון${extraAdviceNote} — סך הכל ${totalToFix} סעיפים למטה`;

  const verdict: AtsResult["verdict"] = failed.length === 0
    ? { level: "good", text: "קורות החיים קריאים למערכות סינון: הפרטים, הכותרות והתאריכים נמצאו. כדי לבלוט יותר, כדאי לעבור על הטיפים." }
    : contactMissing
      ? { level: "fix", text: `${verdictPrefix}מערכת סינון תקרא את קורות החיים, אבל ${countPhrase}. החשוב ביותר: ${contactMissingMsg}` }
      : { level: "fix", text: `${verdictPrefix}מערכת סינון תקרא את קורות החיים, אבל ${countPhrase}.` };

  return { checks, passed, words, found, verdict, actions, looksLikeCv };
}
