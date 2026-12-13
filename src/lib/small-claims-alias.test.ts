// The old small-claims alias (/services/small-claims, with or without the slash) must answer a real 301 to
// /services/small-claim-filing/ from the worker, and no internal link may still point at the alias
// (its static page is a visible meta-refresh page: the "flash" before the service opens). 21.11.2026.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";

const root = join(import.meta.dirname, "..", "..");
const read = (p: string) => readFileSync(join(root, p), "utf8");

/** The worker's PERMANENT_ROUTER_REDIRECTS literal, parsed as data (only "key": "value" pairs). */
function permanentRedirects(): Record<string, string> {
  const src = read("src/worker.ts");
  const start = src.indexOf("const PERMANENT_ROUTER_REDIRECTS");
  assert.ok(start > 0, "PERMANENT_ROUTER_REDIRECTS not found");
  const body = src.slice(src.indexOf("{", start), src.indexOf("};", start));
  return Object.fromEntries([...body.matchAll(/"([^"]+)":\s*"([^"]+)"/g)].map((m) => [m[1], m[2]]));
}

test("worker: both forms of the old alias answer 301 straight to the service page", () => {
  const map = permanentRedirects();
  assert.equal(map["/services/small-claims"], "/services/small-claim-filing/");
  assert.equal(map["/services/small-claims/"], "/services/small-claim-filing/");
});

test("worker: exact keys only; neighbouring small-claims paths are not caught, and the target never redirects again", () => {
  const map = permanentRedirects();
  for (const k of Object.keys(map)) assert.ok(!k.includes("*"), `wildcard key ${k}`);
  for (const p of ["/services/small-claims-defense", "/services/small-claims-defense/", "/services/small-claim-filing", "/services/small-claim-filing/"])
    assert.equal(map[p], undefined, `${p} must not be in the permanent map`);
  assert.equal(map["/services/small-claim-filing/"], undefined, "no redirect loop");
});

test("internal links go straight to /services/small-claim-filing/: home card, save-and-exit, smart router, how-it-works", () => {
  // 13.12.2026: the home card moved to the /legal/ page data (junction command).
  assert.ok(read("src/content/legal-page.ts").includes('href: "/services/small-claim-filing/"'));
  assert.ok(read("src/components/SmallClaimWizard.astro").includes('<a href="/services/small-claim-filing/" class='), "save-and-exit");
  assert.ok(read("src/components/SmartRouterWizard.astro").includes('href="/services/small-claim-filing/"'));
  assert.ok(read("src/pages/how-it-works.astro").includes('href="/services/small-claim-filing/"'));
});

test("no page or component links to the old alias any more (alias lists for noindex and share cards are data, not links)", () => {
  const hits: string[] = [];
  const walk = (dir: string) => {
    for (const n of readdirSync(join(root, dir))) {
      const p = `${dir}/${n}`;
      if (statSync(join(root, p)).isDirectory()) walk(p);
      else if (/\.(astro|tsx)$/.test(n) && /href=["']\/services\/small-claims\/?["'?#]/.test(read(p))) hits.push(p);
    }
  };
  walk("src/pages");
  walk("src/components");
  assert.deepEqual(hits, []);
});
