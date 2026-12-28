/**
 * Konus AI Phrasing Helper (POST /api/konus/polish)
 * Helps users rewrite & sharpen their own free-text draft in any <textarea> across al-haasfalt.com
 * (CV summary/achievements, Small Claims facts/damages, Defense narrative, Driver Shield reasons,
 * Right Timing dilemma, Before You Sign verbal terms, Contact message, etc.).
 * - Uses Claude Haiku (cheap/fast tier) for ~0.6s response.
 * - Strict honesty rule: NEVER invents facts, numbers, dates, amounts, or employers.
 */
import { generateText, unwrapJson, type GenerateEnv } from "./ai-generate";
import { isAnswerNotRewrite } from "./konus-guard";

export interface KonusPolishRequest {
  text: string;
  fieldLabel?: string;
  pagePath?: string;
  mode?: "cv" | "legal";
  alt?: boolean;
}

export interface KonusPolishResult {
  suggestion: string;
  tip: string;
}

export async function polishKonusDraft(
  env: GenerateEnv,
  req: KonusPolishRequest,
): Promise<KonusPolishResult> {
  const cleanText = String(req.text || "").trim().slice(0, 1400);
  if (cleanText.length < 8) {
    throw new Error("text_too_short");
  }

  const label = String(req.fieldLabel || "שדה כתיבה חופשית").trim().slice(0, 120);
  const pagePath = String(req.pagePath || "/").trim().slice(0, 120);
  const isCv = req.mode === "cv" || /\/(cv|executive-resume|resume|ats)/.test(pagePath);
  const isTiming = /right-timing|timing/.test(pagePath);

  const styleGuide = isCv
    ? "סגנון קורות חיים מקצועי לישראל: משפטים קצרים, פעלים חזקים, ממוקד תוצאות וידידותי למערכות סינון ATS (ללא קלישאות כמו 'חרוץ' או 'ראש גדול')."
    : isTiming
      ? "סגנון בהיר וממוקד לצומת החלטה: להגדיר בצורה חדה את הדילמה, האפשרויות והמטרה."
      : "סגנון עובדתי, ברור, מכובד וכרונולוגי המתאים למסמך רשמי או משפטי בשירות עצמי (ללא הטחת עלבונות וללא הגזמות).";

  const system = `אתה "קונוס" — עוזר ניסוח AI חכם באתר "על האספלט" (al-haasfalt.com).
תפקידך לקחת טיוטה קצרה שהגולש כתב בשדה טופס, לתקן שגיאות כתיב וניסוח, ולהציע נוסח עברי חד, מקצועי וברור יותר.

כללים מחייבים:
1. אסור בהחלט להמציא עובדות, מספרים, תאריכים, סכומים, מעסיקים או הישגים שלא הופיעו בטיוטה של הגולש!
2. שמור על אורך סביר שמתאים לשדה (אל תנפח טקסט קצר למגילה).
3. ${styleGuide}
4. ${req.alt ? "הגולש ביקש הצעת נוסח חלופית — הצע זווית ניסוח שונה ורעננה מאותן העובדות." : "הצע את הניסוח הטבעי, המדויק והחזק ביותר לאותן העובדות."}
5. הוסף "tip" קצר (משפט אחד בלבד, עד 16 מילים) שמסביר לגולש מה עוד כדאי לו להוסיף בעצמו כדי לחזק את השדה (למשל תאריך, מספר, היקף או אסמכתא).
6. "suggestion" הוא תמיד הטקסט של הגולש עצמו, בגוף שלו. אסור לכתוב בו פנייה, בקשה או הערה לגולש. אם הטיוטה לא מובנת, החזר suggestion ריק.

החזר JSON תקין בלבד:
{"suggestion":"הנוסח המשופר בעברית","tip":"טיפ קצר לחיזוק"}`;

  const prompt = [
    `עמוד באתר: ${pagePath}`,
    `שם השדה: ${label}`,
    `טיוטת הגולש:\n${cleanText}`,
  ].join("\n\n");

  const res = await generateText(env, "cv_achievement_variants", {
    system,
    prompt,
    json: true,
    maxTokens: 600,
  });

  const parsed = JSON.parse(unwrapJson(res.text)) as Partial<KonusPolishResult>;
  const suggestion = String(parsed.suggestion || "").trim();
  const tip = String(parsed.tip || "").trim().slice(0, 180);
  if (!suggestion) throw new Error("empty_suggestion");
  if (isAnswerNotRewrite(suggestion)) throw new Error("answer_instead_of_rewrite");
  return { suggestion, tip };
}
