// The site shows field services only (Oded, 1.1.2027). The menus hold no legal link and no world switch; the one way in
// is the small link in the footer.
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { LEGAL_HUB_LABEL, worldForHref } from "./site-areas.ts";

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
const homeHeader = read("src/components/home-v2/HomeHeader.astro");
for (const m of homeHeader.matchAll(/href: "(\/[^"]*)"/g))
  if (!m[1].startsWith("/ar/")) assert(worldForHref(m[1]) === "field", `HomeHeader.astro: ${m[1]} is a legal service, the menu is field only`);
for (const f of ["src/components/Header.astro", "src/components/MobileMenu.astro", "src/components/home-v2/HomeHeader.astro", "src/components/MobileBottomBar.astro", "src/layouts/BaseLayout.astro"])
  assert(!read(f).includes("data-world-switch") && !read(f).includes("ליגל"), `${f}: the field/legal switch is back`);
const footer = read("src/components/Footer.astro");
assert((footer.match(/href="\/legal\/"/g) ?? []).length === 1 && footer.includes("{LEGAL_HUB_LABEL}"), "Footer.astro: exactly one small link to /legal/");
assert(LEGAL_HUB_LABEL === "מסמכים ושירותים מיוחדים באמצעות AI", "the footer wording is Oded's");
console.log("menu world filter: ok");
