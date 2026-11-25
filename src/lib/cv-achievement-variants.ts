/**
 * "Upgrade to a measurable achievement": the prompt, the parser and the no-key sample.
 * Hard rule: no invented numbers, names or facts. A number the customer did not
 * give becomes the placeholder [__] for the customer to fill in.
 */
import { unwrapJson } from "./ai-generate.ts";

export const ACHIEVEMENT_INPUT_MAX = 600;
const VARIANT_MAX = 300;

export function buildAchievementPrompt(input: { text: string; role?: string }): { system: string; user: string } {
  const system = [
    "אתה עורך קורות חיים בעברית. המשימה: לנסח מחדש הישג אחד שהלקוח כתב, כהישג מדיד במבנה: פעולה + היקף + תוצאה.",
    "החזר בדיוק 3 ניסוחים שונים, בעברית, משפט אחד קצר לכל ניסוח (עד 300 תווים).",
    "כלל מחייב: אסור להמציא מספרים, אחוזים, סכומים, שמות, חברות, לקוחות או עובדות. כל מספר שלא מופיע בטקסט של הלקוח מוחלף בסימן [__] בדיוק, כדי שהלקוח ימלא בעצמו.",
    "אסור לכתוב מספרים במילים (למשל שלושה, פי שניים, עשרות, מחצית). מספר שלא ניתן הוא [__] בלבד.",
    "השתמש רק במידע שמופיע בטקסט. אל תוסיף תחומי אחריות או תוצאות שלא נכתבו.",
    "כל ניסוח חייב להיות מדיד: לפחות שני מקומות [__] (למשל היקף, אחוז, סכום, מספר לקוחות או פרק זמן), אלא אם המספרים כבר מופיעים בטקסט של הלקוח.",
    "עברית פשוטה ותקנית של קורות חיים, בגוף ראשון ובזמן עבר. בלי מילים מליציות או צירופים לא טבעיים.",
    'דוגמה. קלט: "הגדלתי מכירות ללקוחות קיימים". פלט אפשרי: "הגדלתי את המכירות ללקוחות קיימים ב-[__]% תוך [__] חודשים".',
    'החזר JSON בלבד, בלי הסברים: {"variants":["...","...","..."]}',
  ].join("\n");
  const role = input.role?.trim();
  const user = `${role ? `תפקיד: ${role}\n` : ""}ההישג כפי שהלקוח כתב:\n${input.text.trim().slice(0, ACHIEVEMENT_INPUT_MAX)}`;
  return { system, user };
}

// Hebrew number / ratio words. A variant using one that the input does not contain is rejected.
const HEBREW_NUMBER_WORDS = [
  "אחד", "אחת", "שניים", "שתיים", "שני", "שתי", "שלוש", "שלושה", "ארבע", "ארבעה", "חמש", "חמישה",
  "שש", "שישה", "שבע", "שבעה", "שמונה", "תשע", "תשעה", "עשר", "עשרה", "עשרים", "שלושים", "ארבעים", "חמישים",
  "שישים", "שבעים", "שמונים", "תשעים", "מאה", "מאות", "מאתיים", "אלף", "אלפיים", "אלפים", "מיליון", "מיליארד",
  "כפול", "כפולה", "מחצית", "חצי", "רבע", "עשרות",
];
const HEBREW_NUMBER_RE = new RegExp(
  `(?<![\u05D0-\u05EA])[ובלהמכש]{0,3}(${HEBREW_NUMBER_WORDS.join("|")})(?![\u05D0-\u05EA])|(?<![\u05D0-\u05EA])[ובלהמכש]{0,2}פי\\s+(?:${HEBREW_NUMBER_WORDS.join("|")})(?![\u05D0-\u05EA])`,
  "g",
);

/** Number words (base form) found in the text, whole-word, with optional Hebrew prefixes. */
export function hebrewNumberWords(s: string): string[] {
  const out: string[] = [];
  for (const m of s.matchAll(HEBREW_NUMBER_RE)) {
    out.push((m[1] ?? m[0].replace(/^[ובלהמכש]{0,2}פי\s+/, "")).trim());
  }
  return out;
}

function digitSequences(s: string): string[] {
  return s.match(/\d+(?:[.,]\d+)*/g) ?? [];
}

/** Returns 3 clean variants, or null when the reply is malformed or contains a number that is not in the input. */
export function parseAchievementVariants(raw: string, input: string): string[] | null {
  let parsed: unknown;
  try {
    parsed = JSON.parse(unwrapJson(raw));
  } catch {
    return null;
  }
  const list = (parsed as { variants?: unknown } | null)?.variants;
  if (!Array.isArray(list) || list.length !== 3) return null;
  const allowed = new Set(digitSequences(input));
  const allowedWords = new Set(hebrewNumberWords(input));
  const out: string[] = [];
  for (const v of list) {
    if (typeof v !== "string") return null;
    const s = v.trim();
    if (!s || s.length > VARIANT_MAX) return null;
    for (const d of digitSequences(s)) {
      if (!allowed.has(d)) return null;
    }
    for (const w of hebrewNumberWords(s)) {
      if (!allowedWords.has(w)) return null;
    }
    out.push(s);
  }
  return out;
}

/** Deterministic sample for when there is no key: reuses the customer's text, adds only [__] placeholders. */
export function sampleAchievementVariants(input: string): string[] {
  const t = input.trim().replace(/\s+/g, " ").replace(/[.\s]+$/, "").slice(0, 200);
  // The three sample sentences below are provisional wording.
  return [
    `${t}, בהיקף של [__] לקוחות, ובתוצאה של [__]%`,
    `${t}: [__] עסקאות ברבעון, מחזור של [__] ₪`,
    `${t}, ועמדתי ב-[__]% מהיעד שהוגדר לי`,
  ];
}
