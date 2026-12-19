// Header menus by world (Oded, 19.12.2026): in "שטח" the services menu (desktop dropdown, mobile menu, home menu)
// lists only field services, in "ליגל" only legal ones, plus one small link to the other world. The footer is not filtered.
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { worldForHref } from "./site-areas.ts";

function assert(cond: unknown, message: string) {
  if (!cond) throw new Error(message);
}
const root = join(dirname(fileURLToPath(import.meta.url)), "../..");
const read = (p: string) => readFileSync(join(root, p), "utf8");

for (const h of ["/services/driver-shield/", "/services/small-claim-filing/", "/goready/", "/documents/#letters", "/legal/", "/tools/deadlines/"])
  assert(worldForHref(h) === "legal", `worldForHref: ${h} should be legal`);
for (const h of ["/services/cv/", "/database/", "/shetach/jobs/", "/documents/proofreading/", "/services/lectures/", "/tools/ats-check/"])
  assert(worldForHref(h) === "field", `worldForHref: ${h} should be field`);

const css = read("src/styles/global.css");
assert(
  /html:not\(\[data-world="legal"\]\) \[data-world-only="legal"\],\s*html\[data-world="legal"\] \[data-world-only="field"\]\s*\{\s*display:\s*none !important/.test(css),
  "global.css: the site-wide data-world-only rule is missing",
);
for (const f of ["src/components/Header.astro", "src/components/MobileMenu.astro", "src/components/home-v2/HomeHeader.astro"]) {
  const s = read(f);
  assert(s.includes("data-world-only"), `${f}: not filtered by world`);
  assert(s.includes("לשירותי ליגל") && s.includes("לשירותי שטח"), `${f}: the switch link labels are missing`);
  assert(/data-world-switch/.test(s), `${f}: the switch link is not wired`);
}
assert(!read("src/components/Footer.astro").includes("data-world-only"), "Footer.astro must stay unfiltered");
assert(read("src/layouts/BaseLayout.astro").includes('a[data-world-switch]'), "BaseLayout: switch link handler missing");
console.log("menu world filter: ok");
