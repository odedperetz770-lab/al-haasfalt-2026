#!/usr/bin/env node
/**
 * Pre-deploy SEO & site health check over the built dist/ output.
 * Checks:
 *  1. Unique & reasonable-length <title> and <meta name="description">
 *  2. <link rel="canonical"> present
 *  3. <meta property="og:image"> present
 *  4. Exactly one <h1> (outside <script>/<template>)
 *  5. No accidental noindex (except intentional /ar/ and known non-indexable routes)
 *  6. No service prices in <title> or <meta name="description">
 *  7. No broken internal <a href="/..."> links
 *  8. Valid sitemap-index.xml / sitemap-*.xml
 */
import fs from "node:fs";
import path from "node:path";

const DIST = path.resolve("dist");
if (!fs.existsSync(DIST)) {
  console.error("pre-deploy-seo-check: dist/ directory missing");
  process.exit(1);
}

function walkHtml(dir) {
  let out = [];
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) out = out.concat(walkHtml(p));
    else if (e.name.endsWith(".html")) out.push(p);
  }
  return out;
}

const INTENTIONAL_NOINDEX_PREFIXES = [
  "/services/business-website", // the sales page while BW_LISTED is false; start / project / terms always
  "/demo/", // sample sites of the business-website service (28.12.2026)
  "/site/", // the short page that is shared in WhatsApp and Facebook (Oded, 1.1.2027)
  "/ar/",
  "/account",
  "/feedback",
  "/404",
  "/cv-preview",
  "/services/evidence-transcript",
  "/services/interview-prep",
  "/services/small-claims-claim",
  "/services/small-claims-defense",
  "/services/labor-claim",
  "/services/tviat-maavid",
  "/services/timing-analysis",
  "/services/traffic-report-conversion",
  "/services/report-transfer",
  "/services/fine-transfer",
  "/services/rent",
  "/services/onboarding",
  "/services/screening",
  "/services/field-agent-calculator",
  "/services/cv-polish",
  "/services/cv-senior",
  "/services/legal-tech/driver-shield",
  "/appeal/building_inspection",
  "/appeal/business_licensing",
  "/appeal/supervision",
  "/services/demand-letter-response",
  "/templates/memorandum-apartment",
  "/templates/memorandum-car",
  "/blog/2026-08-05-blog-post_532",
  "/blog/2026-08-05-blog-post_7",
  "/blog/2026-08-06-blog-post_80",
  "/blog/reading-body-language-field-sales",
  "/blog/2024-11-29-blog-post_67",
  "/blog/2024-11-18-blog-post_32",
  "/blog/2024-11-18-blog-post_55",
  "/blog/2024-11-15-blog-post_27",
  "/blog/2024-11-21-blog-post_37",
  "/blog/porcelain",
];

function toRoute(filePath) {
  const rel = path.relative(DIST, filePath).replace(/\\/g, "/");
  if (rel === "index.html") return "/";
  if (rel === "404.html") return "/404.html";
  return "/" + rel.replace(/\/index\.html$/, "/");
}

// Database category pages are noindex until each has its own content (Oded, SEO 18.12.2026;
// flag DATABASE_CATEGORIES_INDEXABLE in src/lib/indexable-site.ts). The /database/ hub stays indexed.
const DATABASE_CATEGORY_ROUTE = /^\/database\/[a-z0-9_]+\/$/;

function isIntentionalNoindex(route) {
  return DATABASE_CATEGORY_ROUTE.test(route) || route.includes("ceramics-blog-post") || INTENTIONAL_NOINDEX_PREFIXES.some((p) => route === p || route.startsWith(p));
}

function stripNonVisibleContainers(html) {
  return html
    .replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, "")
    .replace(/<template\b[^>]*>[\s\S]*?<\/template>/gi, "");
}

function resolveInternalTarget(href) {
  const clean = href.split("#")[0].split("?")[0];
  if (!clean || !clean.startsWith("/") || clean.startsWith("//") || clean.startsWith("/api/") || clean.startsWith("/_astro/")) {
    return true;
  }
  let decoded = clean;
  try { decoded = decodeURIComponent(clean); } catch {}
  const rel = decoded.replace(/^\/+/, "");
  const candidates = [
    path.join(DIST, rel),
    path.join(DIST, rel, "index.html"),
    path.join(DIST, rel.replace(/\/$/, "") + ".html"),
  ];
  return candidates.some((c) => fs.existsSync(c));
}

const htmlFiles = walkHtml(DIST);
const failures = [];
const warnings = [];
const titles = new Map();
const descriptions = new Map();

for (const file of htmlFiles) {
  const route = toRoute(file);
  const raw = fs.readFileSync(file, "utf8");

  // Skip meta-refresh redirect stubs, 404, iframe previews, Google verification stub, and standalone noindex tools
  if (/http-equiv=["']refresh["']/i.test(raw)) continue;
  if (
    route === "/404.html" ||
    route === "/offline.html" ||
    route.startsWith("/cv-preview") ||
    route.startsWith("/doc-preview") ||
    /^\/google[a-z0-9]+\.html$/i.test(route) ||
    route.startsWith("/goready/secure-upload") ||
    route.startsWith("/lecture-deck") ||
    route.startsWith("/services/contract-construction/ai-review")
  ) continue;

  const title = (raw.match(/<title>([\s\S]*?)<\/title>/i)?.[1] ?? "").trim();
  const desc = (raw.match(/<meta\s+name=["']description["']\s+content=["']([^"']*)["']/i)?.[1] ?? "").trim();
  const hasCanonical = /<link\s+[^>]*rel=["']canonical["'][^>]*href=["'][^"']+["']/i.test(raw);
  const hasOgImage = /<meta\s+[^>]*property=["']og:image["'][^>]*content=["'][^"']+["']/i.test(raw);
  const hasNoindex = /<meta\s+[^>]*name=["']robots["'][^>]*content=["'][^"']*noindex/i.test(raw);

  // 1. Title & description presence, length, uniqueness
  if (!title) {
    failures.push(`${route}: missing <title>`);
  } else {
    if (title.length < 10 || title.length > 110) {
      warnings.push(`${route}: title length ${title.length} (${title.slice(0, 50)})`);
    }
    if (!hasNoindex && !isIntentionalNoindex(route)) {
      if (titles.has(title)) {
        failures.push(`${route}: duplicate <title> with ${titles.get(title)} ("${title}")`);
      } else {
        titles.set(title, route);
      }
    }
  }

  if (!desc) {
    failures.push(`${route}: missing <meta name="description">`);
  } else {
    if (desc.length < 30 || desc.length > 320) {
      warnings.push(`${route}: description length ${desc.length}`);
    }
    if (!hasNoindex && !isIntentionalNoindex(route)) {
      if (descriptions.has(desc)) {
        failures.push(`${route}: duplicate description with ${descriptions.get(desc)}`);
      } else {
        descriptions.set(desc, route);
      }
    }
  }

  // 2. Canonical
  if (!hasCanonical) failures.push(`${route}: missing canonical`);

  // 3. og:image
  if (!hasOgImage) failures.push(`${route}: missing og:image`);

  // 4. Exactly one <h1>
  const visibleHtml = stripNonVisibleContainers(raw);
  const h1Count = (visibleHtml.match(/<h1(\s|>)/gi) || []).length;
  if (h1Count !== 1) {
    failures.push(`${route}: expected 1 <h1>, found ${h1Count}`);
  }

  // 5. Accidental noindex
  if (hasNoindex && !isIntentionalNoindex(route)) {
    failures.push(`${route}: unexpected noindex`);
  }

  // 6. No service prices in title/description (allow statutory spam pages + NDA page explicitly approved by Oded 21.12.2026)
  if (!route.startsWith("/blog/spam-lawsuit-compensation-guide") && !route.startsWith("/services/consumer/spam") && !route.startsWith("/documents/agreements/nda")) {
    if (/(₪|ש״ח|ש"ח)/.test(title) || /(₪|ש״ח|ש"ח)/.test(desc)) {
      failures.push(`${route}: price symbol found in title or description`);
    }
  }

  // 7. Broken internal links
  const hrefMatches = raw.matchAll(/<a\s+[^>]*href=["']([^"']+)["']/gi);
  for (const m of hrefMatches) {
    const href = m[1];
    if (!resolveInternalTarget(href)) {
      failures.push(`${route}: broken internal link -> ${href}`);
    }
  }
}

// 8. Sitemap validation
const sitemapIndex = path.join(DIST, "sitemap-index.xml");
if (!fs.existsSync(sitemapIndex)) {
  failures.push("sitemap-index.xml missing in dist/");
} else {
  const xml = fs.readFileSync(sitemapIndex, "utf8");
  const locs = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
  if (locs.length === 0) {
    failures.push("sitemap-index.xml has no <loc> entries");
  }
  for (const loc of locs) {
    const name = loc.split("/").pop();
    const childPath = path.join(DIST, name);
    if (!fs.existsSync(childPath)) {
      failures.push(`sitemap child missing: ${name}`);
    } else {
      const childXml = fs.readFileSync(childPath, "utf8");
      const urlCount = (childXml.match(/<url>/g) || []).length;
      if (urlCount === 0) failures.push(`sitemap child ${name} has 0 <url> entries`);
    }
  }
}

console.log(`pre-deploy-seo-check: scanned ${htmlFiles.length} html files, ${warnings.length} warnings, ${failures.length} failures.`);
if (warnings.length > 0) {
  console.log("Warnings (first 10):");
  warnings.slice(0, 10).forEach((w) => console.log("  warn:", w));
}
if (failures.length > 0) {
  console.error("Failures:");
  failures.slice(0, 40).forEach((f) => console.error("  FAIL:", f));
  if (failures.length > 40) console.error(`  ...and ${failures.length - 40} more`);
  process.exit(1);
}
console.log("pre-deploy-seo-check: ok");
