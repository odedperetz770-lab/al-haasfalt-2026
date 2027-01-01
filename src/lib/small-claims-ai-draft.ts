// Real Gemini-powered draft generator for the two small-claims services
// (filing a claim / statement of defense). Deliberately reuses GoReady's
// file-upload plumbing and output shape (GoReadyAnalysisFile /
// GoReadyAnalysisResult / renderGoReadyReportPage) instead of inventing a
// parallel format - same "AI-assisted, human-reviewed, never auto-sent"
// rule as every other service on the site.

import { SMALL_CLAIMS_LAW_BRIEF } from "./knowledge-packs/small-claims-law";
import { smallClaimsDefenseDaysText } from "./small-claims-ceiling";
import type { GoReadyAnalysisResult } from "./goready-ai-analysis";

export type SmallClaimsRole = "plaintiff" | "defendant";

export interface SmallClaimsCaseFacts {
  myCity?: string;
  opposingPartyName?: string;
  opposingPartyCity?: string;
  claimAmount?: number;
  serviceDate?: string; // when the statement of claim was served on the defendant, if role === "defendant"
  fileCategories?: Array<{ name: string; category: string; label: string }>;
  eventDate?: string;
  /** The customer typed IDs and addresses on the form. Only the fact is passed on, never the values. */
  partyDetailsGiven?: boolean;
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

  const defenseDays = smallClaimsDefenseDaysText();
  const defenseKnown = defenseDays !== "בבדיקה";
  const deadlineNote =
    role === "defendant"
      ? facts.serviceDate
        ? `מועד המצאה שסופק: ${facts.serviceDate}. ${defenseKnown ? `יש לוודא הגשת כתב הגנה תוך ${defenseDays} ממועד זה.` : "מועד הגשת כתב ההגנה בבדיקה: יש לאמת אותו מול בית המשפט."}`
        : `לא סופק מועד המצאת כתב התביעה — קריטי לבירור מיידי: ${defenseKnown ? `יש ${defenseDays} בלבד מיום ההמצאה.` : "מועד הגשת כתב ההגנה בבדיקה."}`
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
