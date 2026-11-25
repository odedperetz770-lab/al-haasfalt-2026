#!/usr/bin/env node
/**
 * Related-articles report: for every blog post, which articles the site will
 * show under "מאמרים מומלצים נוספים" and why (score + reason).
 *
 *   node --experimental-strip-types scripts/related-report.mjs            table to stdout
 *   node --experimental-strip-types scripts/related-report.mjs --json out.json
 *   node --experimental-strip-types scripts/related-report.mjs --check    exit 1 if a post has no related article (build warning)
 */
import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { buildIndex, relatedFor, specificLabels } from "../src/lib/related-ranking.ts";
import { BLOG_DUPLICATE_CANONICAL } from "../src/lib/blog-duplicates.ts";

const DIR = fileURLToPath(new URL("../src/content/blog-posts/", import.meta.url));

function frontMatter(src) {
  const m = src.match(/^---\n([\s\S]*?)\n---\n?([\s\S]*)$/);
  if (!m) return { data: {}, body: src };
  const data = {};
  for (const line of m[1].split("\n")) {
    const kv = line.match(/^([A-Za-z_]+):\s*(.*)$/);
    if (!kv) continue;
    let v = kv[2].trim();
    if (v.startsWith("[")) {
      try { v = JSON.parse(v); } catch { v = []; }
    } else v = v.replace(/^["']|["']$/g, "");
    data[kv[1]] = v;
  }
  return { data, body: m[2] };
}

export function loadDocs() {
  return readdirSync(DIR).filter((f) => f.endsWith(".md")).map((f) => {
    const { data, body } = frontMatter(readFileSync(join(DIR, f), "utf8"));
    if (data.draft === "true") return null;
    const labels = Array.isArray(data.labels) && data.labels.length ? data.labels : Array.isArray(data.tags) ? data.tags : [];
    if (data.category && !labels.includes(data.category)) labels.unshift(data.category);
    return {
      id: f.replace(/\.md$/, ""),
      title: String(data.title ?? ""),
      labels,
      body,
      date: String(data.date ?? data.pubDate ?? ""),
      related: Array.isArray(data.related) ? data.related : [],
      topics: Array.isArray(data.topics) ? data.topics : [],
    };
  }).filter(Boolean);
}

const args = process.argv.slice(2);
const docs = loadDocs().filter((d) => !BLOG_DUPLICATE_CANONICAL[d.id]);
const index = buildIndex(docs);
const rows = docs.map((d) => ({
  id: d.id,
  title: d.title,
  specificLabels: specificLabels(d.labels),
  topics: d.topics,
  related: relatedFor(index, d.id, { count: 3 }).map((h) => ({ ...h, title: index.byId.get(h.id).title })),
}));

if (args.includes("--json")) {
  writeFileSync(args[args.indexOf("--json") + 1], JSON.stringify(rows, null, 2));
}
const none = rows.filter((r) => r.related.length === 0);
const noLabels = rows.filter((r) => r.specificLabels.length === 0);
const noTopics = rows.filter((r) => !r.topics.length);
const dist = [0, 1, 2, 3].map((n) => rows.filter((r) => r.related.length === n).length);
if (!args.includes("--quiet")) {
  for (const r of rows) {
    console.log(`\n${r.title}  [${r.id}]`);
    for (const h of r.related) console.log(`   ${h.score.toFixed(3)} ${h.reason.padEnd(6)} ${h.title}`);
    if (!r.related.length) console.log("   (אין מאמרים קשורים — האזור יוסתר)");
  }
}
console.log(`\nposts: ${rows.length} · showing 0/1/2/3 related: ${dist.join("/")} · without a specific label: ${noLabels.length} · without a topic: ${noTopics.length}`);
if (args.includes("--check") && none.length) {
  console.warn(`warning: ${none.length} posts have no related article:\n` + none.map((r) => `  - ${r.id} ${r.title}`).join("\n"));
}
