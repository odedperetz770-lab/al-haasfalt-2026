/**
 * Self-service document tool (legal-tech hub). The customer writes; Claude only edits and
 * orders their words (SELF_AUTHORED_RULES), and stripForeignLegalLines() removes any line
 * with legal wording the customer did not use. No legal argument, statute citation or
 * remedy is added (section 20 of the Bar Association Law, 1961).
 */

import { SELF_AUTHORED_RULES, stripForeignLegalLines } from "../self-authored-claim";
import { generateText, type GenerateEnv } from "../ai-generate";
import type { LegalTechCaseType } from "./types";
import { formatLegalDisclaimerHtml } from "../legal-disclaimer";
import { retrieveGroundingContext } from "./rag-store";

export interface LegalDraftOptions {
  caseType: LegalTechCaseType;
  title: string;
  parties: {
    applicant: {
      name: string;
      idNumber: string;
      address: string;
      phone: string;
      email?: string;
    };
    respondent: {
      name: string;
      idNumber?: string;
      address?: string;
      phone?: string;
      email?: string;
    };
  };
  facts: string[];
  claimAmountIls?: number;
  extractedOcrData?: Record<string, any>;
  customInstructions?: string;
}

export interface LegalDraftResult {
  title: string;
  formattedText: string;
  htmlContent: string;
  clausesCount: number;
  annexes: Array<{ label: string; description: string }>;
  modelUsed: string;
  disclaimer: string;
}

export const STATUTORY_DISCLAIMER_TEXT =
  "הבהרה משפטית סטטוטורית: מסמך זה הופק באמצעות מערכת טכנולוגית אוטונומית לעריכת כתבי טענות ומסמכים, בהתבסס על הנתונים שהוזנו על ידי המשתמש. השירות אינו מהווה ייעוץ משפטי כהגדרתו בחוק לשכת עורכי הדין, תשכ״א-1961. האחריות הבלעדית על נכונות העובדות ועל הגשת המסמך לרשות המוסמכת מוטלת על המשתמש.";

export const MANDATORY_LEGAL_CLOSING_PARAGRAPH =
  "מידע זה מבוסס על ניתוח אוטומטי של חקיקה ופסיקה ציבורית פתוחה. מומלץ בחום להתייעץ עם איש מקצוע מוסמך בטרם חתימה או הגשת מסמכים רשמיים.";

export const DRAFT_WATERMARK_HEADING =
  "טיוטה אוטומטית להמחשה בלבד – אינו מהווה ייעוץ משפטי מחייב.";

/**
 * Builds HTML presentation for generated legal documents.
 */
function buildDocumentHtml(title: string, bodyText: string, disclaimerText: string): string {
  const paragraphs = bodyText
    .split("\n\n")
    .map((p) => `<p style="margin-bottom: 14px; line-height: 1.7; text-align: justify;">${p.replace(/\n/g, "<br/>")}</p>`)
    .join("");

  return `
<!DOCTYPE html>
<html lang="he" dir="rtl">
<head>
  <meta charset="utf-8"/>
  <title>${title}</title>
  <style>
    @page { size: A4; margin: 25mm 20mm 25mm 20mm; }
    body {
      font-family: 'David', 'Frank Ruehl', 'Times New Roman', serif;
      font-size: 12pt;
      line-height: 1.6;
      color: #000;
      direction: rtl;
      margin: 0;
      padding: 20px;
    }
    .header { text-align: center; font-weight: bold; margin-bottom: 24px; border-bottom: 2px solid #000; padding-bottom: 12px; }
    .parties { margin-bottom: 20px; }
    .watermark-banner {
      border: 2px dashed #d97706;
      background: #fef3c7;
      color: #78350f;
      padding: 10px 14px;
      text-align: center;
      font-size: 11pt;
      font-weight: bold;
      border-radius: 8px;
    }
    .disclaimer {
      margin-top: 24px;
      padding: 12px;
      background-color: #f1f5f9;
      border: 1px solid #cbd5e1;
      font-size: 9pt;
      color: #475569;
      border-radius: 4px;
    }
    .closing-note {
      margin-top: 18px;
      font-weight: bold;
      color: #334155;
      font-size: 10pt;
      border-top: 1px solid #cbd5e1;
      padding-top: 10px;
    }
  </style>
</head>
<body>
  <div class="watermark-banner" style="margin-bottom: 24px;">
    ⚠️ ${DRAFT_WATERMARK_HEADING}
  </div>

  <div class="header">
    <h2 style="margin: 0 0 6px 0;">${title}</h2>
    <div style="font-size: 10pt; color: #475569; font-weight: normal;">הופק באמצעות "העוזר הטכנולוגי החכם למסמכים ומידע משפטי"</div>
  </div>

  <div class="content">
    ${paragraphs}
  </div>

  <div class="closing-note">
    ${MANDATORY_LEGAL_CLOSING_PARAGRAPH}
  </div>

  <div class="watermark-banner" style="margin-top: 24px;">
    ⚠️ ${DRAFT_WATERMARK_HEADING}
  </div>

  <div class="disclaimer">
    ${disclaimerText}
  </div>
</body>
</html>
  `.trim();
}

/**
 * Generates a structured court-ready legal draft using AI and open statutory RAG.
 */
export async function generateLegalDraft(
  options: LegalDraftOptions,
  env?: GenerateEnv
): Promise<LegalDraftResult> {
  const { caseType, title, parties, facts, claimAmountIls, extractedOcrData, customInstructions } = options;
  const grounding = await retrieveGroundingContext(caseType, (env as any)?.DB);

  // Self-authoring model (section 20 of the Bar Association Law): the customer's own words,
  // organized. No legal argument, statute citation or remedy the customer did not write.
  const customerText = [...facts, customInstructions ?? ""].join("\n");
  const prompt = `
${SELF_AUTHORED_RULES}

STRICT FORM-FILLING BOUNDARIES (NO AI STRATEGY):
1. Inject user-provided factual fields strictly into pre-approved, static document templates.
2. DO NOT generate independent legal threats, tactical litigation strategies, or unauthorized legal claims.
3. Ensure all generated claim forms/letters retain the hardcoded Self-Help footer defined in MASTERPIECE 1.

המשימה: לסדר את דברי הלקוח למסמך מסוג "${title}", בגוף ראשון, בשמו.

פרטי הצדדים (כפי שהלקוח מילא):
- הפונה: ${parties.applicant.name}, ת.ז/ח.פ: ${parties.applicant.idNumber}, כתובת: ${parties.applicant.address}, טלפון: ${parties.applicant.phone}
- הצד השני: ${parties.respondent.name}${parties.respondent.idNumber ? `, ת.ז/ח.פ: ${parties.respondent.idNumber}` : ""}${parties.respondent.address ? `, כתובת: ${parties.respondent.address}` : ""}

הסכום שהלקוח ציין: ${claimAmountIls ? `${claimAmountIls.toLocaleString("he-IL")} ₪` : "לא צוין"}

מה שהלקוח כתב:
${facts.map((f, i) => `${i + 1}. ${f}`).join("\n")}
${extractedOcrData ? `\nנתונים שחולצו מהמסמכים שהלקוח העלה:\n${JSON.stringify(extractedOcrData, null, 2)}` : ""}
${customInstructions ? `\nמה הלקוח מבקש, במילים שלו: ${customInstructions}` : ""}

מבנה: פרטי הצדדים; "מה קרה" בסעיפים ממוספרים לפי סדר הזמנים; "מה אני מבקש/ת" רק ממה שהלקוח כתב (אם לא כתב — שורה בסוגריים: [כאן כותבים במילים שלכם מה אתם מבקשים]); רשימת המסמכים שצירף; חתימה: ${parties.applicant.name}.
טקסט בלבד, בלי הקדמה.
`.trim();

  let formattedText = "";
  let modelUsed = "open_rag_template";

  if (env && (env.ANTHROPIC_API_KEY)) {
    try {
      const response = await generateText(
        env,
        "small_claims_draft", // Routes to Heavy tier (Claude Fable 5.1 / fallback Gemini)
        {
          system: `את/ה עורך/ת לשון שמסדר/ת את דברי הלקוח. לא עורך דין ולא יועץ משפטי. אסור להוסיף טענות, סעיפי חוק או בקשות משלך.

STRICT OPERATIONAL BOUNDARIES (SELF-HELP ONLY):
1. You operate strictly as a factual formatting tool (Input -> Structured Output) for Self-Help purposes.
2. DO NOT calculate or output legal success odds, win probabilities, or case strength assessments (e.g., NEVER say "You have an 80% chance of winning").
3. DO NOT offer strategic legal advice, tactical recommendations, cause of action selection, or claim amount recommendations.
4. DO NOT conduct independent fault analysis not directly provided by user input.
5. In GoReady simulation: limit all questions to factual and chronological clarification based strictly on user-submitted data.`,
          prompt,
        }
      );
      const checked = stripForeignLegalLines(customerText, response.text);
      formattedText = checked.text;
      modelUsed = response.model;
    } catch (e) {
      console.warn("[DraftingEngine] AI generation failed, using deterministic template fallback:", e);
    }
  }

  // Fallback template when offline or running tests
  if (!formattedText) {
    const statutesCite = grounding.template.governingStatutes.join(", ");
    formattedText = `
ב${grounding.template.courtForum}

בעניין שבין:
${parties.applicant.name}, ת.ז. ${parties.applicant.idNumber}
כתובת: ${parties.applicant.address}
טלפון: ${parties.applicant.phone}
(להלן: "המבקש/ת / התובע/ת")

נ ג ד

${parties.respondent.name}${parties.respondent.idNumber ? `, ת.ז./ח.פ. ${parties.respondent.idNumber}` : ""}
כתובת: ${parties.respondent.address || "כמפורט במסמכי ההתקשרות"}
(להלן: "המשיב/ה / הנתבע/ת")

מהות ההליך: ${title}
סכום התביעה / הדרישה: ${claimAmountIls ? `₪${claimAmountIls.toLocaleString("he-IL")}` : "כמפורט בגוף הבקשה"}

כתב טענות
${grounding.template.clausesOutline.map((clause, idx) => `
פרק ${idx + 1}: ${clause}
${idx === 0 ? "1. המבקש/ת מתכבד/ת להגיש בזאת כתב טענות זה בהתאם לדין ולסדרי הדין הנהוגים בערכאה זו." : ""}
${idx === 1 ? facts.map((f, fi) => `${fi + 2}. ${f}`).join("\n") : ""}
${idx === 2 ? `${facts.length + 2}. [כאן כותבים במילים שלכם למה, לדעתכם, הצד השני צריך לשלם או לפעול]` : ""}
${idx === 3 ? `${facts.length + 3}. ${customInstructions?.trim() || "[כאן כותבים במילים שלכם מה אתם מבקשים]"}` : ""}
`).join("\n")}

רשימת נספחים:
${grounding.template.mandatoryAnnexes.map((annex, ai) => `נספח ${String.fromCharCode(1488 + ai)}': ${annex}`).join("\n")}

היום: ${new Date().toLocaleDateString("he-IL")}
בכבוד רב,
${parties.applicant.name}
`.trim();
  }

  const htmlContent = buildDocumentHtml(title, formattedText, STATUTORY_DISCLAIMER_TEXT);

  return {
    title,
    formattedText,
    htmlContent,
    clausesCount: (formattedText.match(/^\d+\./gm) || []).length,
    annexes: [
      { label: "נספח א'", description: "מסמכי ראיות ואסמכתאות" },
      { label: "נספח ב'", description: "התראות ותכתובות מקדימות" },
    ],
    modelUsed,
    disclaimer: STATUTORY_DISCLAIMER_TEXT,
  };
}
