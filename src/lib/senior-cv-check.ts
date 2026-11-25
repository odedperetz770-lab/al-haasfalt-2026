/**
 * Senior sales CV check (executive track). Runs on the visitor's device only:
 * flags empty phrases recruiters skip, and the numbers a senior sales CV is
 * expected to show. Suggestions only; nothing is rewritten or invented.
 */

export interface BuzzwordFlag {
  phrase: string;
  tip: string;
}

export interface SignalCheck {
  id: "revenue" | "team" | "growth" | "territory" | "clients" | "period";
  label: string;
  found: boolean;
  hint: string;
}

export interface SeniorCvReport {
  buzzwords: BuzzwordFlag[];
  signals: SignalCheck[];
  numbers: number;
  words: number;
}

/** Phrases that say nothing about results. Hebrew and English, matched case-insensitively. */
const BUZZWORDS: Array<{ re: RegExp; phrase: string; tip: string }> = [
  { re: /שחקן\s*(?:של\s*)?צוות|team\s*player/i, phrase: "שחקן צוות", tip: "כתבו כמה אנשים הובלתם או עם אילו מחלקות עבדתם, ומה יצא מזה." },
  { re: /מוטיבציה\s*גבוהה|highly\s*motivated/i, phrase: "מוטיבציה גבוהה", tip: "הראו את זה במספר: יעד שעברתם, ובכמה." },
  { re: /עבודה\s*תחת\s*לחץ|work(?:ing)?\s*under\s*pressure/i, phrase: "עבודה תחת לחץ", tip: "תנו מקרה אחד: מה היה הלחץ ומה הייתה התוצאה." },
  { re: /ראש\s*גדול/i, phrase: "ראש גדול", tip: "תארו החלטה שקיבלתם לבד ומה היא הניבה." },
  { re: /יחסי\s*אנוש\s*מצוינים|excellent\s*interpersonal/i, phrase: "יחסי אנוש מצוינים", tip: "שמרו לראיון. בקו״ח עדיף: כמה לקוחות מפתח ניהלתם ולכמה זמן." },
  { re: /אוריינטציה\s*(?:עסקית|שיווקית)|business\s*oriented/i, phrase: "אוריינטציה עסקית", tip: "החליפו בתוצאה עסקית: מחזור, רווחיות, נתח מדף." },
  { re: /חשיבה\s*מחוץ\s*לקופסה|out\s*of\s*the\s*box/i, phrase: "חשיבה מחוץ לקופסה", tip: "תארו את הרעיון עצמו ומה הוא שינה במספרים." },
  { re: /דינמי|dynamic/i, phrase: "דינמי", tip: "מילה שלא נבדקת. עדיף לתאר שינוי שהובלתם." },
  { re: /תודעת\s*שירות\s*גבוהה|customer[-\s]*oriented/i, phrase: "תודעת שירות גבוהה", tip: "הראו שימור: אחוז חידוש חוזים או לקוחות שנשארו." },
  { re: /יכולת\s*למידה\s*מהירה|fast\s*learner/i, phrase: "יכולת למידה מהירה", tip: "כתבו תוך כמה זמן הגעתם ליעד בתפקיד חדש." },
  { re: /results?[-\s]*driven|מונע(?:ת)?\s*תוצאות/i, phrase: "מונע תוצאות", tip: "את התוצאות עצמן: מספר, אחוז, תקופה." },
  { re: /\bsynergy\b|סינרגיה/i, phrase: "סינרגיה", tip: "מה בדיוק חיברתם ומה זה הוסיף למכירות." },
];

const SIGNALS: Array<{ id: SignalCheck["id"]; label: string; re: RegExp; hint: string }> = [
  { id: "revenue", label: "מחזור / תקציב / P&L", re: /מחזור|הכנסות|תקציב|P&L|רווח|revenue|turnover|budget|₪|ש"ח|מיליון|מלש"ח|\bM\b|million/i, hint: "על איזה היקף כספי הייתם אחראים? (למשל: מחזור שנתי של 40 מיליון ₪)" },
  { id: "team", label: "גודל הצוות", re: /\d+\s*(?:סוכנים|אנשי\s*מכירות|עובדים|מנהלים|כפופים)|צוות\s*של\s*\d+|team\s*of\s*\d+|\d+\s*(?:reps|direct\s*reports|people)/i, hint: "כמה אנשים ניהלתם, ישירות ובעקיפין?" },
  { id: "growth", label: "גידול באחוזים", re: /\d+(?:\.\d+)?\s*%|אחוז/i, hint: "בכמה אחוז גדלתם, ומול איזו תקופה?" },
  { id: "territory", label: "טריטוריה / ערוץ", re: /אזור|ארצי|צפון|דרום|מרכז|טריטוריה|ערוץ|רשתות|מסחר\s*מסורתי|קמעונאות|territory|region|channel|national/i, hint: "איזה אזור או ערוץ הייתה האחריות שלכם?" },
  { id: "clients", label: "לקוחות מפתח", re: /לקוחות\s*מפתח|key\s*accounts|רשת(?:ות)?\s*(?:שיווק|מזון)|\d+\s*לקוחות|KAM/i, hint: "כמה לקוחות מפתח, ואילו סוגים (רשתות, מפיצים, ארגונים)?" },
  { id: "period", label: "תקופות ברורות", re: /(?:19|20)\d{2}/, hint: "שנים לכל תפקיד, כדי שיראו רצף והתקדמות." },
];

export function checkSeniorCv(text: string): SeniorCvReport {
  const t = String(text ?? "");
  const buzzwords: BuzzwordFlag[] = [];
  for (const b of BUZZWORDS) if (b.re.test(t)) buzzwords.push({ phrase: b.phrase, tip: b.tip });
  const signals = SIGNALS.map((s) => ({ id: s.id, label: s.label, found: s.re.test(t), hint: s.hint }));
  const numbers = (t.match(/\d[\d,.]*/g) ?? []).filter((n) => !/^(?:19|20)\d{2}$/.test(n)).length;
  const words = t.trim() ? t.trim().split(/\s+/).length : 0;
  return { buzzwords, signals, numbers, words };
}
