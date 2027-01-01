// Home page data (Oded, 1.1.2027): field services only; the legal entries of ALL_SERVICES serve /legal/ pages.
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { ALL_SERVICES, SLIDES, TOP_SERVICE_HREFS, type World } from "./home-v2.ts";

function assert(cond: unknown, message: string) {
  if (!cond) throw new Error(message);
}

const root = join(dirname(fileURLToPath(import.meta.url)), "..", "..");
const page = readFileSync(join(root, "src/pages/index.astro"), "utf8");
const worlds: World[] = ["field", "legal"];

// 1. Every service belongs to exactly one world, and no href is listed under both.
const worldOf = new Map<string, World>();
for (const s of ALL_SERVICES) {
  assert(s.world === "field" || s.world === "legal", `home-v2: ${s.href} has no world`);
  const prev = worldOf.get(s.href);
  assert(!prev || prev === s.world, `home-v2: ${s.href} is listed under both worlds`);
  worldOf.set(s.href, s.world);
}

// 2. Slides and top services of a world never point at the other world's service.
for (const w of worlds) {
  for (const sl of SLIDES[w]) {
    const sw = worldOf.get(sl.href);
    assert(!sw || sw === w, `home-v2: ${w} slide ${sl.href} belongs to ${sw}`);
  }
  for (const href of TOP_SERVICE_HREFS[w]) {
    assert(worldOf.get(href) === w, `home-v2: ${w} top service ${href} belongs to ${worldOf.get(href)}`);
  }
}

// 3. The flagship field services are on the home page, and no legal service is (Oded, 1.1.2027).
for (const flagshipHref of ["/services/lectures/", "/services/cv/", "/database/", "/tools/interview-questions/", "/shetach/jobs/"]) {
  assert(page.includes(`"${flagshipHref}"`), `home-v2: flagship pillar ${flagshipHref} missing from index.astro`);
}
assert(page.includes("<CrossroadsBanner />"), "home-v2: crossroads banner missing from index.astro");
for (const s of ALL_SERVICES.filter((x) => x.world === "legal")) assert(!page.includes(`"${s.href}"`), `home-v2: legal service ${s.href} is on the home page`);
assert(!/data-world-only|data-world-btn|ליגל/.test(page), "home-v2: the field/legal switch is back on the home page");

console.log("home-v2 field only: ok");
