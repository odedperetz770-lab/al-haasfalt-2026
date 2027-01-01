/**
 * Right Timing — Gemini wraps the local natal/transit engine.
 * Does not invent houses, Rodden ratings, or research-DB results.
 */

import { makeRepeatFilter, repeatedSentences, sameWindowReasons } from "./report-repeats";
import { generateText, aiConfigured, type GenerateEnv } from "./ai-generate";
import { checkAstroOutput, extractDates, referencesComputedData, referencesWindowOrPair } from "./astro-output-check";
import type { ComputedAstro } from "./natal-chart";
import type { NatalPositions, TimingVerdict } from "./astrology-engine";
import {
  getZodiacCareerProfile,
  getZodiacActionGuidance,
  type ZodiacCareerProfile,
} from "./zodiac-career-matrix";

export interface RightTimingOptionComparison {
  option: string;
  pros: string;
  risks: string;
  fit: string;
}

/** What to do in one computed window (or not to do in a period to avoid), tied to the customer's own dilemma. */
export interface RightTimingWindowUse {
  when: string;
  sky: string;
  use: string;
}

export interface RightTimingAiDiagnosis {
  /** 27.12.2026: the timing comes first in the report, and every window says what to do in it for this decision. */
  timeReading?: RightTimingWindowUse[];
  /** Questions to ask before deciding, each with who to ask. */
  questionsToAsk?: string[];
  /** One ready sentence that opens the most important conversation. */
  openingLine?: string;
  changeReadinessIndex: number | null;
  dilemmaSummary?: string;
  astrologicalAnalysis: string;
  /** 2–3 sentences interpreting the Hebrew layer (traditional interpretive layer, does not dictate the recommendation). */
  hebrewLayerNote?: string;
  careerVerdict: string;
  reasonedRecommendation?: string;
  whatCouldChangeIt?: string;
  optionsComparison?: RightTimingOptionComparison[];
  factsAssumptionsMissing?: {
    facts: string[];
    assumptions: string[];
    missingInfo: string[];
  };
  firstStep?: string;
  plan14Days?: string[];
  checkpoint?: string;
  actionSteps?: string[];
  practicalRecommendation: string;
  nowSuitable: string;
  nextWindow: string;
  goReadyUpsellRecommended: boolean;
  goReadyUpsellReason?: string;
  zodiacProfile?: ZodiacCareerProfile;
  zodiacActionGuidance?: string;
  /**
   * Output check against the computed astrology block: ok = every sign, planet, house, aspect and date in the text
   * exists in the block; failed = still invalid after one retry (the AI text was discarded and the astrology section
   * is the deterministic summary; the report stays pending for review); skipped = no AI text or no computed block.
   */
  astroCheck?: "ok" | "failed" | "skipped";
  astroProblems?: string[];
  /** claude/gemini = parsed model JSON; rule-based = deterministic fallback filled in. */
  source: "claude" | "gemini" | "rule-based" | "season-fallback";
}

/** Validates that a generated diagnosis has the core decision-support sections before auto-release. */
export function validateRightTimingDiagnosis(d: RightTimingAiDiagnosis | null | undefined): boolean {
  if (!d) return false;
  const hasSummary = typeof d.dilemmaSummary === "string" && d.dilemmaSummary.trim().length > 5;
  const hasOptions = Array.isArray(d.optionsComparison) && d.optionsComparison.length >= 1 && d.optionsComparison.every((o) => o && typeof o.option === "string" && o.option.trim().length > 0);
  const hasRec = typeof d.reasonedRecommendation === "string" && d.reasonedRecommendation.trim().length > 10;
  const hasSteps = (typeof d.firstStep === "string" && d.firstStep.trim().length > 3) || (Array.isArray(d.actionSteps) && d.actionSteps.length >= 1);
  return hasSummary && hasOptions && hasRec && hasSteps;
}


export function applyZeroTyposRule(text: string): string {
  if (!text) return "";
  return text
    .replace(/שלא'|שלא בשטח/g, "ש'לא' בשטח")
    .replace(/פי עדיפויות|חלוקת לקוחות פי עדיפויות/g, "חלוקת לקוחות לפי עדיפויות")
    .replace(/משפטלי GoReady/g, "ומשפטי GoReady")
    .replace(/ספר על עפקה/g, "ספר על עסקה")
    .replace(/\bמעבידים\b/g, "מעסיקים")
    .replace(/\bשנ\]יק\b/g, "נפיק")
    .replace(/\bלםי\b/g, "לפי");
}

export async function analyzeRightTimingWithAi(
  ai: GenerateEnv,
  args: {
    customerName: string;
    dilemmaContext: string;
    natal?: NatalPositions | null;
    timingVerdict: TimingVerdict;
    birthCityName?: string;
    transits?: { jupiterSign: string; saturnSign: string; mercuryRetrograde: boolean } | null;
    targetAction?: string;
    zodiacSign?: string;
    /** Hebrew date, month sign, gematria and ascendant (formatHebrewLayerForPrompt). */
    hebrewLayerBlock?: string;
    /** Windows and periods computed by the timing rules (timingReportForPrompt). */
    timingWindowsBlock?: string;
    /** The single computed-data block for astrology (positions, houses, aspects, transits, windows). The only source the AI may use. */
    computedAstro?: ComputedAstro;
    /** Summary built from the computed data only (no AI prose): used when the AI text cannot be verified. */
    deterministicAstroSummary?: string;
  },
): Promise<RightTimingAiDiagnosis> {
  const computed = args.computedAstro && args.computedAstro.text ? args.computedAstro : undefined;
  // The personal chart is a core section of the report (not an optional appendix) whenever it could be computed.
  const hasNatalAppendix = Boolean(computed);
  const activeSign = args.zodiacSign || args.natal?.sunSign || "";
  const profile = activeSign ? getZodiacCareerProfile(activeSign) : undefined;
  const actionGuidance = activeSign ? getZodiacActionGuidance(activeSign, args.targetAction) : undefined;

  const profileContext = profile
    ? `
רקע מקצועי (להתייחסות בסעיף האסטרולוגי בלבד):
- סגנון מקצועי בולט של ${profile.sign_he}: ${profile.sales_style}
- חוזקות: ${profile.strengths.join(", ")}
- נקודות לתשומת לב: ${profile.blindspots.join(", ")}
`
    : "";

  const natalDataBlock = computed
    ? `
${computed.text}
`
    : `
אין נתונים מחושבים של מפת לידה (חסר תאריך או עיר לידה). השאר את astrologicalAnalysis ריק ("") ואל תכלול שום טענה אסטרולוגית.
`;

  const systemPrompt = `
אתה יועץ מעשי למיקוד החלטות מקצועיות ועסקיות בצומת דרכים.
המטרה: לתת ללקוח סיוע מפורט, מנומק ושימושי להחלטה: סיכום הדילמה, השוואת האפשרויות שהוזנו לפי העדיפות והאילוצים, הפרדה בין עובדות להנחות ומידע חסר, המלצה מנומקת ומותנית (כולל מה עשוי לשנות אותה, ואפשר להמליץ לאסוף מידע לפני שמחליטים), וצעד ראשון עם תוכנית ל־14 יום ונקודת בדיקה.

כללים מחייבים:
1. להתמקד אך ורק בנתונים שהלקוח כתב. אסור להמציא עובדות, מועדים, מספרים או הבטחות הצלחה.
2. אין ייעוץ משפטי, רפואי או פיננסי מחייב.
3. כתיבה ישירה, ברורה, בגוף שני, ללא סלנג שטח וללא סיסמאות.
3א. עומק: הלקוח משלם כדי לקבל עזרה אמיתית, לא תקציר. אסור לענות במשפטים כלליים שמתאימים לכל אחד ("לבדוק את כל האפשרויות", "להקשיב לעצמך"). כל סעיף חייב להזכיר פרט מהדילמה עצמה: סכום, אדם, מועד, תנאי או חשש שהלקוח כתב.
3ב. סדר החשיבה: קודם הזמן (מה כל חלון מתאים לו בהחלטה הזו), אחר כך הלקוח ביחס לזמן (מה במפה שלו קשור לסוג ההתלבטות), ואז ההתלבטות עצמה: האפשרויות זו מול זו, הכרעה מנומקת, ומה עושים בפועל.
3ג. לקחת עמדה: לבחור אפשרות אחת כמומלצת, לומר באיזה תנאי היא נכונה ומה המבחן שיראה שטעינו.
4. הניתוח האסטרולוגי (astrologicalAnalysis) הוא סעיף מרכזי בדוח, לא נספח אופציונלי. ${hasNatalAppendix ? "הוא נשען אך ורק על בלוק הנתונים המחושבים שלהלן." : "אין נתונים מחושבים, ולכן החזר astrologicalAnalysis כמחרוזת ריקה."}
5. אסור לציין מיקום כוכב, מזל, בית, היבט או תאריך שלא מופיעים בבלוק הנתונים המחושבים.
6. כל המלצה חייבת להפנות לפחות לנתון מחושב אחד מהבלוק (כוכב ומזל, היבט, או תאריך מהבלוק).
7. תאריכים: רק בפורמט dd/mm/yyyy מתוך הבלוק או מתוך דברי הלקוח. אסור לחשב או להמציא תאריכים; אפשר לכתוב "בעוד X ימים" יחסי.
8. אסטרולוגיה היא מסורת פרשנית ולא שיטה מוכחת לחיזוי: בסוף astrologicalAnalysis כלול משפט קצר אחד שאומר זאת, בלי להציג את המפה כאופציונלית או כתחזית.
9. אם שעת הלידה לא ידועה: אין בתים, אופק ואמצע שמיים, והירח מקורב. אל תזכיר אותם.

נתוני הדילמה המלאים:
- שם: ${args.customerName}
- המהלך המתוכנן: ${args.targetAction || "לא צוין"}
- פירוט הדילמה, האפשרויות, העדיפות, המועדים והאילוצים: ${args.dilemmaContext}
- תמונת עיתוי כללית: ${args.timingVerdict.verdictLabel} — ${args.timingVerdict.explanationHebrew}
${profileContext}
${natalDataBlock}
${args.hebrewLayerBlock ? `\nהשכבה העברית (מסורת פרשנית בלבד — להכניס לשדה hebrewLayerNote בלבד, לא קובעת את ההמלצה):\n${args.hebrewLayerBlock}\n` : ""}
${args.timingWindowsBlock ?? ""}

החזר JSON בלבד, במבנה הבא:
{
  "changeReadinessIndex": 0-100,
  "dilemmaSummary": "3–4 משפטים: מה באמת עומד להכרעה, מה מושך לכל צד, העדיפות המרכזית והאילוצים שהוזנו",
  "careerVerdict": "שורת סיכום קצרה: מה הכיוון המומלץ כרגע (כולל אפשרות לאיסוף מידע לפני הכרעה)",
  "timeReading": [
    { "when": "יום, תאריך ושעות של חלון מהבלוק, בדיוק כפי שהם כתובים בו", "sky": "משפט אחד: על איזה מיקום או היבט מהבלוק החלון נשען", "use": "1–2 משפטים: איזה צעד מתוך ההחלטה הזו מתאים לעשות בו, ועם מי" }
  ],
  "optionsComparison": [
    { "option": "שם האפשרות כפי שהוזנה", "pros": "2–3 משפטים: מה מרוויחים, עם הפרטים שהלקוח כתב", "risks": "2–3 משפטים: מה מסכנים ומה המחיר אם זה נכשל", "fit": "1–2 משפטים: באיזה תנאי האפשרות הזו נכונה, מול העדיפות והאילוצים" }
  ],
  "factsAssumptionsMissing": {
    "facts": ["עובדה מבוססת מתוך דברי הלקוח"],
    "assumptions": ["הנחה שדורשת בדיקה"],
    "missingInfo": ["מידע חסר שכדאי לברר לפני הכרעה"]
  },
  "reasonedRecommendation": "6–9 משפטים: איזו אפשרות מומלצת ולמה היא עדיפה על האחרות, באיזה סדר לפעול בחלונות הזמן, מה התנאי שבו עוברים לאפשרות השנייה, ומה המבחן להצלחה",
  "whatCouldChangeIt": "2–3 משפטים: איזה נתון או תשובה חדשים ישנו את ההמלצה, ולאן",
  "questionsToAsk": ["5–7 שאלות מדויקות, כל אחת פותחת במי ששואלים: 'למנהל: ...', 'לספק: ...', 'לעצמי: ...'"],
  "openingLine": "משפט אחד מוכן לאמירה, בגוף ראשון, שפותח את השיחה החשובה ביותר בהחלטה",
  "firstStep": "צעד ראשון ממוקד לביצוע ב־48 השעות הקרובות",
  "plan14Days": ["5–6 שלבים, כל אחד עם ימים ופעולה אחת ברורה: 'ימים 1–2: ...', 'ימים 3–5: ...', ועד 'יום 14: נקודת בדיקה והכרעה'"],
  "checkpoint": "תאריך/תנאי ברור לנקודת הבדיקה בעוד 7–14 יום",
  "actionSteps": ["צעד 1", "צעד 2", "צעד 3"],
  "nowSuitable": "2–3 משפטים: מה נכון לקדם מיד ומה להשהות",
  "nextWindow": "2–3 משפטים: נקודת הביקורת הקרובה ומה צריך לקרות עד אליה",
  "astrologicalAnalysis": "${hasNatalAppendix ? "6–8 משפטים: מה במפת הלידה קשור לסוג ההחלטה הזו, איך זה מסביר את ההתלבטות שהלקוח תיאר, ואיזה מעבר פועל עליו בתקופה הזו. כל טענה מפנה לנתון מהבלוק, ובסוף משפט הסתייגות קצר" : ""}",
  "hebrewLayerNote": "${args.hebrewLayerBlock ? "2–3 משפטים קצרים על השכבה העברית (תאריך עברי, מזל החודש לפי ספר יצירה וערך גימטריה מהבלוק למעלה) — מוצג כמסורת פרשנית בלבד ולא קובע את ההמלצה" : ""}",
  "practicalRecommendation": "תקציר הצעדים הממוספרים",
  "goReadyUpsellRecommended": false,
  "goReadyUpsellReason": ""
}

goReadyUpsellRecommended = true רק אם הדילמה מציינת עימות קשה מול מנהלים, התעמרות, או חשש לפיטורים/זכויות.
אורך: factsAssumptionsMissing ו-actionSteps עד 4 פריטים בכל רשימה. timeReading: פריט לכל חלון שבבלוק, עד 3, ולכל חלון סיבה אחרת ופעולה אחרת (אסור לחזור על אותו נימוק בשני חלונות); אם אין חלונות בבלוק החזר רשימה ריקה. שאר הסעיפים לפי האורך שנכתב לצידם, בלי לקצר ובלי לחזור על אותו משפט בשני סעיפים.
`;

  let aiProvider: "claude" | "gemini" = "gemini";

  /** One model call; returns the parsed JSON ({} when the call or the parse failed). */
  const generateOnce = async (prompt: string): Promise<Partial<RightTimingAiDiagnosis>> => {
    if (!aiConfigured(ai)) return {};
    let jsonText = "";
    try {
      const result = await generateText(ai, "right_timing", { prompt, json: true, maxTokens: 16000 });
      jsonText = result.text;
      aiProvider = result.provider === "anthropic" ? "claude" : "gemini";
    } catch (e) {
      console.warn("[right-timing-ai] AI call failed:", e);
    }
    if (!jsonText) return {};
    try {
      const cleanJson = jsonText.replace(/```json/g, "").replace(/```/g, "").trim();
      return JSON.parse(cleanJson);
    } catch (_e) {
      console.warn("[right-timing-ai] Failed to parse AI JSON:", jsonText);
      return {};
    }
  };

  /** Every text of a diagnosis, by field, for the check against the computed block. */
  const textFields = (d: Partial<RightTimingAiDiagnosis>): Record<string, string> => {
    const out: Record<string, string> = {};
    const put = (k: string, v: unknown) => {
      if (typeof v === "string" && v.trim()) out[k] = v;
      else if (Array.isArray(v)) v.forEach((x, i) => put(`${k}.${i}`, x));
      else if (v && typeof v === "object") Object.entries(v).forEach(([kk, vv]) => put(`${k}.${kk}`, vv));
    };
    for (const k of ["timeReading", "questionsToAsk", "openingLine", "dilemmaSummary", "careerVerdict", "reasonedRecommendation", "whatCouldChangeIt", "firstStep", "plan14Days", "checkpoint", "actionSteps", "practicalRecommendation", "nowSuitable", "nextWindow", "astrologicalAnalysis", "hebrewLayerNote", "optionsComparison", "factsAssumptionsMissing"] as const) put(k, d[k]);
    return out;
  };
  const verify = (d: Partial<RightTimingAiDiagnosis>): { ok: boolean; problems: string[] } => {
    if (!computed) return { ok: true, problems: [] };
    const res = checkAstroOutput(textFields(d), computed, `${args.dilemmaContext}
${args.customerName}
${args.hebrewLayerBlock || ""}`);
    const problems = [...res.problems];
    if (!referencesComputedData(String(d.astrologicalAnalysis || ""), computed)) problems.push("הניתוח האסטרולוגי חסר או לא מפנה לנתון מחושב");
    if (!referencesWindowOrPair(String(d.reasonedRecommendation || ""), computed) && !referencesComputedData(String(d.reasonedRecommendation || ""), computed)) problems.push("ההמלצה המנומקת לא מפנה לנתון מחושב");
    return { ok: problems.length === 0, problems };
  };

  /** Quality, not truth: the same sentence in two sections, or two windows with the same reason. Asks for one rewrite, never blocks. */
  const repeats = (d: Partial<RightTimingAiDiagnosis>): string[] => [
    ...repeatedSentences(textFields(d)).slice(0, 4).map((s) => `המשפט חוזר בכמה סעיפים: "${s.slice(0, 90)}"`),
    ...(sameWindowReasons(d.timeReading) ? ["שני חלונות זמן קיבלו אותה סיבה. לכל חלון צריך סיבה אחרת ופעולה אחרת"] : []),
  ];

  let parsed = await generateOnce(systemPrompt);
  let astroCheck: "ok" | "failed" | "skipped" = "skipped";
  let astroProblems: string[] = [];
  if (computed && Object.keys(parsed).length) {
    let chk = verify(parsed);
    const repeated = repeats(parsed);
    if (chk.ok && repeated.length) {
      const again = await generateOnce(`${systemPrompt}

תיקון נדרש: בגרסה הקודמת היו חזרות:
${repeated.map((p) => `- ${p}`).join("\n")}
כתוב מחדש את כל ה-JSON, בלי לחזור על משפט, ועם סיבה שונה ומפורטת לכל חלון.`);
      if (Object.keys(again).length && verify(again).ok && repeats(again).length < repeated.length) parsed = again;
    }
    if (!chk.ok) {
      // One retry with a correction note that lists exactly what was not in the computed block.
      const correction = `

תיקון נדרש: הטקסט הקודם כלל פרטים שאינם בבלוק הנתונים המחושבים או שלא הפנה אליו:
${chk.problems.slice(0, 8).map((p) => `- ${p}`).join("\n")}
כתוב מחדש את כל ה-JSON. השתמש רק במיקומים, מזלות, בתים, היבטים ותאריכים מהבלוק, וכל המלצה חייבת להפנות לנתון מחושב אחד לפחות.`;
      parsed = await generateOnce(systemPrompt + correction);
      chk = Object.keys(parsed).length ? verify(parsed) : { ok: false, problems: ["אין תשובה בניסיון החוזר"] };
    }
    astroCheck = chk.ok ? "ok" : "failed";
    astroProblems = chk.problems.slice(0, 12);
    // Still invalid: no AI prose is kept. The report falls back to the deterministic summary and stays pending for review.
    if (!chk.ok) parsed = {};
  }

  const hasConflictKeywords = /עימות|התעמרות|פיטורין|פיטורים|הרעת תנאים|מנהל קשה|תביעה|זכויות/i.test(args.dilemmaContext);
  const isUpsellRecommended =
    typeof parsed.goReadyUpsellRecommended === "boolean"
      ? parsed.goReadyUpsellRecommended
      : hasConflictKeywords;

  const extractField = (label: string): string => {
    const rx = new RegExp(`${label}:\\s*([^\\n]+(?:\\n(?!\\S+:)[^\\n]+)*)`);
    return (args.dilemmaContext.match(rx)?.[1] || "").trim();
  };
  const fallbackPriority = extractField("עדיפות מרכזית");
  const fallbackDeadline = extractField("מועד מחייב");
  const fallbackKnowns = extractField("ידוע וחסר");
  const fallbackConstraints = extractField("מגבלות והתחייבויות");

  const fallbackOptions: RightTimingOptionComparison[] = (() => {
    const m = args.dilemmaContext.match(/אפשרויות שעל הפרק:\s*([\s\S]*?)(?:\n\n|$)/);
    const rawLines = (m?.[1] || "")
      .split(/\n|;/)
      .map((s) => s.replace(/^[-•*\d.)\s]+/, "").trim())
      .filter(Boolean)
      .slice(0, 4);
    if (rawLines.length >= 2) {
      return rawLines.map((opt) => ({
        option: opt,
        pros: "שמירה על רצף והתאמה לנתונים הקיימים בדילמה.",
        risks: "יש לוודא שאין פערי מידע או התחייבות סותרת.",
        fit: "נדרשת הצלבה מול העדיפות והמועד המחייב שהוגדרו.",
      }));
    }
    return [
      { option: "להתקדם עם המהלך כפי שתוכנן", pros: "תנועה מהירה ועמידה במועד.", risks: "חשיפה לנתונים שטרם אומתו.", fit: "מתאים אם העדיפות היא מהירות וכל התנאים ברורים." },
      { option: "השלמת בדיקות והכרעה מדורגת", pros: "צמצום סיכון והפיכות גבוהה.", risks: "דחייה קלה של ההתחלה.", fit: "מתאים אם חסר מידע מהותי או שיש אילוצים פתוחים." },
    ];
  })();

  const defaultCareerVerdict =
    fallbackOptions.length >= 2
      ? `השוואה מובנית של ${fallbackOptions.length} האפשרויות${fallbackPriority ? ` לפי עדיפות "${fallbackPriority}"` : ""} (מבוסס כללים)`
      : args.timingVerdict.verdictLabel || "מיקוד החלטה לפי הנתונים שהוזנו (מבוסס כללים)";
  const defaultNowSuitable = fallbackKnowns
    ? `לפי הנתונים שהזנת (${fallbackKnowns}), יש להשלים בכתב את המידע שסומן כחסר לפני התחייבות בלתי הפיכה.`
    : "השוואת האפשרויות מבוססת על העדיפות והאילוצים שתיארת, תוך השלמת מידע חסר לפני התחייבות.";
  const defaultAstroAnalysis = computed
    ? (args.deterministicAstroSummary || "")
    : hasNatalAppendix ? `${defaultNowSuitable} ${args.timingVerdict.explanationHebrew || ""}` : "";

  const parsedOptions = Array.isArray(parsed.optionsComparison) && parsed.optionsComparison.length
    ? parsed.optionsComparison
        .filter((o) => o && typeof o.option === "string" && o.option.trim())
        .map((o) => ({
          option: applyZeroTyposRule(o.option.trim()),
          pros: applyZeroTyposRule(String(o.pros || "").trim()),
          risks: applyZeroTyposRule(String(o.risks || "").trim()),
          fit: applyZeroTyposRule(String(o.fit || "").trim()),
        }))
    : fallbackOptions;

  const parsedSteps = Array.isArray(parsed.actionSteps) && parsed.actionSteps.length
    ? parsed.actionSteps.map((s) => applyZeroTyposRule(String(s || "").trim())).filter(Boolean)
    : [
        "לרכז את הנתונים החסרים שצוינו בשאלון לפני קבלת החלטה סופית.",
        "להשוות את שתי האפשרויות המרכזיות מול העדיפות העליונה והמגבלות.",
        "לקבוע צעד ראשון הפיך ונקודת ביקורת תוך 7–14 יום.",
      ];

  const nowSuitable = applyZeroTyposRule(parsed.nowSuitable || defaultNowSuitable);
  const nextWindow = applyZeroTyposRule(
    parsed.nextWindow ||
      (fallbackDeadline
        ? `לפי המועד המחייב שהזנת (${fallbackDeadline}), מוצע להשלים בדיקה מקדימה לפחות 48 שעות לפניו.`
        : "מוצע לקבוע נקודת ביקורת בעוד 7–14 יום (הצעה בלבד, מאחר שלא הוזן מועד מחייב)."),
  );
  const reasonedRecommendation = applyZeroTyposRule(
    parsed.reasonedRecommendation ||
      `בהתבסס על הנתונים שהזנת${fallbackPriority ? ` (עדיפות: ${fallbackPriority})` : ""}${fallbackConstraints ? ` והאילוצים (${fallbackConstraints})` : ""}, מומלץ לא להתחייב סופית לפני השלמת המידע החסר בכתב. ${nextWindow}`,
  );
  const usedAi = Boolean(
    parsed.reasonedRecommendation ||
    parsed.astrologicalAnalysis ||
    parsed.careerVerdict ||
    parsed.practicalRecommendation ||
    parsed.nowSuitable,
  );

  const dilemmaSummary = applyZeroTyposRule(
    parsed.dilemmaSummary ||
      `צומת ההחלטה: ${args.targetAction || "הכרעה מקצועית/עסקית"}${fallbackPriority ? ` · עדיפות: ${fallbackPriority}` : ""}${fallbackDeadline ? ` · מועד: ${fallbackDeadline}` : ""}. המטרה היא לבחון את האפשרויות שהוזנו מול העדיפות, האילוצים והמידע שעדיין חסר.`,
  );

  const factsAssumptionsMissing = {
    facts: Array.isArray(parsed.factsAssumptionsMissing?.facts) && parsed.factsAssumptionsMissing.facts.length
      ? parsed.factsAssumptionsMissing.facts.map((x) => applyZeroTyposRule(String(x || "").trim())).filter(Boolean)
      : [
          ...(parsedOptions.length ? [`הוזנו ${parsedOptions.length} אפשרויות להשוואה: ${parsedOptions.map((o) => o.option).join(" | ")}`] : ["הנתונים הבסיסיים והאפשרויות הוגדרו בשאלון על ידך."]),
          ...(fallbackConstraints ? [`אילוצים שצוינו: ${fallbackConstraints}`] : []),
        ],
    assumptions: Array.isArray(parsed.factsAssumptionsMissing?.assumptions) && parsed.factsAssumptionsMissing.assumptions.length
      ? parsed.factsAssumptionsMissing.assumptions.map((x) => applyZeroTyposRule(String(x || "").trim())).filter(Boolean)
      : ["תנאי הצד השני ולוח הזמנים נותרים כפי שתוארו כיום ללא שינוי חיצוני."],
    missingInfo: Array.isArray(parsed.factsAssumptionsMissing?.missingInfo) && parsed.factsAssumptionsMissing.missingInfo.length
      ? parsed.factsAssumptionsMissing.missingInfo.map((x) => applyZeroTyposRule(String(x || "").trim())).filter(Boolean)
      : [fallbackKnowns ? `לבדיקה והשלמה: ${fallbackKnowns}` : "יש לוודא בכתב פרטים שסומנו כלא ידועים לפני התחייבות בלתי הפיכה."],
  };

  const firstStep = applyZeroTyposRule(
    parsed.firstStep || parsedSteps[0] || "לרכז בכתב את השאלות הפתוחות ולבקש הבהרה מהגורם הרלוונטי.",
  );
  const plan14Days = Array.isArray(parsed.plan14Days) && parsed.plan14Days.length
    ? parsed.plan14Days.map((x) => applyZeroTyposRule(String(x || "").trim())).filter(Boolean)
    : parsedSteps.map((s, i) => `שלב ${i + 1}: ${s}`);
  const checkpoint = applyZeroTyposRule(
    parsed.checkpoint ||
      (fallbackDeadline
        ? `נקודת בדיקה מוצעת לפני המועד שהוזן (${fallbackDeadline}): בחינת המידע החדש מול העדיפות המרכזית לפני החלטה סופית.`
        : "הצעה לנקודת בדיקה (בהיעדר מועד מחייב שהוזן): בעוד 7–14 יום, בחינת המידע החדש מול העדיפות המרכזית לפני החלטה סופית."),
  );
  const whatCouldChangeIt = applyZeroTyposRule(
    parsed.whatCouldChangeIt || "שינוי מהותי בלוח הזמנים המחייב, בתנאים הכתובים או קבלת מידע חדש על סיכון בלתי הפיך עשוי להטות את ההמלצה לאפשרות החלופית.",
  );

  const text = (x: unknown) => applyZeroTyposRule(String(x ?? "").trim());
  const timeReading = (Array.isArray(parsed.timeReading) ? parsed.timeReading : [])
    .filter((w) => w && typeof w.when === "string" && w.when.trim() && typeof w.use === "string" && w.use.trim())
    // A window date that is not one of the computed dates is dropped, never shown.
    .filter((w) => { const known = new Set(extractDates(`${computed?.text ?? ""}\n${args.timingWindowsBlock ?? ""}`)); const ds = extractDates(w.when); return ds.length > 0 && ds.every((d) => known.has(d)); })
    .slice(0, 3)
    .map((w) => ({ when: text(w.when), sky: text(w.sky), use: text(w.use) }));
  // Last guard: what was already said in an earlier section is not printed again further down.
  const fresh = makeRepeatFilter();
  [dilemmaSummary, ...timeReading.flatMap((w) => [w.sky, w.use])].forEach(fresh);
  const questionsToAsk = (Array.isArray(parsed.questionsToAsk) ? parsed.questionsToAsk : []).map(text).filter(Boolean).slice(0, 7);

  return {
    ...(timeReading.length ? { timeReading } : {}),
    ...(questionsToAsk.length ? { questionsToAsk } : {}),
    ...(parsed.openingLine ? { openingLine: text(parsed.openingLine) } : {}),
    changeReadinessIndex: usedAi && typeof parsed.changeReadinessIndex === "number" ? parsed.changeReadinessIndex : null,
    dilemmaSummary,
    astrologicalAnalysis: hasNatalAppendix ? fresh(applyZeroTyposRule(parsed.astrologicalAnalysis || defaultAstroAnalysis)) : "",
    careerVerdict: applyZeroTyposRule(parsed.careerVerdict || defaultCareerVerdict),
    reasonedRecommendation: fresh(reasonedRecommendation),
    whatCouldChangeIt: fresh(whatCouldChangeIt),
    nowSuitable: fresh(nowSuitable),
    nextWindow: fresh(nextWindow),
    optionsComparison: parsedOptions,
    factsAssumptionsMissing,
    firstStep,
    plan14Days,
    checkpoint,
    actionSteps: parsedSteps,
    practicalRecommendation: applyZeroTyposRule(parsed.practicalRecommendation || parsedSteps.map((s, i) => `${i + 1}. ${s}`).join("\n")),
    goReadyUpsellRecommended: isUpsellRecommended,
    goReadyUpsellReason: isUpsellRecommended
      ? applyZeroTyposRule(parsed.goReadyUpsellReason || "מזוהה אלמנט של מתיחות או עימות מול מעסיקים - מומלץ לבחון ארגון ראיות בשירות מגיעים מוכנים.")
      : undefined,
    zodiacProfile: hasNatalAppendix ? profile : undefined,
    zodiacActionGuidance: hasNatalAppendix ? actionGuidance : undefined,
    astroCheck,
    astroProblems: astroProblems.length ? astroProblems : undefined,
    source: usedAi ? aiProvider : "rule-based",
  };
}
