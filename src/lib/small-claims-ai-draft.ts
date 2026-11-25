// Real Gemini-powered draft generator for the two small-claims services
// (filing a claim / statement of defense). Deliberately reuses GoReady's
// file-upload plumbing and output shape (GoReadyAnalysisFile /
// GoReadyAnalysisResult / renderGoReadyReportPage) instead of inventing a
// parallel format - same "AI-assisted, human-reviewed, never auto-sent"
// rule as every other service on the site.

import { generateText, type GenerateEnv } from "./ai-generate";
import { getKnowledgeBrief } from "./knowledge-bases/packs";
import { SMALL_CLAIMS_LAW_BRIEF } from "./knowledge-packs/small-claims-law";
import type { GoReadyAnalysisFile, GoReadyAnalysisResult } from "./goready-ai-analysis";

const INLINE_BYTE_BUDGET = 12 * 1024 * 1024;

export type SmallClaimsRole = "plaintiff" | "defendant";

export interface SmallClaimsCaseFacts {
  myCity?: string;
  opposingPartyName?: string;
  opposingPartyCity?: string;
  claimAmount?: number;
  serviceDate?: string; // when the statement of claim was served on the defendant, if role === "defendant"
  fileCategories?: Array<{ name: string; category: string; label: string }>;
}

function arrayBufferToBase64(buffer: ArrayBuffer): string {
  const bytes = new Uint8Array(buffer);
  let binary = "";
  const chunkSize = 8192;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunkSize));
  }
  return btoa(binary);
}

export async function draftSmallClaimsDocument(
  ai: GenerateEnv,
  role: SmallClaimsRole,
  files: GoReadyAnalysisFile[],
  freeText: string,
  facts: SmallClaimsCaseFacts,
  /** Verbatim statute sections from the Open Law Book (formatStatutesForPrompt). */
  statutesBlock?: string,
): Promise<GoReadyAnalysisResult | null> {
  const includedFiles: GoReadyAnalysisFile[] = [];
  let budgetUsed = 0;
  for (const file of files) {
    if (budgetUsed + file.buffer.byteLength > INLINE_BYTE_BUDGET) continue;
    includedFiles.push(file);
    budgetUsed += file.buffer.byteLength;
  }
  if (includedFiles.length === 0 && !freeText) return null;

  const roleBrief =
    role === "plaintiff"
      ? getKnowledgeBrief("small-claim-filing")
      : getKnowledgeBrief("statement-of-defense");

  const categoryNotes = facts.fileCategories && facts.fileCategories.length
    ? "רשימת קבצים וקטגוריות שהועלו (לשימוש כנספחים בהגנה):\n" +
      facts.fileCategories.map((fc, idx) => `נספח ${idx + 1}: קובץ "${fc.name}" (קטגוריה: ${fc.label})`).join("\n")
    : "";

  const factsLines = [
    facts.myCity ? `עיר המבקש/ת: ${facts.myCity}` : "",
    facts.opposingPartyName ? `שם הצד שכנגד: ${facts.opposingPartyName}` : "",
    facts.opposingPartyCity ? `עיר הצד שכנגד: ${facts.opposingPartyCity}` : "",
    typeof facts.claimAmount === "number" ? `סכום נטען: ${facts.claimAmount} ₪` : "",
    role === "defendant" && facts.serviceDate ? `מועד המצאת כתב התביעה: ${facts.serviceDate}` : "",
    categoryNotes,
  ]
    .filter(Boolean)
    .join("\n");

  const prompt =
    role === "plaintiff"
      ? `אתה עוזר משפטי בכיר בישראל, מסייע להרכבת כתב תביעה קטנה.
${roleBrief}

פרטי המקרה שסופקו:
${factsLines || "(לא סופקו פרטים נוספים)"}

הערות/תיאור המקרה מהלקוח:
${freeText || "(אין)"}

המשימות שלך (מהחומר שצורף ומהטקסט בלבד — אל תמציא עובדות):
1. תקציר עובדתי של המחלוקת.
2. ציר זמן כרונולוגי של האירועים הרלוונטיים.
3. פירוט הסכום הנטען ואופן החישוב (אם ניתן לחשב מהחומר).
4. הערכת סמכות מקומית: איזה בית משפט מתאים לפי מקום מגורי/עסק הנתבע (עיר הצד שכנגד שסופקה) — ציין שזו הערכה ראשונית בלבד.
5. חוזקות וסיכונים ראייתיים, וראיות שחסרות ומומלץ לצרף.
6. ציטוטים מדויקים מהחומר שתומכים בטענות.

החזר אך ורק JSON תקין:
{
  "summary": string,
  "timeline": [{ "date": string, "event": string }],
  "contradictions": [{ "description": string, "evidenceRefs": string }],
  "financialClaims": [{ "claimType": string, "calculatedAmount": string, "legalGround": string, "basis": string }],
  "legalAssessment": { "strengths": string[], "risks": string[], "missingEvidence": string[] },
  "keyQuotes": string[]
}`
      : `אתה עוזר משפטי בכיר בישראל, מומחה לניסוח והרכבת כתב הגנה בתביעות קטנות.
${roleBrief}

פרטי המקרה והראיות שסופקו:
${factsLines || "(לא סופקו פרטים נוספים)"}

טקסט כתב התביעה שהומצא, ו/או הערות הנתבע וגרסתו:
${freeText || "(אין)"}

${statutesBlock ?? ""}

הנחיות קריטיות לניתוח ולניסוח כתב ההגנה:
1. נתח את כל הקבצים במקביל (קובץ כתב התביעה, צילומי מסך והתכתבויות וואטסאפ, תמונות מצב, הקלטות שמע ותמלולים).
2. חלץ בצורה שיטתית את סעיפי כתב התביעה וטענות התובע.
3. הצלב את הראיות מתוך התמונות, המסמכים והתמלולים מול כל סעיף בכתב התביעה.
4. הפק כתב הגנה שלם המפנה מפורשות לנספחים במספרים, באותו מספור של רשימת הקבצים שלמעלה, כי כך הם ממוספרים בספר הנספחים (לדוגמה: "נספח 1 - כתב התביעה וההזמנה לדין", "נספח 2 - התכתבות וואטסאפ מיום...", "נספח 3 - הקלטת שיחה / קבלה").
5. תחת contradictions: לכל טענה מרכזית של התובע, פרט את גרסת ההגנה המדויקת והפנה לראיה/הנספח הרלוונטי (evidenceRefs: "נספח 1", "נספח 2" וכד').
6. תחת summary: סכם את תמצית ההגנה, עילות הדחייה של התביעה, והרשימה המלאה של הנספחים המצורפים.
7. אם ${SMALL_CLAIMS_LAW_BRIEF.defendantDeadlineDays} הימים להגשה עלולים לחלוף (מועד המצאה שסופק, אם סופק) — סמן זאת כסיכון דחוף ב-"risks".
8. פרט חוזקות וסיכונים ראייתיים וציטוטים מתוך הראיות שתומכים בגרסת הנתבע.

החזר אך ורק JSON תקין:
{
  "summary": string,
  "timeline": [{ "date": string, "event": string }],
  "contradictions": [{ "description": string, "evidenceRefs": string }],
  "financialClaims": [{ "claimType": string, "calculatedAmount": string, "legalGround": string, "basis": string }],
  "legalAssessment": { "strengths": string[], "risks": string[], "missingEvidence": string[] },
  "keyQuotes": string[]
}`;

  const result = await generateText(ai, "small_claims_draft", {
    prompt,
    json: true,
    attachments: includedFiles.map((file) => ({
      mimeType: file.mimeType,
      data: arrayBufferToBase64(file.buffer),
      filename: file.filename,
    })),
  });
  const parsed = JSON.parse(result.text) as GoReadyAnalysisResult;
  parsed.analysisSource = result.provider === "anthropic" ? "claude" : "gemini";
  return parsed;
}

/** Deterministic fallback - same shape, no file content read, honest about it. */
export function generateRuleBasedSmallClaimsDraft(
  role: SmallClaimsRole,
  files: Array<{ filename: string; mimeType: string }>,
  freeText: string,
  facts: SmallClaimsCaseFacts,
): GoReadyAnalysisResult {
  const venueNote =
    facts.opposingPartyCity
      ? `הערכת סמכות מקומית ראשונית: לפי ${SMALL_CLAIMS_LAW_BRIEF.localJurisdiction.split("(")[0].trim()} — בדרך כלל בית המשפט באזור ${facts.opposingPartyCity} (מקום הצד שכנגד).`
      : `לא סופקה עיר הצד שכנגד — אין הערכת סמכות מקומית.`;

  const deadlineNote =
    role === "defendant"
      ? facts.serviceDate
        ? `מועד המצאה שסופק: ${facts.serviceDate}. יש לוודא הגשת כתב הגנה תוך ${SMALL_CLAIMS_LAW_BRIEF.defendantDeadlineDays} יום ממועד זה.`
        : `לא סופק מועד המצאת כתב התביעה — קריטי לבירור מיידי: יש ${SMALL_CLAIMS_LAW_BRIEF.defendantDeadlineDays} יום בלבד מיום ההמצאה.`
      : SMALL_CLAIMS_LAW_BRIEF.plaintiffDisclosureNote;

  return {
    summary: [
      role === "plaintiff" ? `טיוטת כתב תביעה קטנה לפי הקלט: ${files.length} קבצים.` : `טיוטת כתב הגנה לפי הקלט: ${files.length} קבצים.`,
      freeText ? `הערות הלקוח (קיצור): ${freeText.slice(0, 280)}.` : "לא הוזן טקסט חופשי.",
      venueNote,
    ]
      .filter(Boolean)
      .join(" "),
    timeline: [{ date: "לא חולץ", event: "אין תאריכים בהערות. ציר זמן רק אם יופיע במסמכים שנקראו (Gemini)." }],
    contradictions: [],
    financialClaims: typeof facts.claimAmount === "number"
      ? [{ claimType: "סכום נטען", calculatedAmount: `${facts.claimAmount} ₪`, legalGround: "לפי הסכום שהוזן בטופס", basis: "הזנת הלקוח - לא אומת מול מסמכים" }]
      : [],
    legalAssessment: {
      strengths: ["הטיוטה נשענת על השדות והקבצים שהוגשו ועל רשימת הבדיקה של תביעות קטנות — בלי המצאת עילות."],
      risks: [deadlineNote, "בלי קריאת תוכן הקבצים (Gemini) הניתוח מוגבל לשדות הטופס."].filter(Boolean),
      missingEvidence: ["אם חסרים מסמכים תומכים (חוזה, קבלות, התכתבות) — יש להעלות."],
    },
    keyQuotes: freeText ? [freeText.slice(0, 240)] : ["אין ציטוט — לא הוזן טקסט ולא נקרא תוכן קובץ"],
    analysisSource: "rule-based",
  };
}
