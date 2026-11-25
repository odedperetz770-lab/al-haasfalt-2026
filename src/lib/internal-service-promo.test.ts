import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { allServices } from "../data/services.ts";
import { promoServicesFor, uniqueCatalogServices, PROMO_HREFS_BY_PAGE } from "./internal-service-promo.ts";
import { MATCH_ENABLED, isMatchHref } from "./match-visibility.ts";

function assert(cond: unknown, message: string) {
  if (!cond) throw new Error(message);
}

const catalogTitles = new Set(uniqueCatalogServices().map((s) => s.title));
const samePage = (h: string) => h.replace(/\/+$/, "") || "/";
const catalogHrefs = new Set(uniqueCatalogServices().map((s) => samePage(s.href)));

for (const [page, hrefs] of Object.entries(PROMO_HREFS_BY_PAGE)) {
  for (const href of hrefs) {
    if (!MATCH_ENABLED && isMatchHref(href)) continue;
    assert(catalogHrefs.has(samePage(href)), `promo href ${href} for ${page} must exist in services.ts`);
  }
}

for (const page of [
  "/",
  "/goready",
  "/services/small-claim-filing",
  "/services/statement-of-defense",
  "/services/before-you-sign",
  "/services/contract-construction",
  "/services/driver-shield",
  "/services/match",
  "/services/match-employer",
  "/services/match-candidate",
].filter((p) => MATCH_ENABLED || !isMatchHref(p))) {
  const picks = promoServicesFor(page, 2);
  assert(picks.length === 2, `${page} should show two internal services`);
  assert(!picks.some((s) => samePage(s.href) === samePage(page)), `${page} must not promo itself`);
  for (const s of picks) {
    assert(catalogTitles.has(s.title), `promo title must come from services.ts: ${s.title}`);
    assert(catalogHrefs.has(samePage(s.href)), `promo href must come from services.ts: ${s.href}`);
    assert(
      allServices.some((row) => row.href === s.href && row.title === s.title),
      `title/href pair must exist in allServices: ${s.title}`,
    );
  }
}

for (const page of ["/services/match", "/services/match-employer", "/services/match-candidate"]) {
  assert(
    !promoServicesFor(page).some((s) => s.href === "/goready"),
    `${page} must stay isolated from GoReady`,
  );
}

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const promo = readFileSync(join(root, "components/InternalServicePromo.astro"), "utf8");
assert(promo.includes("service.title"), "promo renders catalog titles");
assert(!promo.includes("service.description"), "promo must not invent slogans from descriptions");
assert(!promo.includes("service.purpose"), "promo must not paste purpose copy");
assert(!/adsense|googlesyndication|pagead/i.test(promo), "no AdSense scripts");
assert(promo.includes("p-3"), "promo stays compact");

const empty = readFileSync(join(root, "components/EmptyColumnPromos.astro"), "utf8");
assert(empty.includes("RelatedBlogAside"), "empty column reuses RelatedBlogAside");
assert(empty.includes("InternalServicePromo"), "empty column includes internal promo");

const aside = readFileSync(join(root, "components/RelatedBlogAside.astro"), "utf8");
assert(aside.includes("getPostSlug"), "related teaser still routes via getPostSlug");

const pages = [
  ["pages/services/small-claim-filing.astro", "EmptyColumnPromos"],
  ["pages/services/statement-of-defense.astro", "EmptyColumnPromos"],
  ["pages/services/contract-construction.astro", "RelatedBlogHeroSplit"],
  ["pages/services/employer-claim.astro", "RelatedBlogHeroSplit"],
  ["pages/services/driver-shield.astro", "RelatedBlogHeroSplit"],
  ["pages/services/match.astro", "EmptyColumnPromos"],
  ["pages/services/match-employer.astro", "RelatedBlogHeroSplit"],
  ["pages/services/match-candidate.astro", "RelatedBlogHeroSplit"],
];
for (const [file, needle] of pages) {
  const src = readFileSync(join(root, file), "utf8");
  assert(src.includes(needle), `${file} fills empty space with ${needle}`);
  assert(!/adsense|googlesyndication|pagead/i.test(src), `${file} must not load AdSense`);
}

console.log("internal-service-promo tests ok");
