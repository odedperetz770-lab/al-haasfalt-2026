import { SMALL_CLAIMS_CEILING_ILS } from "./small-claims-ceiling";

export interface LegalDraftVerifyInput {
  draftText: string;
  userInputText?: string;
  claimedAmountIls?: number;
  expectedExhibitsCount?: number;
}

export interface LegalDraftVerifyResult {
  ok: boolean;
  warnings: string[];
  ceilingExceeded: boolean;
  fabricatedCaseRefs: string[];
  amountMatched: boolean;
  exhibitsMentioned: boolean;
}

const CASE_NUMBER_RE = /(?:ת["״']?[קת]|ע["״']?א|רע["״']?א|תא["״']?מ|סע["״']?ש|בש["״']?א)\s*\d{3,6}[-/]\d{2}(?:[-/]\d{2,4})?/g;

function normalizeDigits(s: string): string {
  return String(s || "").replace(/(\d),(?=\d{3}(?!\d))/g, "$1");
}

/**
 * Fast, deterministic Verifier Pass for legal self-help drafts (zero extra AI cost):
 * 1. Flags claims exceeding the current statutory small-claims ceiling (39,900 ILS).
 * 2. Detects fabricated Israeli court case citations that were NOT present in the user's own input.
 * 3. Checks that the claimed sum appears in the generated draft.
 * 4. Checks exhibit numbering when attachments were supplied.
 */
export function verifyLegalDraft(input: LegalDraftVerifyInput): LegalDraftVerifyResult {
  const warnings: string[] = [];
  const draftNorm = normalizeDigits(input.draftText);
  const userNorm = normalizeDigits(input.userInputText || "");

  const claimed = Number(input.claimedAmountIls ?? 0);
  const ceilingExceeded = Number.isFinite(claimed) && claimed > SMALL_CLAIMS_CEILING_ILS;
  if (ceilingExceeded) {
    warnings.push(
      `סכום התביעה (${claimed.toLocaleString("he-IL")} ₪) חורג מתקרת תביעות קטנות (${SMALL_CLAIMS_CEILING_ILS.toLocaleString("he-IL")} ₪) — נדרש להפחית את הסכום או לשקול הגשה לבית משפט שלום / פנייה לעו״ד.`,
    );
  }

  const draftRefs = [...new Set(draftNorm.match(CASE_NUMBER_RE) ?? [])];
  const fabricatedCaseRefs = draftRefs.filter((ref) => !userNorm.includes(ref));
  if (fabricatedCaseRefs.length > 0) {
    warnings.push(
      `אותרו מספרי תיקים/פסיקה שלא הופיעו בקלט המשתמש (${fabricatedCaseRefs.join(", ")}) — יש להסירם או לאמתם ידנית.`,
    );
  }

  const amountMatched =
    !Number.isFinite(claimed) || claimed <= 0
      ? true
      : new RegExp(`(?<!\\d)${Math.round(claimed)}(?!\\d)`).test(draftNorm);
  if (!amountMatched) {
    warnings.push(`סכום הדרישה (${claimed.toLocaleString("he-IL")} ₪) לא נמצא בגוף הטיוטה — מומלץ לוודא התאמה.`);
  }

  const expectedExhibits = Number(input.expectedExhibitsCount ?? 0);
  const exhibitsMentioned =
    expectedExhibits <= 0 ? true : /נספח\s*(?:[א-ת]["״']?|\d+)/.test(draftNorm);
  if (!exhibitsMentioned) {
    warnings.push("צורפו מסמכים אך לא נמצאה הפניה ממוספרת לנספחים (למשל נספח 1 / נספח א׳) בטיוטה.");
  }

  return {
    ok: warnings.length === 0,
    warnings,
    ceilingExceeded,
    fabricatedCaseRefs,
    amountMatched,
    exhibitsMentioned,
  };
}
