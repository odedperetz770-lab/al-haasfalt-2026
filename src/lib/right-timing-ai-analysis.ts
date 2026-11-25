/**
 * Right Timing — Gemini wraps the local natal/transit engine.
 * Does not invent houses, Rodden ratings, or research-DB results.
 */

import { generateText, aiConfigured, type GenerateEnv } from "./ai-generate";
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

export interface RightTimingAiDiagnosis {
  changeReadinessIndex: number | null;
  dilemmaSummary?: string;
  astrologicalAnalysis: string;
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
  },
): Promise<RightTimingAiDiagnosis> {
  const hasNatalAppendix = Boolean(args.natal && args.natal.sunSign);
  const activeSign = args.zodiacSign || args.natal?.sunSign || "";
  const profile = activeSign ? getZodiacCareerProfile(activeSign) : undefined;
  const actionGuidance = activeSign ? getZodiacActionGuidance(activeSign, args.targetAction) : undefined;

  const profileContext = profile
    ? `
רקע אופציונלי מהנספח (להתייחסות בנספח בלבד):
- סגנון מקצועי בולט של ${profile.sign_he}: ${profile.sales_style}
- חוזקות: ${profile.strengths.join(", ")}
- נקודות לתשומת לב: ${profile.blindspots.join(", ")}
`
    : "";

  const natalDataBlock = hasNatalAppendix && args.natal
    ? `
נתוני הנספח הפרשני האופציונלי (לשימוש בסעיף הנספח בלבד):
- עיר לידה: ${args.birthCityName || "לא צוינה"}
- חמה: ${args.natal.sunSign} (${args.natal.sunDegree}°) · ירח: ${args.natal.moonSign} (${args.natal.moonDegree}°)
- כוכב חמה נטאלי: ${args.natal.mercurySign} · נוגה: ${args.natal.venusSign} · מאדים: ${args.natal.marsSign}
- צדק נטאלי: ${args.natal.jupiterSign ?? ""} · שבתאי נטאלי: ${args.natal.saturnSign ?? ""}
- ${args.natal.angles ? `אופק: ${args.natal.angles.ascendant.sign} ${args.natal.angles.ascendant.degree}° · אמצע שמיים (MC): ${args.natal.angles.midheaven.sign} ${args.natal.angles.midheaven.degree}°` : "שעת לידה לא ידועה — אין אופק ובתים."}
${args.transits ? `- מעברים עכשיו: צדק ב${args.transits.jupiterSign}, שבתאי ב${args.transits.saturnSign}, כוכב חמה נסוג: ${args.transits.mercuryRetrograde ? "כן" : "לא"}` : ""}
${args.hebrewLayerBlock ?? ""}
`
    : "\nהלקוח לא ביקש נספח פרשני אישי — השאר את astrologicalAnalysis ריק (\"\").\n";

  const systemPrompt = `
אתה יועץ מעשי למיקוד החלטות מקצועיות ועסקיות בצומת דרכים.
המטרה: לתת ללקוח סיוע מפורט, מנומק ושימושי להחלטה: סיכום הדילמה, השוואת האפשרויות שהוזנו לפי העדיפות והאילוצים, הפרדה בין עובדות להנחות ומידע חסר, המלצה מנומקת ומותנית (כולל מה עשוי לשנות אותה, ואפשר להמליץ לאסוף מידע לפני שמחליטים), וצעד ראשון עם תוכנית ל־14 יום ונקודת בדיקה.

כללים מחייבים:
1. להתמקד אך ורק בנתונים שהלקוח כתב. אסור להמציא עובדות, מועדים, מספרים או הבטחות הצלחה.
2. אין ייעוץ משפטי, רפואי או פיננסי מחייב.
3. כתיבה ישירה, ברורה, בגוף שני, ללא סלנג שטח וללא סיסמאות.
4. הנספח הפרשני (${hasNatalAppendix ? "התבקש" : "לא התבקש"}): אם לא התבקש, התמקד אך ורק בהחלטה המעשית והחזר astrologicalAnalysis כמחרוזת ריקה.

נתוני הדילמה המלאים:
- שם: ${args.customerName}
- המהלך המתוכנן: ${args.targetAction || "לא צוין"}
- פירוט הדילמה, האפשרויות, העדיפות, המועדים והאילוצים: ${args.dilemmaContext}
- תמונת עיתוי כללית: ${args.timingVerdict.verdictLabel} — ${args.timingVerdict.explanationHebrew}
${profileContext}
${natalDataBlock}
${args.timingWindowsBlock ?? ""}

החזר JSON בלבד, במבנה הבא:
{
  "changeReadinessIndex": 0-100,
  "dilemmaSummary": "2–3 משפטים המסכמים את צומת ההחלטה, העדיפות המרכזית והאילוצים שהוזנו",
  "careerVerdict": "שורת סיכום קצרה: מה הכיוון המומלץ כרגע (כולל אפשרות לאיסוף מידע לפני הכרעה)",
  "optionsComparison": [
    { "option": "שם האפשרות כפי שהוזנה", "pros": "יתרונות לפי הנתונים", "risks": "סיכונים או חסמים", "fit": "התאמה לעדיפות ולאילוצים" }
  ],
  "factsAssumptionsMissing": {
    "facts": ["עובדה מבוססת מתוך דברי הלקוח"],
    "assumptions": ["הנחה שדורשת בדיקה"],
    "missingInfo": ["מידע חסר שכדאי לברר לפני הכרעה"]
  },
  "reasonedRecommendation": "3–5 משפטים: המלצה מנומקת ומותנית המצליבה את האפשרויות מול העדיפות והאילוצים",
  "whatCouldChangeIt": "1–2 משפטים: איזה נתון או תשובה חדשים עשויים לשנות את ההמלצה",
  "firstStep": "צעד ראשון ממוקד לביצוע ב־48 השעות הקרובות",
  "plan14Days": ["ימים 1–4: ...", "ימים 5–10: ...", "ימים 11–14: נקודת בדיקה והכרעה"],
  "checkpoint": "תאריך/תנאי ברור לנקודת הבדיקה בעוד 7–14 יום",
  "actionSteps": ["צעד 1", "צעד 2", "צעד 3"],
  "nowSuitable": "2–3 משפטים: מה נכון לקדם מיד ומה להשהות",
  "nextWindow": "2–3 משפטים: נקודת הביקורת הקרובה ומה צריך לקרות עד אליה",
  "astrologicalAnalysis": "${hasNatalAppendix ? "3–5 משפטים קצרים לנספח הפרשני האופציונלי בלבד" : ""}",
  "practicalRecommendation": "תקציר הצעדים הממוספרים",
  "goReadyUpsellRecommended": false,
  "goReadyUpsellReason": ""
}

goReadyUpsellRecommended = true רק אם הדילמה מציינת עימות קשה מול מנהלים, התעמרות, או חשש לפיטורים/זכויות.
`;

  let jsonText = "";
  let aiProvider: "claude" | "gemini" = "gemini";

  if (aiConfigured(ai)) {
    try {
      const result = await generateText(ai, "right_timing", { prompt: systemPrompt, json: true });
      jsonText = result.text;
      aiProvider = result.provider === "anthropic" ? "claude" : "gemini";
    } catch (e) {
      console.warn("[right-timing-ai] AI call failed:", e);
    }
  }

  let parsed: Partial<RightTimingAiDiagnosis> = {};
  if (jsonText) {
    try {
      const cleanJson = jsonText.replace(/```json/g, "").replace(/```/g, "").trim();
      parsed = JSON.parse(cleanJson);
    } catch (_e) {
      console.warn("[right-timing-ai] Failed to parse AI JSON:", jsonText);
    }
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
  const defaultAstroAnalysis = hasNatalAppendix ? `${defaultNowSuitable} ${args.timingVerdict.explanationHebrew || ""}` : "";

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

  return {
    changeReadinessIndex: usedAi && typeof parsed.changeReadinessIndex === "number" ? parsed.changeReadinessIndex : null,
    dilemmaSummary,
    nowSuitable,
    nextWindow,
    astrologicalAnalysis: hasNatalAppendix ? applyZeroTyposRule(parsed.astrologicalAnalysis || defaultAstroAnalysis) : "",
    careerVerdict: applyZeroTyposRule(parsed.careerVerdict || defaultCareerVerdict),
    reasonedRecommendation,
    whatCouldChangeIt,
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
    source: usedAi ? aiProvider : "rule-based",
  };
}
