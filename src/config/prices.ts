/**
 * Prices (ILS, final price to the customer, VAT included) of every catalog service.
 * Oded sets final prices only in this file; service-prices.ts, the worker and the pages read from here.
 *
 * Price list of 19.11.2026 (Oded, session 2). The 5 ₪ trial flat price is retired
 * (FLAT_PRICE_RETIRED in service-prices.ts). Services not in that list keep their
 * earlier price and are not live (interview prep, MATCH, screening, transcript,
 * the two labour letters that moved to the documents hub, WhatsApp assistant).
 */

/** Date the price list below took effect. Admin overrides stored before it are ignored (service-prices.ts). */
export const PRICE_LIST_EFFECTIVE = "2026-12-03";

export const PRICES = {
  cv_polish: 49,
  cv_executive: 54,
  cv_custom: 49,
  cv_custom_bilingual: 49,
  cv_interview_pack: 29,
  interview_prep: 250, // not live (INTERVIEW_PREP_LIVE=false); not in the 19.11 list
  right_timing: 29,
  before_you_sign: 37,
  candidate_screening: 199, // not live; not in the 19.11 list
  /** Per category, in one territory, for the access period (DATABASE_ACCESS_DAYS). */
  database_access: 35,
  match_candidate: 35, // not live (MATCH_ENABLED=false); not in the 19.11 list
  match_employer: 50, // not live; not in the 19.11 list
  driver_shield: 37,
  goready: 78,
  small_claim_filing: 49,
  statement_of_defense: 49,
  demand_letter_response: 29,
  employer_claim: 49,
  worsened_terms: 35,
  deposit_recovery: 35,
  deal_cancellation: 32,
  legal_tech_case: 28,
  /** "כל מכתב ומכתב": letters (25 ₪). */
  doc_document: 25,
  /** "כל הסכם והסכם": agreements — lease, MOU, NDA (35 ₪). */
  doc_agreement: 35,
  /** Blog article aliases (short / short + image). */
  doc_article: 35,
  doc_article_image: 40,
  /** Blog article by length and optional AI image (+5 ₪ for any length). */
  doc_article_short: 35,
  doc_article_short_image: 40,
  doc_article_medium: 40,
  doc_article_medium_image: 45,
  doc_article_long: 45,
  doc_article_long_image: 50,
  /** Proofreading (doc kind "proofread"). */
  doc_proofread: 25,
  evidence_transcript: 25, // not live (EVIDENCE_TRANSCRIPT_LIVE=false)
  flight_compensation: 28,
  labor_wage_demand: 35,
  labor_hearing_notice: 25, // page redirects to the documents hub (doc_document)
  labor_resignation_standard: 35,
  labor_resignation_special: 35,
  labor_resignation_section_11a: 35,
  labor_terms_of_employment: 25, // page redirects to the documents hub (doc_document)
  contract_check: 37,
  whatsapp_assistant: 25, // no live page; not in the 19.11 list
} as const;

export type PriceId = keyof typeof PRICES;

/** "49 ₪ מחיר סופי" for a catalog id, for static page text (the live amount may differ only by a newer admin override). */
export function priceLabel(id: PriceId): string {
  return `${PRICES[id]} ₪ מחיר סופי`;
}

/** Catalog ids that are not sold on the site (see the comments above): left out of the schema price range. */
const NOT_LIVE_PRICE_IDS: readonly PriceId[] = ["interview_prep", "candidate_screening", "match_candidate", "match_employer", "evidence_transcript", "whatsapp_assistant"];
const LIVE_PRICES = (Object.keys(PRICES) as PriceId[]).filter((id) => !NOT_LIVE_PRICE_IDS.includes(id)).map((id) => PRICES[id]);
/** schema.org priceRange for the business, from the live catalog: "₪25–₪78" (SEO, 18.12.2026). */
export const PRICE_RANGE = `₪${Math.min(...LIVE_PRICES)}–₪${Math.max(...LIVE_PRICES)}`;
