import fs from "node:fs";
import path from "node:path";

const dist = path.resolve("dist");
const redirRaw = fs.readFileSync("public/_redirects", "utf8");
const redirs = new Set();
const wildcardPrefixes = [];

for (const line of redirRaw.split(/\r?\n/)) {
  const t = line.trim();
  if (!t || t.startsWith("#")) continue;
  const from = t.split(/\s+/)[0];
  if (!from.startsWith("/")) continue;
  if (from.includes("*")) wildcardPrefixes.push(from.replace(/\*.*$/, ""));
  else redirs.add(from.replace(/\/+$/, "") || "/");
}

function walk(d, out = []) {
  for (const e of fs.readdirSync(d, { withFileTypes: true })) {
    const p = path.join(d, e.name);
    if (e.isDirectory()) walk(p, out);
    else if (e.name.endsWith(".html")) out.push(p);
  }
  return out;
}

function existsRoute(href) {
  const clean = decodeURI(href.split(/[?#]/)[0]);
  if (!clean || clean === "/") return fs.existsSync(path.join(dist, "index.html"));
  const rel = clean.replace(/^\/+/, "");
  if (fs.existsSync(path.join(dist, rel))) return true;
  if (fs.existsSync(path.join(dist, rel, "index.html"))) return true;
  if (fs.existsSync(path.join(dist, rel.replace(/\/$/, "") + ".html"))) return true;
  if (fs.existsSync(path.join(dist, rel.replace(/\/$/, ""), "index.html"))) return true;
  const noTrail = clean.replace(/\/+$/, "") || "/";
  if (redirs.has(noTrail) || redirs.has(noTrail + "/")) return true;
  if (wildcardPrefixes.some((pre) => clean.startsWith(pre))) return true;
  return false;
}

const htmlFiles = walk(dist);
const broken = [];
const multiH1Blog = [];
let totalInternalHrefs = 0;
let externalSkipped = 0;

for (const file of htmlFiles) {
  const relFile = path.relative(dist, file).replace(/\\/g, "/");
  const html = fs.readFileSync(file, "utf8");
  if (relFile.startsWith("blog/")) {
    const h1Count = (html.match(/<h1[\s>]/gi) || []).length;
    if (h1Count > 1) multiH1Blog.push({ file: relFile, h1Count });
  }
  const re = /\bhref\s*=\s*"([^"]+)"/gi;
  let m;
  while ((m = re.exec(html))) {
    const raw = m[1].trim();
    if (!raw || raw.startsWith("#") || raw.startsWith("mailto:") || raw.startsWith("tel:") || raw.startsWith("javascript:") || raw.startsWith("data:")) continue;
    if (raw.startsWith("http://") || raw.startsWith("https://") || raw.startsWith("//")) {
      externalSkipped++;
      continue;
    }
    if (!raw.startsWith("/") || raw.startsWith("/api/")) continue;
    totalInternalHrefs++;
    if (!existsRoute(raw)) broken.push({ source: relFile, href: raw });
  }
}

const uniqueBroken = [...new Map(broken.map((b) => [`${b.source} -> ${b.href}`, b])).values()];
const uniqueHrefs = [...new Set(broken.map((b) => b.href))];

const summary = [
  `DIST LINK & BLOG-H1 SCAN (${new Date().toISOString()})`,
  `Scanned HTML files: ${htmlFiles.length}`,
  `Checked internal hrefs: ${totalInternalHrefs}`,
  `External links skipped: ${externalSkipped}`,
  `Broken internal targets (unique hrefs): ${uniqueHrefs.length} (unique source->target pairs: ${uniqueBroken.length})`,
  `Blog HTML pages with >1 <h1>: ${multiH1Blog.length}`,
  "",
  "--- Unique broken hrefs ---",
  ...uniqueHrefs,
  "",
  "--- First 80 occurrences ---",
  ...uniqueBroken.slice(0, 80).map((b) => `${b.source} -> ${b.href}`),
  "",
  "--- Blog pages with >1 <h1> ---",
  ...multiH1Blog.map((x) => `${x.file} (${x.h1Count}x <h1>)`),
].join("\n");

fs.writeFileSync("docs/full-check-2026-12-14/link-scan.txt", summary + "\n", "utf8");
console.log(summary);
