// Records the real service strip of the LOCAL work2 build (dist served statically on 127.0.0.1) at 390px.
// Usage: node record-strip.mjs <dist> <outDir>
// Cookie banner: dismissed through its own button in a setup context (localStorage), so it does not cover the strip.
import fs from "node:fs";
import path from "node:path";
import http from "node:http";
import { createRequire } from "node:module";
const require = createRequire("C:/Users/USER/al-haasfalt/package.json");
const { chromium } = require("playwright-core");
const [DIST, OUT] = process.argv.slice(2);
fs.mkdirSync(OUT, { recursive: true });
const MIME = { ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".css": "text/css", ".svg": "image/svg+xml", ".png": "image/png", ".jpg": "image/jpeg", ".webp": "image/webp", ".woff2": "font/woff2", ".json": "application/json" };
const server = http.createServer((req, res) => {
  const u = decodeURIComponent((req.url || "/").split("?")[0]);
  if (u.startsWith("/api/")) { res.writeHead(404, { "content-type": "application/json" }); res.end("{}"); return; }
  let fp = path.join(DIST, u);
  if (fs.existsSync(fp) && fs.statSync(fp).isDirectory()) fp = path.join(fp, "index.html");
  if (!fs.existsSync(fp)) { res.writeHead(404); res.end(); return; }
  res.writeHead(200, { "content-type": MIME[path.extname(fp)] || "application/octet-stream" });
  fs.createReadStream(fp).pipe(res);
});
await new Promise((r) => server.listen(0, "127.0.0.1", r));
const BASE = `http://127.0.0.1:${server.address().port}`;
const browser = await chromium.launch({ channel: "chrome" }).catch(() => chromium.launch());
const vp = { width: 390, height: 844 };

// Setup: dismiss the cookie banner with its own button.
const setup = await browser.newContext({ viewport: vp, deviceScaleFactor: 2 });
const sp = await setup.newPage();
await sp.goto(BASE + "/");
await sp.click("#cookie-consent-dismiss");
const state = await setup.storageState();
await setup.close();

const ctx = await browser.newContext({ viewport: vp, deviceScaleFactor: 2, storageState: state });
const page = await ctx.newPage();
const marks = {};
await page.goto(BASE + "/", { waitUntil: "networkidle" });
await page.waitForTimeout(400);
// Real frames from the browser compositor (CDP screencast), at device pixels, with the browser's own timestamps.
const FR = path.join(OUT, "frames"); fs.rmSync(FR, { recursive: true, force: true }); fs.mkdirSync(FR);
const frames = [];
const cdp = await ctx.newCDPSession(page);
cdp.on("Page.screencastFrame", async ({ data, metadata, sessionId }) => {
  const f = path.join(FR, `f${String(frames.length).padStart(5, "0")}.jpg`);
  fs.writeFileSync(f, Buffer.from(data, "base64")); frames.push({ f, ts: metadata.timestamp });
  await cdp.send("Page.screencastFrameAck", { sessionId }).catch(() => {});
});
await cdp.send("Page.startScreencast", { format: "jpeg", quality: 92, maxWidth: 780, maxHeight: 1688, everyNthFrame: 1 });
const t0 = Date.now();
marks.start = 0;
const bannerVisible = await page.locator("#cookie-consent-banner").isVisible().catch(() => false);
await page.waitForTimeout(1000);
// Smooth scroll so the whole strip sits in the middle of the screen.
await page.evaluate(() => {
  const el = document.querySelector("[data-pilot-strip]");
  const y = el.getBoundingClientRect().top + window.scrollY - (window.innerHeight - el.offsetHeight) / 2;
  window.scrollTo({ top: y, behavior: "smooth" });
});
await page.waitForTimeout(1600);
const box = await page.locator("[data-pilot-strip]").boundingBox();
const fullyVisible = box.y >= 0 && box.y + box.height <= vp.height;
const snap = async () => page.evaluate(() => [...document.querySelectorAll("[data-strip-moving] a")].filter((a) => {
  const r = a.getBoundingClientRect(); return r.right > 0 && r.left < window.innerWidth && !a.getAttribute("aria-hidden");
}).map((a) => a.textContent.replace(/\s+/g, " ").trim()));
const seen = new Set();
for (let i = 0; i < 9; i++) { (await snap()).forEach((t) => seen.add(t)); await page.waitForTimeout(1000); }
// End: press the strip's own pause button and hold on it.
await page.click("[data-strip-pause]");
const pausedState = await page.locator("[data-strip-pause]").getAttribute("aria-pressed");
await page.waitForTimeout(2600);
marks.end = (Date.now() - t0) / 1000;
const endTs = Date.now() / 1000;
await cdp.send("Page.stopScreencast");
await page.screenshot({ path: path.join(OUT, "strip-390-paused.png") });
await ctx.close();
// ffmpeg concat list with each frame's real duration; the last frame holds until the end mark.
const lines = [];
for (let i = 0; i < frames.length; i++) {
  const d = i + 1 < frames.length ? frames[i + 1].ts - frames[i].ts : Math.max(0.5, endTs - frames[i].ts);
  lines.push(`file '${frames[i].f.split(path.sep).join("/")}'`, `duration ${d.toFixed(4)}`);
}
lines.push(`file '${frames[frames.length - 1].f.split(path.sep).join("/")}'`);
fs.writeFileSync(path.join(OUT, "frames.txt"), lines.join("\n"));
marks.frames = frames.length; marks.span = (frames.at(-1).ts - frames[0].ts).toFixed(2);

// Quiet alternative: one still, full strip area.
const ctx2 = await browser.newContext({ viewport: vp, deviceScaleFactor: 2, storageState: state });
const p2 = await ctx2.newPage();
await p2.goto(BASE + "/", { waitUntil: "networkidle" });
await p2.locator("[data-pilot-strip]").scrollIntoViewIfNeeded();
await p2.click("[data-strip-compare]");
await p2.waitForTimeout(400);
await p2.locator("[data-pilot-strip]").screenshot({ path: path.join(OUT, "strip-390-quiet-alternative.png") });
const quietItems = await p2.evaluate(() => [...document.querySelectorAll("[data-strip-static] a")].map((a) => a.textContent.replace(/\s+/g, " ").trim()));
await ctx2.close();
await browser.close();
server.close();
const report = { source: `local static build of work2 (dist) served at ${BASE}`, bannerVisible, stripFullyVisible: fullyVisible, stripBox: box, familiesSeenWhileMoving: [...seen], pausedState, quietItems, trim: marks };
fs.writeFileSync(path.join(OUT, "record-report.json"), JSON.stringify(report, null, 2));
console.log(JSON.stringify(report));
