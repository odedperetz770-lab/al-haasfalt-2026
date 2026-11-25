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
export const SMALL_CLAIMS_CEILING_SOURCE_URL =
  "https://www.gov.il/he/service/filing_a_small_claim";

export function formatSmallClaimsCeilingIls(): string {
  return `₪${SMALL_CLAIMS_CEILING_ILS.toLocaleString("he-IL")}`;
}
