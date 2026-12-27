// Home v2 field/legal switch (Oded, 19.12.2026): the switch must really filter. With "שטח" chosen no legal
// card or legal group heading may show, and the other way round. Hiding is CSS on html[data-world]
// (set before paint), so every per-world block in index.astro must carry data-world-only.
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { ALL_SERVICES, SLIDES, TOP_SERVICE_HREFS, type World } from "./home-v2.ts";

function assert(cond: unknown, message: string) {
  if (!cond) throw new Error(message);
}

const root = join(dirname(fileURLToPath(import.meta.url)), "..", "..");
const page = readFileSync(join(root, "src/pages/index.astro"), "utf8");
const css = readFileSync(join(root, "src/styles/home-v2.css"), "utf8");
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

// 3. The flagship services of both wings are on the home page (order by Oded, 27.12.2026),
//    and every per-world block below them is keyed for the CSS filter.
for (const flagshipHref of ["/services/lectures/", "/services/cv/", "/database/", "/tools/interview-questions/", "/shetach/jobs/", "/services/small-claim-filing/", "/services/driver-shield/"]) {
  assert(page.includes(`"${flagshipHref}"`), `home-v2: flagship pillar ${flagshipHref} missing from index.astro`);
}
assert(page.includes("<CrossroadsBanner />"), "home-v2: crossroads banner missing from index.astro");
const mustBeKeyed: [string, RegExp][] = [
  ["all-services group", /<div class="hv-all__group"[^>]*>/g],
  ["stories section", /<section\s+class="compact-block hv-section hv-wrap"\s+data-world-only=\{w\}[^>]*>/g],
];
for (const [name, re] of mustBeKeyed) {
  const hits = page.match(re) ?? [];
  assert(hits.length > 0, `home-v2: no ${name} found in index.astro`);
  for (const h of hits) assert(/data-world-only=\{w\}/.test(h), `home-v2: ${name} is not filtered by world: ${h}`);
}

// 4. The filter hides (display:none), not reorders.
assert(
  /html:not\(\[data-world="legal"\]\) \[data-world-only="legal"\],\s*html\[data-world="legal"\] \[data-world-only="field"\]\s*\{\s*display:\s*none/.test(css),
  "home-v2: the data-world-only display:none rule is missing",
);
assert(!/hv-all__group\[data-group="(field|legal)"\]\s*\{\s*order/.test(css), "home-v2: groups are reordered instead of filtered");

console.log("home-v2 world filter: ok");
