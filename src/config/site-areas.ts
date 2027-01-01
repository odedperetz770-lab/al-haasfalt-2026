/**
 * Two "sites" under one domain (13.12.2026, junction command):
 *  - "junction": the home page "/" (two big road signs, no menu)
 *  - "shetach":  אספלט שטח, /shetach/ and every page that is not legal
 *  - "legal":    documents, /legal/ and the legal service pages
 * No page address changes. Header, mobile menu, bottom bar and footer read the area from the path.
 */
export type SiteArea = "junction" | "shetach" | "legal";

/** Paths (and everything under them) that belong to the quiet documents area. */
export const LEGAL_PATH_PREFIXES = [
  "/legal",
  "/legal-ai",
  "/appeal",
  "/goready",
  "/small-claims",
  "/documents",
  "/templates",
  "/services/legal-tech",
  "/services/driver-shield",
  "/services/small-claim",
  "/services/small-claims",
  "/services/statement-of-defense",
  "/services/demand-letter",
  "/services/before-you-sign",
  "/services/contract-construction",
  "/services/contract-employee",
  "/services/contract-employer",
  "/services/worsened-terms",
  "/services/deposit-recovery",
  "/services/labor",
  "/services/flight-compensation",
  "/services/consumer",
  "/services/deal-cancellation",
  "/services/employer-claim",
  "/tools/deadlines",
  "/tools/debt-calculator",
  "/tools/evidence-index",
  "/tools/small-claims-fee",
  "/submission-guides",
  // 1.1.2027 (Oded): every page about documents, tickets and claims, also older addresses and guides.
  "/ask",
  "/how-it-works",
  "/doc-preview",
  "/guides/parking-ticket",
  "/guides/small-claim",
  "/guides/small-claims",
  "/guides/convert-traffic-ticket",
  "/guides/traffic-ticket",
  "/guides/employee-rights-claim",
  "/guides/before-signing-contract",
  "/services/contract-check",
  "/services/contract-review",
  "/services/demand-letters",
  "/services/driver-nomination",
  "/services/driver-report",
  "/services/evidence-transcript",
  "/services/fine-transfer",
  "/services/goready",
  "/services/rent",
  "/services/report-transfer",
  "/services/traffic-report-conversion",
  "/services/tviat-maavid",
] as const;

/** Two writing services and the CV templates: field pages with a documents-style address. */
const SHETACH_EXCEPTIONS = ["/documents/proofreading", "/documents/articles", "/templates/cv"] as const;

const normalize = (pathname: string) => pathname.replace(/\/+$/, "") || "/";
const under = (path: string, prefix: string) => path === prefix || path.startsWith(`${prefix}/`) || path.startsWith(`${prefix}-`) || path.startsWith(`${prefix}.`);

export function siteForPath(pathname: string): SiteArea {
  const p = normalize(pathname);
  if (p === "/") return "junction";
  if (p.startsWith("/ar")) return "shetach";
  if (SHETACH_EXCEPTIONS.some((x) => under(p, x))) return "shetach";
  if (LEGAL_PATH_PREFIXES.some((x) => under(p, x))) return "legal";
  return "shetach";
}

export const AREA_HOME: Record<Exclude<SiteArea, "junction">, string> = {
  shetach: "/shetach/",
  legal: "/legal/",
};

/** Field/legal world of a menu link (19.12.2026, Oded: the menus show only the chosen world's services). */
export type World = "field" | "legal";
export function worldForHref(href: string): World {
  const path = href.split(/[?#]/)[0] || "/";
  return siteForPath(path) === "legal" ? "legal" : "field";
}

/** The quiet wording that replaced the old wing name (Oded, 1.1.2027). Used in the footer link, on /legal/ and in breadcrumbs. */
export const QUIET_LABEL = "מסמכים ושירותים מיוחדים באמצעות AI";

/**
 * Document services that are live but not promoted (Oded, 1.1.2027): no menu, card, banner or assistant answer links to
 * them from the field pages. The only way in is the footer link to /legal/. Arabic addresses count too.
 */
export function isQuietPath(href: string): boolean {
  const path = (href.split(/[?#]/)[0] || "/").replace(/^\/ar(?=\/)/, "");
  return siteForPath(path) === "legal";
}
