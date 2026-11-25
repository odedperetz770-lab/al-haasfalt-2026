#!/usr/bin/env node
/**
 * IndexNow: tells Bing (and Yandex, Naver, Seznam) which pages changed in this deploy.
 * ChatGPT Search and Copilot answer from Bing's index, so a page Bing has not crawled yet does not
 * exist for them (6.11.2026 SEO/GEO research).
 *
 * Only pages whose source changed between two commits are sent, and only if they are in the built
 * sitemap (final, indexable URLs). Never the whole site: IndexNow is for changed URLs.
 *
 * Usage (deploy workflow, after the deploy step):
 *   node scripts/indexnow-submit.mjs <beforeSha> <afterSha> [--dry-run]
 * Key: public/<key>.txt (the key is public by design; IndexNow checks it at keyLocation).
 */
import { execSync } from "node:child_process";
import { readFileSync, readdirSync } from "node:fs";

const HOST = "al-haasfalt.com";
const SITE = `https://${HOST}`;
const [before, after] = process.argv.slice(2).filter((a) => !a.startsWith("--"));
const dryRun = process.argv.includes("--dry-run");

const keyFile = readdirSync("public").find((f) => /^[a-f0-9]{32}\.txt$/.test(f));
if (!keyFile) { console.log("[indexnow] no key file in public/, skipping"); process.exit(0); }
const key = readFileSync(`public/${keyFile}`, "utf8").trim();

let files = [];
try {
  if (!before || /^0+$/.test(before)) throw new Error("no previous commit");
  files = execSync(`git diff --name-only ${before} ${after || "HEAD"}`, { encoding: "utf8" }).split("\n").filter(Boolean);
} catch (e) {
  console.log(`[indexnow] cannot diff (${e.message.split("\n")[0]}), skipping`);
  process.exit(0);
}

/** src/pages/services/cv.astro -> /services/cv/ ; src/content/blog-posts/x.md -> /blog/x/ */
function toPath(file) {
  let m = file.match(/^src\/pages\/(.+)\.(astro|md|mdx)$/);
  if (m) {
    if (m[1].includes("[")) return null; // dynamic routes: their content lives elsewhere
    const p = m[1].replace(/(^|\/)index$/, "");
    return `/${p}${p ? "/" : ""}`;
  }
  m = file.match(/^src\/content\/blog-posts\/(.+)\.(md|mdx)$/);
  if (m) return `/blog/${m[1]}/`;
  return null;
}

const sitemap = readdirSync("dist").filter((f) => /^sitemap-\d+\.xml$/.test(f)).map((f) => readFileSync(`dist/${f}`, "utf8")).join("");
const inSitemap = new Set([...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1].replace(SITE, "")));
const urls = [...new Set(files.map(toPath).filter(Boolean))].filter((p) => inSitemap.has(p) || inSitemap.has(p.replace(/\/$/, ""))).map((p) => SITE + p);

if (!urls.length) { console.log(`[indexnow] ${files.length} files changed, no indexable page among them`); process.exit(0); }
console.log(`[indexnow] ${urls.length} changed page(s):\n  ${urls.join("\n  ")}`);
if (dryRun) process.exit(0);

const body = { host: HOST, key, keyLocation: `${SITE}/${keyFile}`, urlList: urls.slice(0, 10000) };
const res = await fetch("https://api.indexnow.org/indexnow", { method: "POST", headers: { "content-type": "application/json; charset=utf-8" }, body: JSON.stringify(body) });
// 200/202 accepted; 403 key not found yet (first deploy, file still propagating); 422 URLs not on host.
console.log(`[indexnow] HTTP ${res.status}`);
process.exit(0);
