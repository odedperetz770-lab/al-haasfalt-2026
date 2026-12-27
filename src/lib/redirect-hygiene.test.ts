// Redirect hygiene (Search Console "Redirect error", 3.12.2026): simulates the worker's redirect order
// (PERMANENT_ROUTER_REDIRECTS, then hidden MATCH, then public/_redirects, then the trailing-slash 307
// of static assets) and fails on loops, long chains, or a redirect that lands on a slash-less URL.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { MATCH_ENABLED, MATCH_FALLBACK_PATH, isMatchHref } from "./match-visibility";
import { checkDatabaseAntiScrapingWaf } from "./database-waf.ts";

const read = (p: string) => readFileSync(new URL(`../../${p}`, import.meta.url), "utf8");

const worker = read("src/worker.ts");
const start = worker.indexOf("const PERMANENT_ROUTER_REDIRECTS");
const permanent: Record<string, string> = Object.fromEntries(
  [...worker.slice(worker.indexOf("{", start), worker.indexOf("};", start)).matchAll(/"([^"]+)":\s*"([^"]+)"/g)].map((m) => [m[1], m[2]]),
);

const assetRules: Record<string, string> = Object.fromEntries(
  read("public/_redirects")
    .split("\n")
    .map((l) => l.trim())
    .filter((l) => l && !l.startsWith("#"))
    .map((l) => l.split(/\s+/))
    .map(([from, to]) => [from, to]),
);

function next(path: string, rules: Record<string, string>): string | null {
  if (permanent[path]) return permanent[path];
  if (!MATCH_ENABLED && isMatchHref(path) && !/^\/match\/(?:status|connect)\//.test(path)) return MATCH_FALLBACK_PATH;
  if (rules[path]) return rules[path];
  if (!path.endsWith("/") && !/\.[a-z0-9]+$/i.test(path)) return `${path}/`;
  return null;
}

function follow(from: string, rules: Record<string, string> = assetRules): string[] {
  const seen = [from];
  for (let target = next(from, rules); target; target = next(seen[seen.length - 1], rules)) {
    const path = target.split(/[?#]/)[0];
    assert.ok(!seen.includes(path), `redirect loop: ${[...seen, path].join(" -> ")}`);
    seen.push(path);
    assert.ok(seen.length <= 4, `redirect chain too long: ${seen.join(" -> ")}`);
  }
  return seen;
}

test("every redirect source ends without a loop, within 3 hops, on a final URL", () => {
  const sources = new Set([...Object.keys(permanent), ...Object.keys(assetRules), "/b2b", "/b2b/", "/ar", "/ar/", "/database", "/ar/goready"]);
  assert.ok(sources.size > 50, "redirect tables were not parsed");
  for (const from of sources) {
    const last = follow(from).at(-1) as string;
    assert.ok(last.endsWith("/") || /\.[a-z0-9]+$/i.test(last), `${from} ends on ${last}`);
  }
});

test("the URLs checked for Search Console answer with a single hop", () => {
  assert.deepEqual(follow("/b2b/"), ["/b2b/", "/services/"]);
  assert.deepEqual(follow("/ar"), ["/ar", "/ar/services/"]);
  assert.deepEqual(follow("/ar/"), ["/ar/", "/ar/services/"]);
  assert.deepEqual(follow("/database"), ["/database", "/database/"]);
});

test("the simulation does catch a loop", () => {
  assert.throws(() => follow("/x/", { "/x/": "/y/", "/y/": "/x/" }), /redirect loop/);
  assert.throws(() => follow("/x/", { "/x/": "/x" }), /redirect loop/);
});

test("the Google sign-in controls are non-crawlable buttons (never <a href> to OAuth redirect)", () => {
  assert.match(read("public/robots.txt"), /^Disallow: \/api\/\s*$/m);
  const btn = read("src/components/GoogleSignInButton.astro");
  assert.match(btn, /<button\b[\s\S]*data-auth-href=\{href\}/, "GoogleSignInButton renders a <button> with data-auth-href");
  assert.doesNotMatch(btn, /<a\b[^>]*\bhref=/i, "GoogleSignInButton must not emit a crawlable <a> link");

  const gate = read("src/components/CustomerAccountGate.astro");
  assert.match(gate, /google\.setAttribute\("data-auth-href"/, "CustomerAccountGate updates data-auth-href");
  assert.doesNotMatch(gate, /google\.setAttribute\("href"/, "CustomerAccountGate must not set href on Google button");

  const srcDir = fileURLToPath(new URL("..", import.meta.url));
  const walk = (dir: string): string[] =>
    readdirSync(dir).flatMap((name) => {
      const p = join(dir, name);
      if (statSync(p).isDirectory()) return walk(p);
      return name.endsWith(".astro") ? [p] : [];
    });
  for (const dir of [join(srcDir, "pages"), join(srcDir, "components")]) {
    for (const file of walk(dir)) {
      const src = readFileSync(file, "utf8");
      assert.doesNotMatch(src, /<a\b[^>]*href=["'`{][^>]*\/api\/match\/auth\/google\/start/i, `crawlable OAuth link in ${file}`);
    }
  }
});

test("Googlebot and search crawlers on public /database/ HTML pages never hit 429, while /api/database/ stays protected", () => {
  const log = new Map<string, number[]>();
  const gbotHeaders = { "User-Agent": "Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)", "CF-Connecting-IP": "66.249.66.1" };
  for (let i = 0; i < 45; i++) {
    const res = checkDatabaseAntiScrapingWaf(new Request("https://al-haasfalt.com/database/ceramics_sanitary/", { headers: gbotHeaders }), "/database/ceramics_sanitary/", log);
    assert.equal(res.blocked, false, `Googlebot request #${i + 1} to public /database/ must not be blocked`);
  }

  // Scraper bots stay blocked on both /database/ and /api/database/, with 403 (not a misleading 429).
  const curlReq = new Request("https://al-haasfalt.com/database/", { headers: { "User-Agent": "curl/8.0.1" } });
  const curlRes = checkDatabaseAntiScrapingWaf(curlReq, "/database/", log);
  assert.equal(curlRes.blocked, true);
  assert.equal(curlRes.status, 403);

  // A normal browser reloading /database/ pages is never rate-limited (static HTML), even from one shared IP.
  const browserLog = new Map<string, number[]>();
  const browserHeaders = { "User-Agent": "Mozilla/5.0 (Windows NT 10.0) Chrome/120 Safari/537.36", "CF-Connecting-IP": "203.0.113.5" };
  for (let i = 0; i < 100; i++) {
    const res = checkDatabaseAntiScrapingWaf(new Request("https://al-haasfalt.com/database/", { headers: browserHeaders }), "/database/", browserLog);
    assert.equal(res.blocked, false, `browser page load #${i + 1} must not be blocked`);
  }

  // Without any client IP, API requests are not lumped into one shared bucket.
  const noIpLog = new Map<string, number[]>();
  for (let i = 0; i < 60; i++) {
    const res = checkDatabaseAntiScrapingWaf(new Request("https://al-haasfalt.com/api/database/search", { headers: { "User-Agent": "Mozilla/5.0 Chrome/120" } }), "/api/database/search", noIpLog);
    assert.equal(res.blocked, false);
  }

  // /api/database/ stays rate-limited even with a Googlebot User-Agent.
  const apiLog = new Map<string, number[]>();
  let apiBlocked = false;
  for (let i = 0; i < 35; i++) {
    const res = checkDatabaseAntiScrapingWaf(new Request("https://al-haasfalt.com/api/database/search", { headers: gbotHeaders }), "/api/database/search", apiLog);
    if (res.blocked) apiBlocked = true;
  }
  assert.equal(apiBlocked, true, "/api/database/ remains rate-limited after 30 req/min");
  assert.equal(
    checkDatabaseAntiScrapingWaf(new Request("https://al-haasfalt.com/api/database/search", { headers: gbotHeaders }), "/api/database/search", apiLog).status,
    429,
  );
});
