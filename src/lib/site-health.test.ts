import assert from "node:assert/strict";
import { HEALTH_PAGES, healthAlertHtml, runHealthChecks } from "./site-health.ts";

const results = await runHealthChecks([
  { name: "ok", run: async () => true },
  { name: "down", run: async () => false },
  { name: "throws", run: async () => { throw new Error("boom <x>"); } },
]);
assert.deepEqual(results.map((r) => r.ok), [true, false, false]);
assert.equal(results[2].detail, "boom <x>");

const html = healthAlertHtml(results.filter((r) => !r.ok));
assert.ok(html.includes("2 בעיות"));
assert.ok(html.includes("boom &lt;x&gt;"), "details are escaped");

assert.ok(HEALTH_PAGES.every((p) => p.startsWith("/")));
assert.ok(!HEALTH_PAGES.some((p) => /match|b2b/.test(p)), "no hidden MATCH pages in the health list");
console.log("site-health ok");
