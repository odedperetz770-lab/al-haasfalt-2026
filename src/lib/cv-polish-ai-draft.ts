// Real Gemini-powered CV rewrite suggestion - adapted from the previously
// orphaned CVPolishEngine (cv-polish-ai-engine.ts, never imported anywhere,
// wrote to a "candidates" D1 table that doesn't match the live
// service_requests/cv_polish_requests schema). This version has no D1 side
// effects of its own - it's a pure function the caller feeds into the
// existing admin-only draft (buildCvDraftHtml in cv-draft.ts), same
// "AI-assisted, human-reviewed, never auto-sent to the client" pattern
// used by GoReady and before-you-sign.
//
// Same honesty rule as the rest of the site: rephrases only what's in the
// input, never invents achievements, numbers, employers, or titles.

import { ISRAELI_CV_RULES_EN, ISRAELI_CV_RULES_HE, scrubLines, scrubText } from "./cv-israeli-rules";
import { generateText, aiConfigured, type GenerateEnv } from "./ai-generate";
import { getKnowledgeBrief } from "./knowledge-bases/packs";

export interface CvPolishAiSuggestion {
  summary: string;
  actionBullets: string[];
  skillsKeywords: string[];
}


export async function suggestCvPolishRewrite(
  ai: GenerateEnv,
  args: {
    cvText: string;
    tier: "cv_polish" | "cv_executive";
    targetRole?: string;
    languages?: string;
    /** Structured intake from the form: work history, metrics, education, highlights. */
    intakeContext?: string;
    /** "מה הכי חשוב לך שנדגיש" - the candidate's own priorities. */
    highlights?: string;
    /** Target document language ("he" | "en" | "ar" | "bi"). Defaults to "he". */
    docLang?: "he" | "en" | "ar" | "bi";
    /**
     * The uploaded CV itself (PDF or image). Text pulled from a PDF in the browser can come out
     * with lines merged or Hebrew number parts reversed; the model reads the file as it looks.
     */
    file?: { mimeType: string; data: string; filename?: string };
  },
): Promise<CvPolishAiSuggestion | null> {
  if (!aiConfigured(ai) || (!args.cvText.trim() && !args.intakeContext?.trim() && !args.file)) return null;

  const lang = args.docLang ?? "he";
  const outputLangInstruction =
    lang === "en"
      ? "Write summary, actionBullets, and skillsKeywords in professional English (keep all facts, dates, metrics, and employers exact; do not invent anything)."
      : lang === "ar"
        ? "اكتب فقرة الملخص ونقاط الإنجاز والكلمات المفتاحية باللغة العربية الفصحى المهنية (حافظ على جميع الحقائق والأرقام والتواريخ وأسماء الشركات كما هي دون اختلاق، واستخدم الأرقام الغربية 0-9)."
        : "כתוב פסקת תקציר, נקודות הישגים ומילות מפתח ATS בעברית תקנית ומקצועית, רק מעובדות שבטקסט או בנתוני הטופס.";

  const rulesBlock = lang === "en" || lang === "ar" ? ISRAELI_CV_RULES_EN : ISRAELI_CV_RULES_HE;

  const prompt = `אתה כותב קורות חיים מקצועי ב"על האספלט". כתוב לפי התפקיד המבוקש והניסיון של המועמד בפועל — אל תניח תחום (מכירות, שטח או אחר) שלא עולה מהטקסט או מהטופס. אסור להמציא הישגים, מספרים, מעסיקים או תארים שלא מופיעים בטקסט הקלט.
מסלול: ${args.tier === "cv_executive" ? "בכירים/ניהול" : "קורות חיים מקצועיים"}
שפת הפלט המבוקשת: ${lang === "en" ? "English" : lang === "ar" ? "Arabic (العربية)" : lang === "bi" ? "Hebrew (for bilingual Hebrew+English base)" : "Hebrew (עברית)"}
תפקיד מבוקש: ${args.targetRole || "לא צוין — כתוב לפי הניסיון שבטקסט"}
שפות: ${args.languages || "לא צוין"}
מאגר ידע (מקורות ישראליים ציבוריים, אל תמציא):
${getKnowledgeBrief("cv-polish")}

${args.file ? "קובץ קורות החיים המקורי מצורף. הוא המקור הקובע: קרא ממנו את התפקידים, השנים, המספרים ופרטי הקשר כפי שהם מופיעים בו. הטקסט שלמטה חולץ אוטומטית ועלול להכיל שורות מחוברות או מספרים בסדר הפוך.\n\n" : ""}טקסט קורות החיים המקורי${args.file ? " (חילוץ אוטומטי)" : ""}:
${args.cvText.slice(0, 20_000) || (args.file ? "(לא חולץ טקסט — קרא מהקובץ המצורף)" : "(לא חולץ טקסט מהקובץ — השתמש בנתוני הטופס בלבד)")}

נתונים שהמועמד מילא בטופס (עובדות מאומתות מבחינתו — מותר להשתמש בהן כמו בטקסט המקורי):
${args.intakeContext?.slice(0, 12_000) || "(אין)"}

מה הכי חשוב למועמד שנדגיש ונבליט (לתעדף בתקציר ובנקודות, בלי להמציא):
${args.highlights?.slice(0, 2000) || "(לא צוין)"}

${rulesBlock}

הנחיית שפה מחייבת:
${outputLangInstruction}

המשימה (קצר ותמציתי כדי שלא ייחתך):
1. פסקת תקציר קצרה (עד 3 משפטים) בשפת הפלט המבוקשת, רק מעובדות שבטקסט או בנתוני הטופס, ובדגש על מה שהמועמד ביקש להבליט.
2. עד 3 נקודות קצרות בשפת הפלט המבוקשת (עד 18 מילים לנקודה) לפי תפקידים והישגים שהמועמד פירט (פועל חזק + טריטוריה/היקף + מדד), STAR רק אם המדד כתוב בטקסט או בטופס.
3. עד 8 מילות מפתח ATS קצרות בשפת הפלט המבוקשת המתאימות ליכולות שמופיעות בטקסט או בנתוני הטופס (אל תוסיף מילים שלא נמצאות).

השב אך ורק ב-JSON תקין:
{"summary": string, "actionBullets": string[], "skillsKeywords": string[]}`;

  try {
    const { text: raw } = await generateText(ai, "cv_rewrite", { prompt, json: true, maxTokens: 16000, attachments: args.file ? [args.file] : undefined });
    const parsed = JSON.parse(raw);
    if (typeof parsed.summary !== "string" || !Array.isArray(parsed.actionBullets) || !Array.isArray(parsed.skillsKeywords)) {
      return null;
    }
    // Same Israeli rules on the output, whatever the model wrote (cv-israeli-rules.ts).
    return {
      ...parsed,
      summary: scrubText(parsed.summary),
      actionBullets: scrubLines(parsed.actionBullets.map(String)),
      skillsKeywords: scrubLines(parsed.skillsKeywords.map(String)),
    } as CvPolishAiSuggestion;
  } catch (e) {
    console.warn("[cv-polish-ai-draft] suggestion generation failed", e);
    return null;
  }
}
