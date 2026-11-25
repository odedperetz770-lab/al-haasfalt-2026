#!/usr/bin/env node
/**
 * UX audit for the built site (dist/): per key page, at phone width (360px),
 * measures what makes forms hard for people who struggle with technology, runs
 * axe-core (WCAG 2.0 AA, Israeli standard 5568), and optionally screenshots at
 * 360px and 1440px.
 *
 *   node scripts/ux-audit.mjs --out <dir>            measure, write report.json (+ screenshots with --shots)
 *   node scripts/ux-audit.mjs --compare <before.json> fail if any metric got worse ("only improve")
 *
 * Needs a Chromium: CHROMIUM_PATH, or the pre-installed /opt/pw-browsers one.
 */
import { createServer } from "node:http";
import { readFile, mkdir, writeFile, stat } from "node:fs/promises";
import { existsSync, readdirSync } from "node:fs";
import { join, extname } from "node:path";
import { createRequire } from "node:module";
import { chromium } from "playwright-core";

const require = createRequire(import.meta.url);
const axeSource = await readFile(require.resolve("axe-core/axe.min.js"), "utf8");
const DIST = new URL("../dist/", import.meta.url).pathname;

export const PAGES = [
  "/", "/documents/", "/services/", "/services/driver-shield/", "/services/cv-polish/", "/services/executive-resume/",
  "/services/right-timing/", "/services/small-claim-filing/", "/services/statement-of-defense/",
  "/services/employer-claim/", "/services/deposit-recovery/", "/services/before-you-sign/",
  "/services/legal-tech/", "/ask/", "/account/", "/refund-request/", "/refund-policy/", "/contact/",
];

const args = process.argv.slice(2);
const arg = (name) => { const i = args.indexOf(name); return i >= 0 ? args[i + 1] : undefined; };
const outDir = arg("--out");
const compareWith = arg("--compare");
const shots = args.includes("--shots");

const TYPES = { ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".css": "text/css", ".svg": "image/svg+xml", ".png": "image/png", ".jpg": "image/jpeg", ".webp": "image/webp", ".woff2": "font/woff2", ".json": "application/json", ".ico": "image/x-icon", ".ttf": "font/ttf" };
const server = createServer(async (req, res) => {
  let p = decodeURIComponent(new URL(req.url, "http://x").pathname);
  let file = join(DIST, p);
  try { if ((await stat(file)).isDirectory()) file = join(file, "index.html"); } catch { file = join(DIST, p.replace(/\/$/, "") + ".html"); }
  try {
    res.writeHead(200, { "Content-Type": TYPES[extname(file)] ?? "application/octet-stream" });
    res.end(await readFile(file));
  } catch {
    res.writeHead(404); res.end("not found");
  }
});
await new Promise((r) => server.listen(0, r));
const base = `http://localhost:${server.address().port}`;

function chromiumPath() {
  if (process.env.CHROMIUM_PATH) return process.env.CHROMIUM_PATH;
  const root = "/opt/pw-browsers";
  if (!existsSync(root)) return undefined;
  const dir = readdirSync(root).find((d) => /^chromium-\d+$/.test(d));
  return dir ? join(root, dir, "chrome-linux", "chrome") : undefined;
}

const browser = await chromium.launch({ executablePath: chromiumPath() });
const report = {};
for (const path of PAGES) {
  const page = await browser.newPage({ viewport: { width: 360, height: 760 } });
  // The site's API is not part of dist; answer it with empty data.
  await page.route("**/api/**", (r) => r.fulfill({ status: 200, contentType: "application/json", body: "{}" }));
  await page.goto(base + path, { waitUntil: "load" }).catch(() => {});
  await page.waitForTimeout(500);
  const m = await page.evaluate(() => {
    const vis = (el) => { const r = el.getBoundingClientRect(); const s = getComputedStyle(el); return r.width > 0 && r.height > 0 && s.visibility !== "hidden" && s.display !== "none"; };
    const ctrls = [...document.querySelectorAll("a[href],button,input:not([type=hidden]),select,textarea")].filter(vis);
    const smallTargets = ctrls.filter((el) => { const r = el.getBoundingClientRect(); return el.tagName === "A" && !el.closest("form") ? r.height < 32 : r.height < 44; }).length;
    const texts = [...document.querySelectorAll("p,li,label,span,a,button,td")].filter((e) => vis(e) && e.childElementCount === 0 && e.textContent.trim().length > 3);
    const tinyText = texts.filter((e) => parseFloat(getComputedStyle(e).fontSize) < 14).length;
    const fields = [...document.querySelectorAll("input:not([type=hidden]):not([type=checkbox]):not([type=radio]):not([type=file]), select, textarea")].filter(vis);
    const unlabeled = fields.filter((f) => !(f.id && document.querySelector(`label[for="${CSS.escape(f.id)}"]`)) && !f.closest("label") && !f.getAttribute("aria-label") && !f.getAttribute("aria-labelledby")).length;
    const files = [...document.querySelectorAll("input[type=file]")];
    const blockingOverlay = [...document.querySelectorAll("body *")].some((e) => { const s = getComputedStyle(e); const r = e.getBoundingClientRect(); return s.position === "fixed" && vis(e) && r.height >= window.innerHeight * 0.9 && s.opacity !== "0" && s.pointerEvents !== "none"; });
    const fixedHeight = [...document.querySelectorAll("body *")].filter((e) => getComputedStyle(e).position === "fixed" && vis(e) && e.getBoundingClientRect().top >= window.innerHeight * 0.5).reduce((n, e) => n + e.getBoundingClientRect().height, 0);
    return {
      smallTargets, tinyText, unlabeled,
      fields: fields.length,
      filesWithoutCamera: files.filter((f) => !f.hasAttribute("capture") && !f.dataset.cameraOffered).length,
      blockingOverlay: blockingOverlay ? 1 : 0,
      bottomOverlayPx: Math.round(fixedHeight),
      overflowX: document.documentElement.scrollWidth > window.innerWidth + 1 ? 1 : 0,
      screens: Math.round(document.documentElement.scrollHeight / window.innerHeight),
    };
  });
  await page.addScriptTag({ content: axeSource });
  const axe = await page.evaluate(async () => {
    const r = await window.axe.run(document, { runOnly: { type: "tag", values: ["wcag2a", "wcag2aa"] }, resultTypes: ["violations"] });
    return r.violations.map((v) => ({ id: v.id, impact: v.impact, nodes: v.nodes.length }));
  });
  m.axeViolations = axe.reduce((n, v) => n + v.nodes, 0);
  m.axe = axe;
  report[path] = m;
  if (shots && outDir) {
    const name = path.replace(/^\/|\/$/g, "").replace(/\//g, "_") || "home";
    await mkdir(join(outDir, "shots"), { recursive: true });
    await page.screenshot({ path: join(outDir, "shots", `${name}-360.png`), fullPage: false });
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.waitForTimeout(200);
    await page.screenshot({ path: join(outDir, "shots", `${name}-1440.png`), fullPage: false });
  }
  await page.close();
  console.log(path.padEnd(34), JSON.stringify({ ...m, axe: undefined }));
}
await browser.close();
server.close();

if (outDir) {
  await mkdir(outDir, { recursive: true });
  await writeFile(join(outDir, "report.json"), JSON.stringify(report, null, 2));
}

/** Lower is better for every metric. */
const METRICS = ["smallTargets", "tinyText", "unlabeled", "filesWithoutCamera", "blockingOverlay", "bottomOverlayPx", "overflowX", "axeViolations", "screens"];
if (compareWith) {
  const before = JSON.parse(await readFile(compareWith, "utf8"));
  const worse = [];
  for (const [path, now] of Object.entries(report)) {
    const was = before[path];
    if (!was) continue;
    for (const k of METRICS) if (now[k] > was[k]) worse.push(`${path} ${k}: ${was[k]} → ${now[k]}`);
  }
  if (worse.length) {
    console.error("\nUX REGRESSIONS (not allowed):\n" + worse.join("\n"));
    process.exit(1);
  }
  console.log("\nno UX metric got worse");
}
