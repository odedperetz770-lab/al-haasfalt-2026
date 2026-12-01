import { SMALL_CLAIM_RULES } from "./small-claim-rules.ts";

/**
 * Monetary cap for Israeli small-claims court (בית משפט לתביעות קטנות).
 *
 * Official source (Judicial Authority / gov.il), in force from 1 Jan 2026:
 * https://www.gov.il/he/service/filing_a_small_claim
 * (“סכום תביעה קטנה יכול להיות עד 39,900 ₪ (נכון ל-1.1.2026)”).
 *
 * The amount is updated annually under צו בתי המשפט (שינוי סכום התביעה
 * בתביעות קטנות), התשס״ח-2008. Display only — not legal advice.
 */
export const SMALL_CLAIMS_CEILING_ILS: number = SMALL_CLAIM_RULES.ceilingIls;
export const SMALL_CLAIMS_CEILING_AS_OF_YEAR = 2026;
export const SMALL_CLAIMS_LAST_CHECKED = SMALL_CLAIM_RULES.lastChecked;
export const SMALL_CLAIMS_CEILING_SOURCE_URL = SMALL_CLAIM_RULES.officialUrl;

export function formatSmallClaimsCeilingIls(): string {
  return SMALL_CLAIM_RULES.ceilingVerified ? `₪${SMALL_CLAIMS_CEILING_ILS.toLocaleString("he-IL")}` : "בבדיקה";
}

/** The ceiling as plain text for pages ("39,900"), or "בבדיקה" when the legal fact is not verified. */
export function smallClaimsCeilingText(): string {
  return SMALL_CLAIM_RULES.ceilingVerified ? SMALL_CLAIMS_CEILING_ILS.toLocaleString("he-IL") : "בבדיקה";
}

/** "39,900 ₪" for running text, or "בבדיקה" when the legal fact is not verified. */
export function smallClaimsCeilingShekels(): string {
  return SMALL_CLAIM_RULES.ceilingVerified ? `${SMALL_CLAIMS_CEILING_ILS.toLocaleString("he-IL")} ₪` : "בבדיקה";
}

/** Court fee phrase from the verified fee fact: "1% מסכום התביעה (מינימום 50 ₪)", or "בבדיקה". */
export function smallClaimsFeePhrase(): string {
  return SMALL_CLAIM_RULES.feeVerified
    ? `${SMALL_CLAIM_RULES.feePercent}% מסכום התביעה (מינימום ${SMALL_CLAIM_RULES.feeMinIls} ₪)`
    : "בבדיקה";
}

/** Defense deadline in days from the verified fact: "30 יום", or "בבדיקה". */
export function smallClaimsDefenseDaysText(): string {
  return SMALL_CLAIM_RULES.defenseDaysVerified ? `${SMALL_CLAIM_RULES.defenseDays} יום` : "בבדיקה";
}
