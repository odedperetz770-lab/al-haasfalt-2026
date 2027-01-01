/**
 * The AI step of the CV upgrade (cv_polish / cv_executive), on Claude (task "cv_rewrite", the heavy tier).
 *
 * 1.1.2027: until now the model wrote a summary and up to three bullets, and the jobs themselves were delivered
 * as the customer typed them. The customer pays for a rewrite, so now every job is rewritten:
 *   1. polishStructurePrompt: the uploaded file + the form -> one CvData with every job and every fact
 *   2. polishRewritePrompt:   that CvData -> every job, the summary and the skills rewritten for the requested role
 * The caller removes any line with a fact that is not in the source (finalizePolishedCv), so nothing is invented.
 * coverLetterPrompt: the cover letter a customer can ask for in the form.
 */
import type { CvData } from "./cv-model";
import { ISRAELI_CV_RULES_HE, isProtectedDetail } from "./cv-israeli-rules";
import { restoreCvOmissions } from "./cv-deliverable-check";
import { checkNoInvention } from "./cv-job-match";
import { CV_JSON_SCHEMA, stripInventions } from "./cv-custom-ai";

/** Used by the local simulation (DOC_AI_FIXTURE), see mockCvPolishSuggestion. */
export interface CvPolishAiSuggestion {
  summary: string;
  actionBullets: string[];
  skillsKeywords: string[];
}

export interface CvPolishSource {
  /** Text of the uploaded CV (may be empty or badly ordered when it came out of a PDF). */
  cvText: string;
  /** Everything the customer filled in the form, as labelled lines. */
  intakeContext: string;
  /** "מה הכי חשוב לך שנדגיש". */
  highlights: string;
  hasFile: boolean;
}

const NO_INVENTION_HE = `כללי ברזל:
- אסור להמציא: ניסיון, מעסיקים, תפקידים, תארים, כלים, תאריכים, מספרים, אחוזים או הישגים שלא מופיעים במקור. אסור גם לחשב מספר חדש (למשל סך שנות ניסיון) שלא כתוב במקור.
- אם חסר מידע, משאירים חסר. לא מנחשים.`;

const LANGUAGE_HE = `הפלט בעברית ("lang":"he"), גם אם המקור בשפה אחרת. שמות חברות, מוצרים ותוכנות נשארים כפי שהם כתובים במקור. שמות תפקידים, כישורים והשכלה בעברית. תוכנות ומערכות שכתובות באנגלית נכתבות ב-tools ולא ב-skills.`;

export function polishStructurePrompt(src: CvPolishSource): { system: string; prompt: string } {
  return {
    system: `אתה עורך קורות חיים. בשלב הזה אתה רק אוסף את כל העובדות למבנה JSON אחד, לפי הסכמה, ומחזיר JSON בלבד.
${NO_INVENTION_HE}
${LANGUAGE_HE}`,
    prompt: `אסוף את כל העובדות מקורות החיים ומהטופס למבנה אחד.
סכמה: ${CV_JSON_SCHEMA}
- work: כל תפקיד שמופיע בקובץ או בטופס, בלי לדלג. תפקיד שמופיע בשניהם נכתב פעם אחת. אם יש סתירה, הטופס קובע, ושם המעסיק והתפקיד נכתבים כמו בטופס.
- highlights: כל מה שכתוב על התפקיד (תיאור, תחומי אחריות, הישגים), עד 8 שורות, כל עובדה וכל מספר נשמרים.
- achievements: עד 4 הישגים מספריים שכבר כתובים במקור. אם אין, רשימה ריקה.
- education, languages, service (שירות צבאי או לאומי, שורה אחת), extras (רישיון נהיגה, רכב, זמינות): רק מה שכתוב.
- תאריכים: YYYY-MM אם יש חודש, אחרת YYYY. תפקיד נוכחי: endDate ריק.
${src.hasFile ? "קובץ קורות החיים המקורי מצורף והוא המקור הקובע לשנים, למספרים ולסדר. הטקסט שלמטה חולץ אוטומטית ועלול להכיל שורות מחוברות או מספרים בסדר הפוך.\n" : ""}
טקסט קורות החיים:
<<<
${src.cvText.slice(0, 40_000) || "(לא חולץ טקסט)"}
>>>
נתוני הטופס:
<<<
${src.intakeContext.slice(0, 12_000) || "(אין)"}
>>>`,
  };
}

export function polishRewritePrompt(base: CvData, args: { track: string; targetRole: string; highlights: string; intakeContext: string }): { system: string; prompt: string } {
  const focus = args.track === "executive"
    ? "מסלול בכירים: להבליט היקף אחריות, תקציב או מחזור, גודל צוות, הובלת שינוי ותוצאות עסקיות, רק כשהם כתובים במקור."
    : args.track === "general"
      ? "מסלול כללי: להבליט מה המועמד עשה בפועל, באיזה היקף ומה יצא מזה. אל תניח תחום (מכירות, שטח או אחר) שלא עולה מהמקור."
      : "מסלול שטח ומכירות: להבליט אזור, סוג לקוחות, גודל תיק, פתיחת לקוחות ועמידה ביעדים, רק כשהם כתובים במקור.";
  return {
    system: `אתה כותב קורות חיים מקצועי. אתה מחזיר JSON בלבד לפי אותה סכמה.
${NO_INVENTION_HE}
${LANGUAGE_HE}
${ISRAELI_CV_RULES_HE}`,
    prompt: `כתוב מחדש את קורות החיים ברמה של כותב קורות חיים מנוסה. הלקוח משלם על שכתוב מלא, ולכן כל תפקיד נכתב מחדש ולא מועתק.
תפקיד מבוקש: ${args.targetRole.slice(0, 120) || "לא צוין, כתוב לפי הניסיון"}
${focus}
- basics.label: כותרת מקצועית קצרה לפי התפקיד המבוקש והניסיון.
- basics.summary: 3 עד 4 משפטים: מי המועמד, במה הוא חזק, ההישג הבולט שכתוב במקור ומה הוא מחפש. בלי סיסמאות.
- work: כל התפקידים שבמקור, באותו סדר. בשני התפקידים האחרונים 3 עד 5 נקודות, ובתפקידים קודמים 1 עד 3. פחות נקודות אם אין מספיק עובדות, ולא ממלאים במשפטים כלליים.
- כל נקודה: פועל בתחילה, מה נעשה, באיזה היקף, ומה התוצאה אם היא כתובה. עד כ-20 מילים. מספר שכתוב במקור חייב להופיע. אין לחזור על אותה עובדה בשתי נקודות.
- skills: 6 עד 12 כישורים שעולים מהמקור, במילים שמעסיקים ומערכות סינון מחפשים לתפקיד הזה.
- לא לשנות מעסיקים, שמות תפקידים, תאריכים והשכלה.
מה הכי חשוב ללקוח להבליט:
${args.highlights.slice(0, 2000) || "(לא צוין)"}
מה שהלקוח כתב בטופס (מותר להשתמש בעובדות האלה):
${args.intakeContext.slice(0, 12_000) || "(אין)"}
קורות החיים (JSON):
${JSON.stringify(base)}`,
  };
}

/**
 * The rewrite, checked against the source: lines with a number or a tool that is not in the source are dropped,
 * and a job, an education line or languages the rewrite lost come back. A job whose every line was dropped gets
 * the customer's own lines back rather than being delivered empty.
 */
export function finalizePolishedCv(base: CvData, rewritten: CvData, sourceText: string): { cv: CvData; removed: string[]; restored: string[] } {
  const { cv: stripped, removed } = stripInventions(base, rewritten, sourceText);
  const { cv, restored } = restoreCvOmissions(base, stripped);
  for (const w of cv.work) {
    if (w.highlights.length) continue;
    const own = base.work.find((o) => o.name === w.name && o.position === w.position && o.startDate === w.startDate);
    if (own?.highlights.length) { w.highlights = [...own.highlights]; restored.push(`lines: ${w.position}`); }
  }
  if (!cv.basics.summary.trim()) cv.basics.summary = base.basics.summary;
  // A Latin-only skill is a product or a system: it belongs under "tools" in a Hebrew CV.
  if (cv.lang === "he") {
    const latin = cv.skills.filter((s) => !/[א-ת]/.test(s));
    const known = new Set((cv.tools ?? []).map((t) => t.toLowerCase()));
    cv.skills = cv.skills.filter((s) => /[א-ת]/.test(s));
    cv.tools = [...(cv.tools ?? []), ...latin.filter((s) => !known.has(s.toLowerCase()))];
  }
  return { cv, removed, restored };
}

export function coverLetterPrompt(cv: CvData, args: { targetRole: string; notes: string; lang: "he" | "en" | "ar" }): { system: string; prompt: string } {
  const language = args.lang === "en" ? "English" : args.lang === "ar" ? "Arabic (Modern Standard, digits 0-9)" : "עברית";
  return {
    system: `אתה כותב מכתב מקדים לקורות חיים. אתה מחזיר JSON בלבד: {"paragraphs": [string]}.
${NO_INVENTION_HE}`,
    prompt: `כתוב מכתב מקדים קצר בשפה: ${language}. 3 עד 4 פסקאות, 120 עד 180 מילים בסך הכול.
פנייה, למה התפקיד מתאים, שתי עובדות חזקות מקורות החיים, וסיום עם בקשה לשיחה. גוף ראשון, טבעי וישיר. בלי מקומות למילוי ובלי סוגריים. חותמים בשם המועמד.
תפקיד מבוקש: ${args.targetRole.slice(0, 120) || cv.basics.label}
מה שהלקוח ביקש לגבי המכתב:
${args.notes.slice(0, 1500) || "(לא צוין)"}
קורות החיים (JSON):
${JSON.stringify({ ...cv, bilingualPartner: undefined, basics: { ...cv.basics, email: undefined, phone: undefined } })}`,
  };
}

/** The letter as plain text, or null when the reply is unusable or states a fact that is not in the source. */
export function parseCoverLetter(raw: string, cv: CvData, sourceText: string): string | null {
  let paragraphs: unknown;
  try { paragraphs = (JSON.parse(raw) as { paragraphs?: unknown })?.paragraphs; } catch { return null; }
  if (!Array.isArray(paragraphs)) return null;
  const clean = paragraphs.filter((p): p is string => typeof p === "string").map((p) => p.trim()).filter(Boolean).slice(0, 8);
  const letter = clean.join("\n\n").slice(0, 3000);
  if (letter.length < 150 || /\[[^\]]*\]|\{\{|_{3,}/.test(letter) || clean.some(isProtectedDetail)) return null;
  const invented = checkNoInvention(cv, { ...cv, basics: { ...cv.basics, summary: letter } }, `${sourceText}\n${(cv.extras ?? []).join("\n")}\n${cv.service ?? ""}`);
  return invented.some((i) => i.kind === "number" || i.kind === "tool") ? null : letter;
}
