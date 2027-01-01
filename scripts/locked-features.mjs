#!/usr/bin/env node
/**
 * Locked decisions (Oded, 27.12.2026: "ליישר קו אחת ולתמיד").
 * Each item below was approved, shipped, and then lost in a later merge. This runs on the built site inside
 * deploy-guard, so a deploy that drops one of them stops. Change a check only when Oded changes the decision.
 */
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { dirname, join, relative } from "node:path";
import { fileURLToPath } from "node:url";
import vm from "node:vm";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const dist = join(root, "dist");
const errors = [];
const bad = (m) => errors.push(m);
const page = (p) => {
  const f = join(dist, p, "index.html");
  if (!existsSync(f)) { bad(`page missing: /${p}`); return ""; }
  return readFileSync(f, "utf8");
};
const mainOf = (h) => h.slice(h.indexOf('id="main-content"'), h.indexOf("</main>"));
const files = (dir, ext) => readdirSync(dir, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? files(join(dir, e.name), ext) : e.name.endsWith(ext) ? [join(dir, e.name)] : []));

// 1. Every inline script on every page parses. (A TypeScript "as" in an inline script killed the whole
//    "בצומת החלטות" form on the live site and no check noticed.)
for (const f of files(dist, ".html")) {
  for (const m of readFileSync(f, "utf8").matchAll(/<script([^>]*)>([\s\S]*?)<\/script>/g)) {
    if (/\bsrc=|type="(?!text\/javascript)/.test(m[1]) || !m[2].trim()) continue;
    try { new vm.Script(m[2]); } catch (e) { bad(`broken inline script in ${relative(dist, f)}: ${e.message}`); }
  }
}

// 2. The 3D motion engine is on the page (dropped by the 26.12 merge).
const home = page("");
for (const [name, h] of [["home", home], ["services", page("services")], ["blog", page("blog")], ["ar/services", page("ar/services")]]) {
  if (h && !h.includes("initMotion3D")) bad(`3D motion engine is not loaded on ${name}`);
}

// 3. The site is field only (Oded, 1.1.2027; replaces the two-world home of 27.12.2026). Lecture, CV and business
//    websites lead, then the order of 27.12.2026. Document services keep working, and the only way in is the quiet footer link.
const FIELD = ["/services/lectures/", "/services/cv/", "/services/right-timing/", "/database/", "/tools/interview-questions/", "/shetach/jobs/"];
const QUIET = [...readFileSync(join(root, "src/config/site-areas.ts"), "utf8").match(/LEGAL_PATH_PREFIXES = \[([\s\S]*?)\]/)[1].matchAll(/"([^"]+)"/g)].map((m) => m[1]);
const isQuiet = (href) => {
  const p = href.replace(/^https:\/\/al-haasfalt\.com/, "").split(/[?#]/)[0].replace(/\/+$/, "").replace(/^\/ar\//, "/") || "/";
  if (/^\/(documents\/(proofreading|articles)|templates\/cv)/.test(p)) return false;
  return QUIET.some((x) => p === x || p.startsWith(x + "/") || p.startsWith(x + "-") || p.startsWith(x + "."));
};
const inOrder = (h, list) => { const ix = list.map((x) => h.indexOf(`href="${x}"`)); return ix.every((v, i) => v >= 0 && (i === 0 || v > ix[i - 1])); };
if (!inOrder(mainOf(home).slice(Math.max(0, mainOf(home).indexOf('aria-label="השירותים המרכזיים"'))), FIELD)) bad("home: a service is missing or out of order (lecture, CV, crossroads, database, interview, jobs)");
for (const p of ["", "services", "shetach", "about", "services/lectures", "services/cv", "services/business-website", "services/right-timing", "database", "shetach/jobs", "sitemap", "contact", "blog", "faq", "guides"]) {
  const h = page(p).replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>|<!--[\s\S]*?-->/g, "");
  const quiet = [...h.matchAll(/<a\b[^>]*href="([^"]+)"[^>]*>/g)].filter((m) => isQuiet(m[1]) && !m[0].includes("data-quiet-documents-link"));
  if (quiet.length) bad(`/${p}: links to a document service outside the footer link: ${[...new Set(quiet.map((m) => m[1]))].join(", ")}`);
  if (!h.includes("data-quiet-documents-link")) bad(`/${p}: the quiet footer link to the documents page is gone`);
  if (/ליגל/.test(h.replace(/<[^>]+>/g, " "))) bad(`/${p}: the word "ליגל" is visible again`);
}

// The same rule in Arabic (Oded, 1.1.2027 12:50): the field pages have one link to the documents, in the footer.
for (const p of ["ar/services", "ar/cv", "ar/account", "ar/privacy", "ar/services/business-website", "ar/services/cv-polish"]) {
  const h = page(p).replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>|<!--[\s\S]*?-->/g, "");
  const quiet = [...h.matchAll(/<a\b[^>]*href="([^"]+)"[^>]*>/g)].filter((m) => isQuiet(m[1]) && !m[0].includes("data-quiet-documents-link"));
  if (quiet.length) bad(`/${p}: links to a document service outside the footer link: ${[...new Set(quiet.map((m) => m[1]))].join(", ")}`);
  if (h && !h.includes('href="/ar/documents/"')) bad(`/${p}: the quiet footer link to /ar/documents/ is gone`);
}

// 4. "בצומת החלטות" keeps its photo banner.
for (const p of ["", "shetach"]) if (!page(p).includes("xr-banner")) bad(`crossroads banner missing on /${p}`);

// 5. Arabic service pages have photos.
for (const p of ["ar/services", "ar/cv", "ar/goready", "ar/documents", "ar/services/driver-shield", "ar/services/small-claim-filing", "ar/services/statement-of-defense", "ar/services/before-you-sign", "ar/services/contract-construction", "ar/services/employer-claim"]) {
  if (!mainOf(page(p)).includes("<img")) bad(`Arabic page without any photo: /${p}/`);
}

// 6. The assistant opens large on a computer (Oded, 27.12.2026; confirmed 28.12.2026 13:46). Older notes that forbid it are void.
const js = files(dist, ".js").map((f) => readFileSync(f, "utf8")).join("\n") + home;
if (!js.includes("oded_auto_opened")) bad("the assistant no longer opens by itself on desktop");

// 7. Lecture page: no "חמש תחנות" (24.12.2026). Ceramics series: no Blogger/supplier-logo images.
if (/חמש תחנות/.test(mainOf(page("services/lectures")))) bad('lecture page says "חמש תחנות" again');
for (const s of ["ceramic-vs-porcelain", "bevel-rectified-non-rectified", "thin-gauged-porcelain", "full-body-vs-20mm", "variation-faces", "pool-tiles", "country-of-origin", "tile-names"]) {
  if (/<img[^>]+googleusercontent/.test(mainOf(page(`blog/${s}`)))) bad(`supplier/Blogger image is back in /blog/${s}/`);
}

// 8. The service is called "בצומת החלטות", also in the automatic Facebook posts.
for (const f of ["src/lib/service-prices.ts", "src/lib/marketing/facebook-make-queue.ts", "src/data/right-timing-brand.ts"]) {
  if (readFileSync(join(root, f), "utf8").includes("הזמן הנכון")) bad(`old service name "הזמן הנכון" is back in ${f}`);
}

// 9. Night requests of 27.12, second round.
{
  const src = (f) => readFileSync(join(root, f), "utf8");
  const need = [
    ["src/components/OdedAssistantWidget.astro", "oa-world--legal", "the assistant lost its documents answer on the documents pages"],
    ["src/layouts/BaseLayout.astro", "r.height > vh * 0.9", "tall text blocks can stay blank again (about page)"],
    ["src/pages/database/index.astro", "databasePhoto(cat.id)", "the database categories lost their photos"],
    ["src/pages/services/cv.astro", "data-cv-tracks", "the olive choice on the CV page is gone"],
    ["src/pages/shetach/jobs/index.astro", "jobs-offers", "the offers beside the jobs list are gone"],
    ["src/pages/services/lectures.astro", "data-acts-bar", "the lecture topics are a flat list again"],
    ["src/pages/services/right-timing.astro", "<CrossroadsExamples />", "the three worked examples of the crossroads service are gone"],
    ["src/lib/right-timing-ai-analysis.ts", "timeReading", "the crossroads report lost its timing section"],
    ["src/content/lecture-page.ts", "מה אתם הייתם עושים?", "the lecture page gives answers again instead of the six questions (27.12.2026)"],
    ["src/content/lecture-page.ts", "כמה צלצולים עד שהמכירה מתה?", "the six lecture questions were changed (27.12.2026)"],
    ["src/components/OdedAssistantWidget.astro", "onHome", "the assistant no longer opens on the home page"],
    ["src/components/ArabicServiceStub.astro", "<FillNote", "the fill-carefully note is gone from the Arabic service pages"],
    ["src/components/ServiceStartShell.astro", "<FillNote", "the \"not an ordinary form, prefer a computer\" note is gone from the document services (28.12.2026)"],
    ["src/components/CvServicePage.astro", "<FillNote", "the fill-carefully note is gone from the CV form"],
    ["src/components/CvServicePage.astro", "translateRest(ui)", "the CV page leaves Hebrew buttons in Arabic and English again"],
    ["src/components/CvTemplatePicker.astro", "data-thumb={tmpl.id}", "the CV gallery shows drawings instead of the real designs"],
    ["src/components/CvFullPreview.astro", "cv.photo = paid ? undefined : SAMPLE_CV.photo", "choosing a photo no longer shows its place in the CV preview"],
    ["src/pages/index.astro", "hv-fill", "the last row of the services grid can have an empty square again"],
  ];
  for (const [f, s, msg] of need) if (!src(f).includes(s)) bad(msg);
}

if (errors.length) {
  console.error(`locked-features: ${errors.length} problem(s)\n - ${errors.join("\n - ")}`);
  process.exit(1);
}
console.log("locked-features: ok");
