/**
 * Small Claim Generator Engine & API Handler
 * Automated Self-Help Small Claims Drafting Engine
 *
 * Implements:
 * 1. Strict validation (plaintiff, defendant, narrative, relief cap <= SMALL_CLAIMS_CEILING_ILS).
 * 2. LLM System Prompt with emotion-to-legal language filtering & anti-hallucination guardrails.
 * 3. Structured output format (Court header with blank line, parties, numbered chronological facts, relief).
 * 4. Print-ready PDF/HTML generator with mandatory statutory disclaimer on every page.
 */

import { SMALL_CLAIMS_CEILING_ILS } from "./small-claims-ceiling";
import { generateText, type GenerateEnv } from "./ai-generate";
import { queryRelevantSections, formatSectionsForPrompt } from "./statutory-rag";
import { VENUE_BASIS_COPY } from "../content/disclaimers";
import { verifiedFactText } from "./legal-facts";

export type VenueBasis = keyof typeof VENUE_BASIS_COPY.options;

/** The venue basis the customer chose, only if it is one of the three keys and the venue rule is a verified legal fact. */
export function parseVenueBasis(value: unknown, facts?: Parameters<typeof verifiedFactText>[1]): VenueBasis | undefined {
  if (typeof value !== "string" || !Object.prototype.hasOwnProperty.call(VENUE_BASIS_COPY.options, value)) return undefined;
  return verifiedFactText("small-claims-venue-rule", facts) !== null ? (value as VenueBasis) : undefined;
}

/** One line for the claim, e.g. "הסמכות המקומית: מקום הנכס"; null when no basis was chosen. */
export function venueBasisLine(basis?: string): string | null {
  return basis && Object.prototype.hasOwnProperty.call(VENUE_BASIS_COPY.options, basis)
    ? `${VENUE_BASIS_COPY.claimLine}: ${VENUE_BASIS_COPY.options[basis as VenueBasis]}`
    : null;
}

export const SMALL_CLAIM_MAX_AMOUNT_ILS = SMALL_CLAIMS_CEILING_ILS;

export const SMALL_CLAIM_MANDATORY_DISCLAIMER =
  "הבהרה משפטית: מסמך זה הופק באופן אוטומטי על ידי המשתמש באמצעות כלי עזר טכנולוגי לעריכה ולמילוי עצמי (Self-Help) באתר 'על האספלט'. המסמך מתבסס אך ורק על העובדות, הנתונים והגרסה שהזין המשתמש. הפלטפורמה אינה משרד עורכי דין, אינה מפעילה שיקול דעת משפטי ואינה מעניקה ייעוץ, חיווי דעת, אבחון סיכויי תביעה או ייצוג משפטי. האחריות המלאה לבדיקת תוכן המסמך, דיוקו, תואמותו המשפטית והגשתו לרשויות או לבית המשפט חלה על המשתמש בלבד.";

export interface SmallClaimPlaintiff {
  fullName: string;
  idNumber: string;
  address: string;
  phone: string;
  email: string;
}

export interface SmallClaimDefendant {
  name: string;
  idOrCorpNumber?: string;
  address: string;
  phone?: string;
}

export interface SmallClaimPayload {
  plaintiff: SmallClaimPlaintiff;
  defendant: SmallClaimDefendant;
  narrative: {
    story: string;
    incidentDate?: string;
    promisedVsDelivered?: string;
  };
  relief: {
    amountIls: number;
    damagesBreakdown: string;
  };
  courtCity?: string;
  /** Optional: what the court choice is based on (only sent once the venue rule is verified). */
  venueBasis?: VenueBasis;
}

export interface ValidationResult {
  valid: boolean;
  error?: string;
  field?: string;
}

/**
 * Validates small claim input payload against statutory limits and required fields.
 */
export function validateSmallClaimPayload(data: any): ValidationResult {
  if (!data || typeof data !== "object") {
    return { valid: false, error: "נתונים חסרים או בקשה לא תקינה." };
  }

  // 1. Plaintiff validation
  const p = data.plaintiff;
  if (!p || typeof p !== "object") {
    return { valid: false, error: "חסרים פרטי התובע/ת.", field: "plaintiff" };
  }
  if (!p.fullName || typeof p.fullName !== "string" || !p.fullName.trim()) {
    return { valid: false, error: "נא להזין שם מלא של התובע/ת.", field: "plaintiff.fullName" };
  }
  if (!p.idNumber || typeof p.idNumber !== "string" || !p.idNumber.trim()) {
    return { valid: false, error: "נא להזין מספר תעודת זהות של התובע/ת.", field: "plaintiff.idNumber" };
  }
  if (!p.address || typeof p.address !== "string" || !p.address.trim()) {
    return { valid: false, error: "נא להזין כתובת מלאה של התובע/ת.", field: "plaintiff.address" };
  }
  if (!p.phone || typeof p.phone !== "string" || !p.phone.trim()) {
    return { valid: false, error: "נא להזין טלפון נייד תקין.", field: "plaintiff.phone" };
  }
  if (!p.email || typeof p.email !== "string" || !p.email.includes("@")) {
    return { valid: false, error: "נא להזין כתובת אימייל תקינה.", field: "plaintiff.email" };
  }

  // 2. Defendant validation
  const d = data.defendant;
  if (!d || typeof d !== "object") {
    return { valid: false, error: "חסרים פרטי הנתבע/ת.", field: "defendant" };
  }
  if (!d.name || typeof d.name !== "string" || !d.name.trim()) {
    return { valid: false, error: "נא להזין שם הנתבע/ת (חברה או אדם).", field: "defendant.name" };
  }
  if (!d.address || typeof d.address !== "string" || !d.address.trim()) {
    return { valid: false, error: "נא להזין כתובת למשלוח כתבי בי-דין של הנתבע/ת.", field: "defendant.address" };
  }

  // 3. Narrative validation
  const n = data.narrative;
  if (!n || typeof n !== "object" || !n.story || typeof n.story !== "string" || n.story.trim().length < 15) {
    return { valid: false, error: "נא לפרט את סיפור המעשה (לפחות 15 תווים).", field: "narrative.story" };
  }

  // 4. Relief validation & statutory cap
  const r = data.relief;
  if (!r || typeof r !== "object") {
    return { valid: false, error: "חסרים פרטי הסעד וסכום התביעה.", field: "relief" };
  }

  const amount = Number(r.amountIls);
  if (isNaN(amount) || amount <= 0) {
    return { valid: false, error: "סכום התביעה חייב להיות מספר חיובי הגדול מ-0 ₪.", field: "relief.amountIls" };
  }

  if (amount > SMALL_CLAIM_MAX_AMOUNT_ILS) {
    return {
      valid: false,
      error: `סכום התביעה (${amount.toLocaleString("he-IL")} ₪) עולה על תקרת בית המשפט לתביעות קטנות (${SMALL_CLAIM_MAX_AMOUNT_ILS.toLocaleString("he-IL")} ₪). לתביעות בסכום גבוה יותר יש לפנות לבית משפט השלום.`,
      field: "relief.amountIls",
    };
  }

  if (!r.damagesBreakdown || typeof r.damagesBreakdown !== "string" || !r.damagesBreakdown.trim()) {
    return { valid: false, error: "נא לפרט את רכיבי הנזק המרכיבים את סכום התביעה.", field: "relief.damagesBreakdown" };
  }

  return { valid: true };
}

export const SMALL_CLAIM_SYSTEM_PROMPT = `
אתה עוזר משפטי אוטומטי מומחה לניסוח כתבי תביעה בבית המשפט לתביעות קטנות בישראל.
תפקידך: לתרגם את סיפור המעשה והעובדות שהזין התובע לכתב תביעה פורמלי, ענייני, מדויק ואובייקטיבי לפי סדרי הדין בישראל.

STRICT FORM-FILLING BOUNDARIES (NO AI STRATEGY):
1. Inject user-provided factual fields strictly into pre-approved, static document templates.
2. DO NOT generate independent legal threats, tactical litigation strategies, or unauthorized legal claims.
3. Ensure all generated claim forms/letters retain the hardcoded Self-Help footer defined in MASTERPIECE 1.

STRICT OPERATIONAL BOUNDARIES (SELF-HELP ONLY):
1. You operate strictly as a factual formatting tool (Input -> Structured Output) for Self-Help purposes.
2. DO NOT calculate or output legal success odds, win probabilities, or case strength assessments (e.g., NEVER say "You have an 80% chance of winning").
3. DO NOT offer strategic legal advice, tactical recommendations, cause of action selection, or claim amount recommendations.
4. DO NOT conduct independent fault analysis not directly provided by user input.
5. In GoReady simulation: limit all questions to factual and chronological clarification based strictly on user-submitted data.

הנחיות קפדניות ו-Guardrails:
1. המרת שפה ואיפוק רגשי: סנן קללות, עלבונות ותיאורים אמוציונליים, ותרגם אותם לטענות עובדתיות ומשפטיות צלולות (למשל: במקום "הנוכל רימה אותי" -> "הנתבע לא סיפק את התמורה כפי שסוכם בין הצדדים").
2. איסור מוחלט על המצאות (No Hallucinations): התבסס אך ורק על העובדות, המועדים והסכומים שהזין המשתמש. אל תוסיף עובדות או אירועים שלא צוינו.
3. חקיקה רלוונטית: צטט חוקים ישראליים רלוונטיים מתוך ספר החוקים הפתוח (חוק החוזים, חוק הגנת הצרכן, חוק המכר, פקודת הנזיקין) רק ככל שהם נובעים ישירות מהעובדות.
4. מבנה פלט קשיח:
   - כותרת: בבית המשפט לתביעות קטנות ב-__________ (השאר קו ריק למיקום הערכאה)
   - כותרת צדדים מלאה: תובע/ת ונתבע/ת עם כל הפרטים המזהים
   - מהות התביעה: כספית / חוזית / נזיקית על סך X ₪
   - פרק א': העובדות המהוות את עילת התביעה (סעיפים כרונולוגיים ממוספרים: 1, 2, 3...)
   - פרק ב': הטיעון המשפטי והפרת החובות
   - פרק ג': פירוט ראשי הנזק והסעד המבוקש
   - רשימת נספחים ממוספרת (נספח א', נספח ב'...)
   - חתימת התובע/ת
`.trim();

/**
 * Generates the full formatted legal claim text using AI (or deterministic template fallback).
 */
export async function generateSmallClaimDraft(
  payload: SmallClaimPayload,
  env?: GenerateEnv
): Promise<{ claimText: string; htmlContent: string; modelUsed: string }> {
  const { plaintiff, defendant, narrative, relief, courtCity, venueBasis } = payload;
  // Fact-gated again here: the generate endpoint must not add the line while the venue rule is unverified.
  const venueLine = venueBasisLine(parseVenueBasis(venueBasis));
  const courtHeader = (courtCity
    ? `בבית המשפט לתביעות קטנות ב-${courtCity}`
    : `בבית המשפט לתביעות קטנות ב-__________`) + (venueLine ? `
${venueLine}` : "");

  const db = (env as any)?.DB ?? null;
  const groundedSections = await queryRelevantSections(db, `${narrative.story} ${relief.damagesBreakdown}`, { limit: 3 });
  const statutoryContext = formatSectionsForPrompt(groundedSections);

  const prompt = `
נסח כתב תביעה מלא לתביעות קטנות על בסיס הנתונים הבאים:

פרטי בית המשפט: ${courtHeader}

פרטי התובע/ת:
שם מלא: ${plaintiff.fullName}
ת.ז: ${plaintiff.idNumber}
כתובת: ${plaintiff.address}
טלפון: ${plaintiff.phone}
אימייל: ${plaintiff.email}

פרטי הנתבע/ת:
שם: ${defendant.name}
ח.פ / ת.ז: ${defendant.idOrCorpNumber || "ידוע לתובע/ת"}
כתובת למסירה: ${defendant.address}
טלפון: ${defendant.phone || "לא צוין"}

סכום התביעה: ${relief.amountIls.toLocaleString("he-IL")} ₪
פירוט רכיבי הנזק: ${relief.damagesBreakdown}

סיפור המעשה ועובדות המקרה:
${narrative.story}
${narrative.incidentDate ? `מועד האירוע: ${narrative.incidentDate}` : ""}
${narrative.promisedVsDelivered ? `מה הובטח לעומת מה שסופק: ${narrative.promisedVsDelivered}` : ""}

${statutoryContext}

ערוך את כתב התביעה בסעיפים ממוספרים, בשפה משפטית רשמית ומאופקת, תוך ביסוס העילות על סעיפי החוק שאותרו לעיל.
`.trim();

  let claimText = "";
  let modelUsed = "deterministic_template";

  if (env && (env.ANTHROPIC_API_KEY)) {
    try {
      const response = await generateText(
        env,
        "small_claims_draft",
        {
          system: SMALL_CLAIM_SYSTEM_PROMPT,
          prompt,
        }
      );
      claimText = response.text;
      modelUsed = response.model;
    } catch (e) {
      console.warn("[SmallClaimGenerator] AI generation error, using fallback template:", e);
    }
  }

  if (!claimText) {
    // Deterministic fallback template
    const storyParagraphs = narrative.story
      .split(/[\r\n]+/)
      .filter((p) => p.trim().length > 0);

    claimText = `
${courtHeader}

בעניין שבין:

התובע/ת:
${plaintiff.fullName}, ת.ז. ${plaintiff.idNumber}
כתובת: ${plaintiff.address}
טלפון: ${plaintiff.phone}
דוא"ל: ${plaintiff.email}

נ ג ד

הנתבע/ת:
${defendant.name}${defendant.idOrCorpNumber ? `, ח.פ./ת.ז. ${defendant.idOrCorpNumber}` : ""}
כתובת: ${defendant.address}
טלפון: ${defendant.phone || "כמפורט במסמכי ההתקשרות"}

מהות התביעה: כספית / חוזית
סכום התביעה: ${relief.amountIls.toLocaleString("he-IL")} ₪

כתב תביעה

א. הצדדים
1. התובע/ת הינו/ה אדם פרטי אשר התקשר/ה עם הנתבע/ת בעסקה כמפורט להלן.
2. הנתבע/ת הינה ישות משפטית / אדם פרטי העוסק במתן השירותים או המוצרים נשוא תביעה זו.

ב. פירוט העובדות ועילת התביעה
${storyParagraphs.map((para, i) => `${i + 3}. ${para}`).join("\n")}
${narrative.promisedVsDelivered ? `${storyParagraphs.length + 3}. יוער כי הובטח לתובע/ת: ${narrative.promisedVsDelivered}, אולם בפועל הדבר לא קוים.` : ""}

ג. הטיעון המשפטי וראשי הנזק
${storyParagraphs.length + 4}. בהתנהלות הנתבע/ת יש משום הפרת הסכם יסודית, הטעיה לפי חוק הגנת הצרכן, תשמ״א-1981, ו/או עשיית עושר ולא במשפט.
${storyParagraphs.length + 5}. כתוצאה ישירה ממעשי ומחדלי הנתבע/ת, נגרמו לתובע/ת הנזקים הבאים: ${relief.damagesBreakdown}.

ד. הסעדים המבוקשים
${storyParagraphs.length + 6}. אשר על כן, מתבקש בית המשפט הנכבד לזמן את הנתבע/ת לדין ולחייבו/ה לשלם לתובע/ת את הסכומים הבאים:
  א. סך של ${relief.amountIls.toLocaleString("he-IL")} ₪ בגין הנזקים המפורטים לעיל.
  ב. הוצאות משפט, אגרת בית משפט, ובזבוז זמן בסכום שייקבע על ידי בית המשפט.
  ג. הפרשי הצמדה וריבית כחוק מיום הגשת התביעה ועד למועד התשלום המלא בפועל.

רשימת נספחים:
- נספח א': העתק הסכם / הזמנה / חשבונית.
- נספח ב': העתק תכתובות, מסרונים ופניות בכתב.
- נספח ג': אסמכתאות להוכחת הנזק ועלויות תיקון.

תאריך: ${new Date().toLocaleDateString("he-IL")}

בכבוד רב,
${plaintiff.fullName}
`.trim();
  }

  const htmlContent = buildClaimDocumentHtml(payload, claimText);

  return {
    claimText,
    htmlContent,
    modelUsed,
  };
}

/**
 * Builds standard print-ready HTML/PDF representation with persistent page-bottom disclaimers.
 */
export function buildClaimDocumentHtml(
  payload: SmallClaimPayload,
  claimText: string
): string {
  const paragraphs = claimText
    .split("\n\n")
    .map((p) => `<p style="margin-bottom: 12px; line-height: 1.7; text-align: justify;">${p.replace(/\n/g, "<br/>")}</p>`)
    .join("");

  return `
<!DOCTYPE html>
<html lang="he" dir="rtl">
<head>
  <meta charset="utf-8"/>
  <title>כתב תביעה - תביעות קטנות - ${payload.plaintiff.fullName}</title>
  <style>
    @page {
      size: A4;
      margin: 25mm 20mm 25mm 20mm;
      @bottom-center {
        content: "${SMALL_CLAIM_MANDATORY_DISCLAIMER}";
        font-size: 8pt;
        color: #64748b;
        font-family: sans-serif;
      }
    }
    body {
      font-family: 'David', 'Frank Ruehl', 'Times New Roman', serif;
      font-size: 12pt;
      line-height: 1.6;
      color: #000;
      direction: rtl;
      margin: 0;
      padding: 24px;
      background: #fff;
    }
    .watermark-banner {
      border: 2px dashed #d97706;
      background: #fef3c7;
      color: #78350f;
      padding: 8px 12px;
      text-align: center;
      font-size: 10pt;
      font-weight: bold;
      border-radius: 6px;
      margin-bottom: 20px;
      font-family: sans-serif;
    }
    .court-header {
      text-align: center;
      font-weight: bold;
      font-size: 14pt;
      margin-bottom: 24px;
      border-bottom: 2px solid #000;
      padding-bottom: 10px;
    }
    .content {
      margin-bottom: 24px;
    }
    .footer-disclaimer {
      margin-top: 30px;
      padding: 10px;
      background: #f8fafc;
      border: 1px solid #cbd5e1;
      border-radius: 6px;
      font-size: 8.5pt;
      color: #475569;
      font-family: sans-serif;
      line-height: 1.4;
      text-align: center;
    }
    @media print {
      body { padding: 0; }
      .no-print { display: none !important; }
      .watermark-banner { border-color: #999; color: #333; background: #eee; }
    }
  </style>
</head>
<body>
  <div class="watermark-banner">
    ⚠️ טיוטה אוטומטית להמחשה בלבד – אינו מהווה ייעוץ משפטי מחייב
  </div>

  <div class="court-header">
    כתב תביעה לבית המשפט לתביעות קטנות
  </div>

  <div class="content">
    ${paragraphs}
  </div>

  <div class="footer-disclaimer">
    ${SMALL_CLAIM_MANDATORY_DISCLAIMER}
  </div>
</body>
</html>
  `.trim();
}

/**
 * Worker API Handler for POST /api/services/small-claim/generate
 */
export async function handleSmallClaimGenerate(
  request: Request,
  env: any
): Promise<Response> {
  const corsHeaders = {
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type",
  };

  if (request.method === "OPTIONS") {
    return new Response(null, { status: 204, headers: corsHeaders });
  }

  if (request.method !== "POST") {
    return Response.json(
      { ok: false, error: "Method not allowed" },
      { status: 405, headers: corsHeaders }
    );
  }

  let body: any;
  try {
    body = await request.json();
  } catch {
    return Response.json(
      { ok: false, error: "בקשה לא תקינה (Invalid JSON)." },
      { status: 400, headers: corsHeaders }
    );
  }

  const validation = validateSmallClaimPayload(body);
  if (!validation.valid) {
    return Response.json(
      { ok: false, error: validation.error, field: validation.field },
      { status: 400, headers: corsHeaders }
    );
  }

  try {
    const result = await generateSmallClaimDraft(body, env);
    return Response.json(
      {
        ok: true,
        claimText: result.claimText,
        htmlContent: result.htmlContent,
        modelUsed: result.modelUsed,
        disclaimer: SMALL_CLAIM_MANDATORY_DISCLAIMER,
      },
      { status: 200, headers: corsHeaders }
    );
  } catch (err: any) {
    console.error("[SmallClaimApi] generation error:", err);
    return Response.json(
      { ok: false, error: err?.message || "שגיאה פנימית בהפקת כתב התביעה." },
      { status: 500, headers: corsHeaders }
    );
  }
}
