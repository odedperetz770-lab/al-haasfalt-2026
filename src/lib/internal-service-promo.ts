import { allServices, type Service } from "../data/services.ts";
import { matchAllowed } from "./match-visibility.ts";

function normalizeHref(href: string): string {
  const trimmed = href.split("?")[0]?.replace(/\/+$/, "") ?? href;
  return trimmed || "/";
}

/** First occurrence of each href keeps the catalog title from `services.ts`. */
export function uniqueCatalogServices(): Service[] {
  const seen = new Set<string>();
  const out: Service[] = [];
  for (const service of allServices) {
    const href = normalizeHref(service.href);
    if (seen.has(href)) continue;
    seen.add(href);
    out.push(service);
  }
  return out;
}

/**
 * Related catalog hrefs only — no slogans. MATCH stays isolated from GoReady.
 * Cap is applied in `promoServicesFor`.
 */
export const PROMO_HREFS_BY_PAGE: Record<string, readonly string[]> = {
  "/": ["/services/match-candidate", "/goready", "/database/"],
  "/goready": ["/services/small-claim-filing", "/services/before-you-sign"],
  "/services/small-claim-filing": ["/services/statement-of-defense", "/goready"],
  "/services/statement-of-defense": ["/services/small-claim-filing", "/goready"],
  "/services/before-you-sign": ["/services/contract-construction", "/goready"],
  "/services/contract-construction": ["/services/before-you-sign", "/services/match-employer", "/services/small-claim-filing"],
  "/services/driver-shield": ["/services/before-you-sign", "/services/small-claim-filing"],
  "/services/match": ["/services/cv", "/services/before-you-sign"],
  "/services/match-employer": ["/services/contract-construction", "/database/"],
  "/services/match-candidate": ["/services/cv", "/services/before-you-sign"],
  "/services/right-timing": ["/services/cv", "/database/", "/services/before-you-sign"],
};

export function promoServicesFor(pageHref: string, limit = 2): Service[] {
  const page = normalizeHref(pageHref);
  const catalog = uniqueCatalogServices();
  const byHref = new Map(catalog.map((s) => [normalizeHref(s.href), s]));
  const preferred = PROMO_HREFS_BY_PAGE[page] ?? [];
  const out: Service[] = [];
  for (const raw of preferred) {
    const href = normalizeHref(raw);
    if (href === page) continue;
    if (page.startsWith("/services/match") && href === "/goready") continue;
    const service = byHref.get(href);
    if (!service || !matchAllowed(service.href, service.title)) continue;
    out.push(service);
    if (out.length >= limit) break;
  }
  return out;
}
