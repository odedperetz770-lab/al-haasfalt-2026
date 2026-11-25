import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

function assert(cond: unknown, message: string) {
  if (!cond) throw new Error(message);
}

const root = join(dirname(fileURLToPath(import.meta.url)), "..");

const aside = readFileSync(join(root, "components/RelatedBlogAside.astro"), "utf8");
assert(aside.includes("getPostSlug"), "related teaser routes via getPostSlug");
assert(!aside.includes("data.slug"), "related teaser must not use Blogger slug");
assert(aside.includes("pickCoveredRelatedPost"), "related teaser picks a covered post");

const hero = readFileSync(join(root, "components/Hero.astro"), "utf8");
assert(hero.includes('slots.has("aside")'), "Hero can fill empty space with a related article");

const home = readFileSync(join(root, "pages/index.astro"), "utf8");
// The hidden home services block (and its promo column) was removed in stage 5, 14.11; it was never shown.
assert(!home.includes("home-section--services"), "no dead hidden services block on the homepage");

const pages = [
  ["pages/services/contract-construction.astro", "RelatedBlogHeroSplit"],
  ["pages/services/employer-claim.astro", "RelatedBlogHeroSplit"],
  ["pages/services/driver-shield.astro", "RelatedBlogHeroSplit"],
  ["pages/services/small-claim-filing.astro", "EmptyColumnPromos"],
  ["pages/services/statement-of-defense.astro", "EmptyColumnPromos"],
  ["pages/services/match.astro", "EmptyColumnPromos"],
  ["pages/services/match-employer.astro", "RelatedBlogHeroSplit"],
  ["pages/services/match-candidate.astro", "RelatedBlogHeroSplit"],
];
for (const [file, needle] of pages) {
  const src = readFileSync(join(root, file), "utf8");
  assert(src.includes(needle), `${file} fills empty space with ${needle}`);
}

const driver = readFileSync(join(root, "pages/services/driver-shield.astro"), "utf8");
assert(!driver.includes("Gemini"), "driver-shield public copy must not name a model");

console.log("related-blog-teasers tests ok");
