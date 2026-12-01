import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { fetchPageBuild, fetchServerBuild, isBehind } from "./pwa-update.ts";

test("isBehind: only a newer 14-digit server build counts", () => {
  assert.equal(isBehind("20261120090000", "20261120100000"), true);
  assert.equal(isBehind("20261120100000", "20261120100000"), false);
  assert.equal(isBehind("20261120100000", "20261120090000"), false); // server older (edge lag): never "update"
  assert.equal(isBehind("dev", "20261120100000"), false);
  assert.equal(isBehind(null, "20261120100000"), false);
  assert.equal(isBehind("20261120090000", null), false);
});

const res = (body: string, status = 200) => new Response(body, { status });

test("fetchServerBuild: reads /version.json without cache; any failure is null (nothing concluded)", async () => {
  let seen: { url: string; init?: RequestInit } | null = null;
  const ok = (async (url: string, init?: RequestInit) => { seen = { url, init }; return res('{"build":"20261120100000"}'); }) as unknown as typeof fetch;
  assert.equal(await fetchServerBuild(ok), "20261120100000");
  assert.match(seen!.url, /^\/version\.json\?t=\d+$/);
  assert.equal(seen!.init?.cache, "no-store");
  assert.equal(await fetchServerBuild((async () => { throw new TypeError("offline"); }) as unknown as typeof fetch), null);
  assert.equal(await fetchServerBuild((async () => res("x", 404)) as unknown as typeof fetch), null);
  assert.equal(await fetchServerBuild((async () => res("not json")) as unknown as typeof fetch), null);
  assert.equal(await fetchServerBuild((async () => res('{"build":"dev"}')) as unknown as typeof fetch), null);
});

test("fetchPageBuild: fresh page build; offline is null, a page without a mark is empty", async () => {
  const page = `<html><head><meta name="ah-build" content="20261120100000"></head></html>`;
  let init: RequestInit | undefined;
  assert.equal(await fetchPageBuild((async (_u: string, i?: RequestInit) => { init = i; return res(page); }) as unknown as typeof fetch, "/x/"), "20261120100000");
  assert.equal(init?.cache, "reload");
  assert.equal(await fetchPageBuild((async () => { throw new TypeError("offline"); }) as unknown as typeof fetch, "/x/"), null);
  assert.equal(await fetchPageBuild((async () => res("<html></html>")) as unknown as typeof fetch, "/x/"), "");
});

const sw = readFileSync("public/sw.js", "utf8");

test("service worker: cache name carries the build; the previous build's cache is kept", () => {
  assert.match(sw, /const BUILD = "__AH_BUILD__"/);
  assert.match(sw, /const CACHE = PREFIX \+ BUILD/);
  assert.match(sw, /keepPrevious = ours\.slice\(-1\)/);
});

test("service worker: navigations are network-only with the offline page on failure, on every path", () => {
  const nav = sw.indexOf('req.mode === "navigate"');
  const never = sw.indexOf("NEVER.some(");
  assert.ok(nav > 0 && never > nav, "navigation branch runs before the never-cache list");
  assert.match(sw, /fetch\(req\)\.catch\(\(\) => caches\.match\(OFFLINE_URL\)\)/);
});

test("service worker: no page, API or personal response is ever put in the cache", () => {
  // The only cache writes are in the IMMUTABLE (_astro, fonts) and REVALIDATE (icons, favicon) branches.
  assert.equal((sw.match(/c\.put\(req, copy\)/g) || []).length, 2);
  assert.match(sw, /const IMMUTABLE = \[\/\^\\\/_astro\\\/\.\+\\\.\(css\|js\)\$\/, \/\^\\\/fonts\\\/\/\]/);
  assert.match(sw, /const REVALIDATE = \[\/\^\\\/icons\\\/\/, \/\^\\\/favicon\\\.svg\$\/\]/);
});

test("headers: sw.js and version.json drop cache and HTML revalidates immediately", () => {
  const h = readFileSync("public/_headers", "utf8");
  // 22.11.2026: no-store (was no-cache), so no browser or intermediate cache keeps the worker script.
  assert.match(h, /\/sw\.js\n {2}! Cache-Control\n {2}Cache-Control: no-store\n/);
  // exactly one rule for /sw.js, and no-store stays limited to /api/*, /sw.js and /version.json (assets keep their caching)
  assert.equal((h.match(/^\/sw\.js$/gm) || []).length, 1);
  assert.equal((h.match(/no-store/g) || []).length, 3);
  assert.match(h, /^\/\*\n {2}Cache-Control: public, max-age=0, must-revalidate/m);
  assert.match(h, /^\/_astro\/\*\n {2}! Cache-Control\n {2}Cache-Control: public, max-age=31536000, immutable/m);
  assert.match(h, /^\/fonts\/\*\n {2}Cache-Control: public, max-age=31536000, immutable/m);
  assert.match(h, /\/version\.json\n {2}! Cache-Control\n[^\n]*\n {2}Cache-Control: no-store/);
});
