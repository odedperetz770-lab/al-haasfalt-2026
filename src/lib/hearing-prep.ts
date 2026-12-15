/**
 * הכנה לדיון (GoReady): builds a 30-second opening from the user's own words, picks the
 * hardest likely questions for the case type and points each one at the user's facts.
 * Preparation only: nothing here predicts an outcome or tells the court what to decide.
 */

export type CaseKind = "debt" | "commissions" | "employment" | "consumer" | "other";

export const CASE_KINDS: Record<CaseKind, string> = {
  debt: "חוב שלא שולם (חשבונית, הזמנה)",
  commissions: "עמלות או בונוסים שלא שולמו",
  employment: "שכר, פיטורים או זכויות עבודה",
  consumer: "מוצר או שירות שלא סופק כמו שסוכם",
  other: "אחר",
};

export interface StoryInput {
  kind: CaseKind;
  who: string;
  happened: string;
  ask: string;
  keyDoc: string;
  timeline: Array<{ date: string; event: string; doc: string }>;
}

export interface HardQuestion {
  q: string;
  pointer: string;
  /** True when the story is missing what this answer needs. */
  gap: boolean;
}

const WORDS_PER_SECOND = 2.3;

export function buildOpening(s: StoryInput): { text: string; words: number; seconds: number; tooLong: boolean } {
  const clean = (t: string) => t.trim().replace(/\s+/g, " ").replace(/[.\s]+$/, "");
  const parts = [
    "כבוד בית המשפט,",
    s.who.trim() ? `${clean(s.who)}.` : "",
    s.happened.trim() ? `${clean(s.happened)}.` : "",
    s.keyDoc.trim() ? `זה מופיע ב${clean(s.keyDoc)}.` : "",
    s.ask.trim() ? `לכן אני מבקש/ת ${clean(s.ask)}.` : "",
  ].filter(Boolean);
  const text = parts.join(" ");
  const words = text.split(/\s+/).filter(Boolean).length;
  const seconds = Math.round(words / WORDS_PER_SECOND);
  return { text, words, seconds, tooLong: seconds > 35 };
}

const hasDate = (t: string) => /\d{1,2}[./-]\d{1,2}(?:[./-]\d{2,4})?|(?:19|20)\d{2}/.test(t);
const hasAmount = (t: string) => /\d[\d,.]*\s*(?:₪|ש["״']?ח|שקל(?:ים)?|אלף)/.test(t);

export function hardQuestions(s: StoryInput): HardQuestion[] {
  const all = [s.happened, s.ask, s.keyDoc, ...s.timeline.map((r) => `${r.date} ${r.event} ${r.doc}`)].join(" ");
  const datedRows = s.timeline.filter((r) => r.date && r.event).length;
  const docRows = s.timeline.filter((r) => r.doc.trim()).length;
  const base: HardQuestion[] = [
    {
      q: "מה בדיוק סוכם, ואיפה זה כתוב?",
      pointer: s.keyDoc.trim() ? `הפנו ל${s.keyDoc.trim()} ולסעיף או לשורה המדויקים בו.` : "בחרו את המסמך המרכזי (הסכם, הזמנה, הודעה) וסמנו בו את השורה.",
      gap: !s.keyDoc.trim(),
    },
    {
      q: "איך הגעתם לסכום שאתם מבקשים?",
      pointer: hasAmount(all) ? "הציגו את החישוב שורה אחר שורה, עם המסמך שמאחורי כל מספר." : "כתבו את הסכום ואת החישוב שלו (קרן, תשלומים, ריבית) על דף אחד.",
      gap: !hasAmount(all),
    },
    {
      q: "למה חיכיתם עד עכשיו? מתי פניתם לצד השני?",
      pointer: datedRows >= 2 ? "עברו על ציר הזמן: התאריכים של הפניות והתשובות." : "הוסיפו לציר הזמן את תאריכי הפניות (מייל, וואטסאפ, מכתב).",
      gap: datedRows < 2 && !hasDate(all),
    },
    {
      q: "מה הצד השני טוען, ומה התשובה שלכם לזה?",
      pointer: "כתבו את הטענה שלהם במשפט אחד, ולידה את המסמך או העובדה שעונים עליה.",
      gap: false,
    },
    {
      q: "ניסיתם להגיע להסדר?",
      pointer: docRows ? "אם הייתה הצעה או פנייה, ציינו את התאריך ואת הנספח." : "אם הייתה פנייה לפני הדיון, הוסיפו אותה לציר הזמן עם תאריך.",
      gap: false,
    },
  ];
  const extra: Partial<Record<CaseKind, HardQuestion>> = {
    debt: { q: "האם הסחורה או השירות סופקו במלואם?", pointer: "תעודת משלוח, חתימה על קבלה או אישור ביצוע.", gap: false },
    commissions: { q: "לפי איזה נוסח עמלות חישבתם, ועל אילו עסקאות?", pointer: "נספח העמלות החתום ודוח המכירות של התקופה, שורה מול שורה.", gap: false },
    employment: { q: "מה היה כתוב בתלושים, ומה לדעתכם חסר בהם?", pointer: "התלושים הרלוונטיים, עם סימון של השורה החסרה.", gap: false },
    consumer: { q: "מתי גיליתם את הבעיה, ומה עשיתם מיד?", pointer: "תמונות עם תאריך, ההודעה הראשונה לעסק ותשובתו.", gap: false },
  };
  const e = extra[s.kind];
  // Five questions: the kind-specific one replaces the least specific general one.
  return e ? [base[0], base[1], base[2], e, base[3]] : base;
}

export const DONT_SAY: string[] = [
  "לא לנחש. אם אינכם זוכרים, אפשר לומר: \"אני לא זוכר/ת בדיוק, זה מופיע בנספח...\".",
  "לא להגדיל סכומים או להוסיף טענות שלא מופיעות בכתב התביעה או ההגנה.",
  "לא לקטוע את השופט/ת או את הצד השני. רושמים, ומשיבים כשמקבלים את רשות הדיבור.",
  "לא לתקוף את הצד השני באופן אישי. מדברים על מה שקרה ועל המסמכים.",
  "לא לומר \"כולם עושים את זה\" או \"זה ידוע\". אומרים מה ראיתם ואיפה זה כתוב.",
  "לא להסכים בלחץ לגרסה שאינה נכונה. אפשר לבקש רגע לבדוק את המסמך.",
];

export const HEARING_DAY: string[] = [
  "שלושה עותקים מודפסים של כל מסמך: לבית המשפט, לצד השני ולכם.",
  "רשימת הנספחים בראש התיק, באותו מספור שבכתב התביעה או ההגנה.",
  "תעודה מזהה.",
  "דף ציר הזמן ודף הפתיח של 30 השניות.",
  "החישוב המודפס של הסכום.",
  "עדים יודעים את התאריך, השעה והכתובת.",
  "להגיע 30 דקות לפני, לבדוק את מספר האולם, טלפון על שקט.",
];
