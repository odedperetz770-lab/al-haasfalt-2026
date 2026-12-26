/**
 * Two "sites" under one domain (13.12.2026, junction command):
 *  - "junction": the home page "/" (two big road signs, no menu)
 *  - "shetach":  אספלט שטח, /shetach/ and every page that is not legal
 *  - "legal":    אספלט ליגל, /legal/ and the legal service pages
 * No page address changes. Header, mobile menu, bottom bar and footer read the area from the path.
 */
export type SiteArea = "junction" | "shetach" | "legal";

/** Paths (and everything under them) that belong to אספלט ליגל. */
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
] as const;

/** Inside /documents/ these two are writing services, they belong to אספלט שטח. */
const SHETACH_EXCEPTIONS = ["/documents/proofreading", "/documents/articles"] as const;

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
