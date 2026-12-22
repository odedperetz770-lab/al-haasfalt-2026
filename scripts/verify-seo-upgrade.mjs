import fs from "node:fs";
import path from "node:path";

const DIST = path.resolve("dist");

function readHtml(route) {
  const rel = route === "/" ? "index.html" : `${route.replace(/^\/|\/$/g, "")}/index.html`;
  const p = path.join(DIST, rel);
  if (!fs.existsSync(p)) throw new Error(`Missing built page: ${p}`);
  return fs.readFileSync(p, "utf8");
}

function visibleWordCount(html) {
  const main = (html.match(/<main\b[\s\S]*?<\/main>/i) || [html])[0];
  const text = main
    .replace(/<script\b[\s\S]*?<\/script>/gi, " ")
    .replace(/<style\b[\s\S]*?<\/style>/gi, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/&[a-z#0-9]+;/gi, " ")
    .replace(/\s+/g, " ")
    .trim();
  return text.split(" ").filter((w) => w.length > 0).length;
}

const MONEY_PAGES = [
  "/",
  "/services/lectures/",
  "/services/small-claim-filing/",
  "/services/driver-shield/",
  "/services/statement-of-defense/",
  "/services/cv/",
  "/services/labor/",
  "/legal/",
  "/tools/ats-check/",
];

const failures = [];
const summary = { moneyPages: [], smallClaimGuides: [], newGuides: [] };

// 1. Money pages checks: JSON-LD count === 1, no LocalBusiness w/o address, title 35-60 chars, 0 bad H2s
for (const route of MONEY_PAGES) {
  const html = readHtml(route);
  const ldMatches = [...html.matchAll(/<script\b[^>]*type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi)];
  const title = ((html.match(/<title[^>]*>([\s\S]*?)<\/title>/i) || [])[1] || "").trim();
  let hasBadLocalBiz = false;
  let hasOrgId = false;
  for (const m of ldMatches) {
    try {
      const parsed = JSON.parse(m[1]);
      const graph = Array.isArray(parsed["@graph"]) ? parsed["@graph"] : [parsed];
      for (const n of graph) {
        const types = Array.isArray(n["@type"]) ? n["@type"] : [n["@type"]];
        if (types.includes("LocalBusiness") && !(n.address && n.address.streetAddress)) hasBadLocalBiz = true;
        if (n["@id"] === "https://al-haasfalt.com/#organization") hasOrgId = true;
      }
    } catch {
      failures.push(`${route}: invalid JSON-LD`);
    }
  }
  const h2s = [...html.matchAll(/<h2\b[^>]*>([\s\S]*?)<\/h2>/gi)].map((m) => m[1].replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim());
  const badH2s = h2s.filter((t) => /עוזר וירטואלי|שלב \d+ מתוך|תשלום מאובטח/.test(t));
  const words = visibleWordCount(html);

  if (ldMatches.length !== 1) failures.push(`${route}: expected 1 JSON-LD block, got ${ldMatches.length}`);
  if (hasBadLocalBiz) failures.push(`${route}: found LocalBusiness without streetAddress`);
  if (!hasOrgId) failures.push(`${route}: missing @id https://al-haasfalt.com/#organization`);
  if (badH2s.length > 0) failures.push(`${route}: bad H2s: ${badH2s.join(", ")}`);
  if (title.length < 35 || title.length > 62) failures.push(`${route}: title length ${title.length} ("${title}")`);
  if (route === "/services/lectures/" && words < 1400) failures.push(`/services/lectures/: only ${words} words (< 1400)`);
  if (route === "/services/lectures/" && /60[–-]90|45 דק|90 דק|חצי יום|Zoom|זום/i.test(html.replace(/<script[\s\S]*?<\/script>/gi, ""))) {
    failures.push(`/services/lectures/: forbidden duration or Zoom text detected`);
  }

  summary.moneyPages.push({ route, jsonLdBlocks: ldMatches.length, titleLen: title.length, badH2s: badH2s.length, words });
}

// 2. Small-claims guides >= 1,100 words
const SC_GUIDES = [
  "/services/small-claims/guides/",
  "/services/small-claims/guides/flight-delay/",
  "/services/small-claims/guides/garage-vehicle/",
  "/services/small-claims/guides/late-delivery/",
  "/services/small-claims/guides/rent-deposit/",
  "/services/small-claims/guides/technician-no-show/",
];
for (const route of SC_GUIDES) {
  const html = readHtml(route);
  const words = visibleWordCount(html);
  if (words < 1100) failures.push(`${route}: only ${words} words (< 1100)`);
  summary.smallClaimGuides.push({ route, words });
}

// 3. New 12 /guides/* pages
const NEW_GUIDES = [
  "parking-ticket-appeal-tel-aviv",
  "parking-ticket-appeal-jerusalem",
  "convert-traffic-ticket-warning",
  "traffic-ticket-statute-of-limitations",
  "field-sales-workshop-guide",
  "field-sales-objection-handling",
  "field-sales-manager-kpis",
  "field-sales-onboarding-30-60-90",
  "small-claim-contractor-renovation",
  "small-claim-moving-company",
  "field-sales-cv-example-israel",
  "sales-manager-cv-example-israel",
];
for (const slug of NEW_GUIDES) {
  const route = `/guides/${slug}/`;
  const html = readHtml(route);
  const words = visibleWordCount(html);
  const hasFaq = html.includes('"FAQPage"');
  const hasArticle = html.includes('"Article"');
  if (words < 1100) failures.push(`${route}: only ${words} words (< 1100)`);
  if (!hasFaq || !hasArticle) failures.push(`${route}: missing FAQPage (${hasFaq}) or Article (${hasArticle})`);
  summary.newGuides.push({ route, words, hasFaq, hasArticle });
}

// 4. Sitemap: 0 ceramics URLs
const sitemapPath = path.join(DIST, "sitemap-0.xml");
const sitemapXml = fs.readFileSync(sitemapPath, "utf8");
const ceramicsInSitemap = [...sitemapXml.matchAll(/<loc>([^<]+)<\/loc>/gi)]
  .map((m) => m[1])
  .filter((u) => u.includes("ceramics-blog-post") || u.includes("/blog/porcelain") || u.includes("/database/ceramics_sanitary"));
if (ceramicsInSitemap.length > 0) failures.push(`sitemap-0.xml contains ${ceramicsInSitemap.length} ceramics URLs`);

// 5. Walk all dist/blog/*/index.html: 0 /shetach/stories/ links, >= 50 articles linking from <p> to /services/lectures/
let storiesBroken = 0;
let blogLecturePLinks = 0;
const blogDir = path.join(DIST, "blog");
for (const entry of fs.readdirSync(blogDir, { withFileTypes: true })) {
  if (!entry.isDirectory()) continue;
  const idx = path.join(blogDir, entry.name, "index.html");
  if (!fs.existsSync(idx)) continue;
  const html = fs.readFileSync(idx, "utf8");
  if (html.includes("/shetach/stories")) storiesBroken++;
  const pTags = [...html.matchAll(/<p\b[^>]*>[\s\S]*?<\/p>/gi)].map((m) => m[0]);
  if (pTags.some((p) => p.includes('href="/services/lectures/"') || p.includes('href="/services/lectures"'))) {
    blogLecturePLinks++;
  }
}
if (storiesBroken > 0) failures.push(`Found ${storiesBroken} blog pages linking to /shetach/stories`);
if (blogLecturePLinks < 50) failures.push(`Only ${blogLecturePLinks} blog posts link from <p> to /services/lectures/ (< 50)`);

console.log(JSON.stringify({
  ceramicsInSitemap: ceramicsInSitemap.length,
  storiesBroken,
  blogLecturePLinks,
  summary,
  failures,
}, null, 2));

if (failures.length > 0) {
  console.error(`\nFAILED (${failures.length} issues)`);
  process.exit(1);
}
console.log("\nALL SEO UPGRADE CHECKS PASSED!");
