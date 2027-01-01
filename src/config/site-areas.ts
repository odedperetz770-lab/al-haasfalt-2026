/**
 * The site is field services only (Oded, 1.1.2027). "/" is the home of the field agents.
 *  - "junction": the home page "/"
 *  - "shetach":  every page that is not legal
 *  - "legal":    /legal/ and the services under it. They keep their address and their payment, but the only link to
 *                them from the rest of the site is one quiet link in the footer (LEGAL_HUB_LABEL).
 */
/** The one wording for the legal services anywhere on the site (Oded, 1.1.2027). */
export const LEGAL_HUB_LABEL = "מסמכים ושירותים מיוחדים באמצעות AI";

/** The same link on the Arabic pages, to /ar/documents/. */
export const LEGAL_HUB_LABEL_AR = "مستندات وخدمات خاصة بالذكاء الاصطناعي";

export type SiteArea = "junction" | "shetach" | "legal";

/** Paths (and everything under them) that belong to the legal services. */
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
  "/services/evidence-transcript",
  "/services/goready",
  "/submission-guides",
  "/how-it-works",
  "/ask",
] as const;

/** Writing services inside /documents/, and the CV designs inside /templates/, are field services. */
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
