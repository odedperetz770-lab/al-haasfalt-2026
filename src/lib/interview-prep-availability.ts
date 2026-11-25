/**
 * "הכנה לראיון שטח" (/services/interview-prep/): a Zoom meeting and an hour-long
 * simulation. Oded, 19.11.2026: not offered on the site for now.
 *
 * While INTERVIEW_PREP_LIVE is false:
 * - no card, link, next step, cross-sell or contact-form option points to it;
 * - the page shows a neutral "not available" notice (noindex, out of the sitemap);
 * - /api/submit-interview-prep refuses new requests.
 * The page code, its content and existing records are kept as they are.
 * The free guide /tools/interview-questions/ is a different page and stays.
 */
export const INTERVIEW_PREP_LIVE = false;

export const INTERVIEW_PREP_PATH = "/services/interview-prep/";

/** Neutral wording for the page and the API. No return date is promised. */
export const INTERVIEW_PREP_UNAVAILABLE_TEXT = "השירות אינו זמין כרגע.";

/** True when the link points at the interview-prep service page (any form of the path). */
export function isInterviewPrepHref(href?: string | null): boolean {
  if (!href) return false;
  const path = String(href).replace(/^https?:\/\/[^/]+/i, "").split(/[?#]/)[0];
  return /^\/services\/interview-prep\/?$/i.test(path);
}

/** False for an interview-prep link while the service is off; true for everything else. */
export function interviewPrepOfferAllowed(href?: string | null): boolean {
  return INTERVIEW_PREP_LIVE || !isInterviewPrepHref(href);
}
