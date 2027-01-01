// Header menus: field services only (Oded, 1.1.2027). Replaces the two-world switch of 19.12.2026.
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
// Oded, 1.1.2027: the site is field only. The header, menus and bottom bar never point at a document service;
// the only way in is the quiet footer link.
for (const f of ["src/components/home-v2/HomeHeader.astro", "src/components/MobileBottomBar.astro"]) {
  const s = read(f);
  assert(!s.includes("ליגל"), `${f}: the word is back`);
  const links = [...s.matchAll(/href[:=]\s*\{?"(\/[^"]*)"/g)].map((m) => m[1]);
  const quiet = links.filter((h) => worldForHref(h) === "legal");
  assert(quiet.length === 0, `${f}: links to a document service: ${quiet.join(", ")}`);
}
assert(!read("src/components/Footer.astro").includes("data-world-only"), "Footer.astro must stay unfiltered");
assert(/data-quiet-documents-link/.test(read("src/components/Footer.astro")), "Footer.astro: the quiet documents link is missing");
console.log("menu world filter: ok");
