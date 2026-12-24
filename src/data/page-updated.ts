/**
 * Visible "who and when" for service pages: an author line and the date of the page's last real
 * content change, shown on the page and in the WebPage schema (dateModified, author).
 *
 * Why (6.11.2026 SEO/GEO research, seo-geo-optimizer playbook): a visible real author and dates that
 * match the schema are among the signals Google and AI answer engines weigh; every service page
 * lacked both.
 *
 * Rule: change a date ONLY when the page's content changes (Google treats a date bumped without a
 * content change as manipulation). The first dates come from `git log -1 --format=%cs` of each page.
 * A path that is not listed shows nothing, so adding the feature changes no other page.
 */
export const PAGE_UPDATED: Record<string, string> = {
  // Home & Lecture (updated 24.12.2026)
  "/": "2026-12-24",
  "/services/lectures": "2026-12-24",
  "/services/cv": "2026-11-06",
  "/services/cv-custom": "2026-11-06",
  "/services/executive-resume": "2026-11-06",
  "/tools/ats-check": "2026-11-06",
  "/tools/resume-builder": "2026-11-06",
  "/templates/cv": "2026-11-06",
  // Small claims
  "/services/small-claim-filing": "2026-11-06",
  "/services/statement-of-defense": "2026-11-06",
  "/services/driver-shield": "2026-11-06",
  "/goready": "2026-11-06",
  "/services/flight-compensation": "2026-11-06",
  "/services/consumer/spam": "2026-11-06",
  "/services/consumer/technician": "2026-11-06",
  "/services/labor/wage-demand": "2026-11-06",
  "/documents/letters/demand": "2026-11-06",
  "/services/deposit-recovery": "2026-11-06",
  "/services/deal-cancellation": "2026-11-07",
  "/services/demand-letter-response": "2026-11-07",
  "/services/employer-claim": "2026-11-07",
  "/services/labor/resignation-section-11a": "2026-11-07",
  "/services/labor/resignation-special": "2026-11-07",
  "/services/labor/resignation-standard": "2026-11-07",
  "/services/before-you-sign": "2026-11-07",
  "/services/contract-construction": "2026-11-07",
  "/appeal": "2026-11-07",
  "/appeal/arnona": "2026-11-07",
  "/appeal/parking": "2026-11-07",
  "/appeal/pikuah": "2026-11-07",
  "/appeal/noise": "2026-11-07",
  "/appeal/sanitation": "2026-11-07",
  "/appeal/building_violations": "2026-11-07",
  "/appeal/business_license": "2026-11-07",
  "/appeal/veterinary": "2026-11-07",
};

/** The site's author (Organization.founder in the schema). */
export const PAGE_AUTHOR = {
  name: "עודד פרץ",
  role: "מייסד על האספלט",
  url: "/about/",
} as const;

export function pageUpdatedFor(pathname: string): string | undefined {
  const p = pathname.replace(/\/+$/, "") || "/";
  const d = PAGE_UPDATED[p];
  return d && /^\d{4}-\d{2}-\d{2}$/.test(d) ? d : undefined;
}

/** 2026-11-05 -> "5 בנובמבר 2026". */
export function hebrewDate(iso: string): string {
  const [y, m, d] = iso.split("-").map(Number);
  const months = ["ינואר", "פברואר", "מרץ", "אפריל", "מאי", "יוני", "יולי", "אוגוסט", "ספטמבר", "אוקטובר", "נובמבר", "דצמבר"];
  return `${d} ב${months[m - 1]} ${y}`;
}
