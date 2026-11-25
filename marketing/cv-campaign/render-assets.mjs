// Renders the CV campaign assets LOCALLY from the site's own build (dist/), dummy data only:
//  1. cv-card-1080x1350.png  - one feed image (4:5)
//  2. cv-reel-1080x1920.mp4  - vertical moving gallery, 15 s, Hebrew captions burned in (H.264, yuv420p)
// The CV pages are /cv-preview/*.html: the site's own templates with its sample person "(דוגמה)".
// Usage: node marketing/cv-campaign/render-assets.mjs <dist> <outDir> <ffmpegPath>
import fs from "node:fs";
import path from "node:path";
import http from "node:http";
import { execFileSync } from "node:child_process";
import { createRequire } from "node:module";
const require = createRequire("C:/Users/USER/al-haasfalt/package.json");
const { chromium } = require("playwright-core");

const [DIST, OUT, FFMPEG] = process.argv.slice(2);
fs.mkdirSync(OUT, { recursive: true });
const HERE = path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, "$1"));
const MIME = { ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".css": "text/css", ".svg": "image/svg+xml", ".png": "image/png", ".woff2": "font/woff2", ".json": "application/json" };
const server = http.createServer((req, res) => {
  const u = decodeURIComponent((req.url || "/").split("?")[0]);
  const fp0 = u.startsWith("/_campaign/") ? path.join(HERE, u.slice("/_campaign/".length)) : path.join(DIST, u);
  let fp = fp0;
  if (fs.existsSync(fp) && fs.statSync(fp).isDirectory()) fp = path.join(fp, "index.html");
  if (!fs.existsSync(fp)) { res.writeHead(404); res.end(); return; }
  res.writeHead(200, { "content-type": MIME[path.extname(fp)] || "application/octet-stream" });
  fs.createReadStream(fp).pipe(res);
});
await new Promise((r) => server.listen(0, "127.0.0.1", r));
const BASE = `http://127.0.0.1:${server.address().port}`;
const browser = await chromium.launch();

// 1. Screenshots of three site templates (sample data), A4 width, top part.
const shots = {};
for (const t of ["clean", "field", "executive"]) {
  const p = await browser.newPage({ viewport: { width: 794, height: 1123 }, deviceScaleFactor: 2 });
  await p.goto(`${BASE}/cv-preview/${t}.html?photo=none`, { waitUntil: "load" });
  await p.waitForTimeout(600);
  // A post must not show anything that looks like contact details, even fake ones: mask the sample phone/email.
  await p.evaluate(() => {
    const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    for (let n = w.nextNode(); n; n = w.nextNode()) {
      n.nodeValue = n.nodeValue
        .replace(/[\w.+-]+@[\w-]+\.[\w.]+/g, "••••••")
        .replace(/(?:\+?972[\s-]?|0)5\d[\s-]?\d{3}[\s-]?\d{4}|05\d-?\d{7}/g, "•••-•••••••");
    }
  });
  const f = path.join(OUT, `tpl-${t}.png`);
  // Only the document itself: the standalone page adds a sample note and an action bar above it.
  await p.locator(".page").first().screenshot({ path: f });
  shots[t] = f;
  await p.close();
}
// Serve the screenshots through the campaign route (copy next to the html).
for (const t of Object.keys(shots)) fs.copyFileSync(path.join(OUT, `tpl-${t}.png`), path.join(HERE, `tpl-${t}.png`));

// 2. Feed card.
{
  const p = await browser.newPage({ viewport: { width: 1080, height: 1350 }, deviceScaleFactor: 1 });
  await p.goto(`${BASE}/_campaign/card.html`, { waitUntil: "load" });
  await p.evaluate(() => document.fonts.ready);
  await p.screenshot({ path: path.join(OUT, "cv-card-1080x1350.png") });
  await p.close();
}

// 3. Reel: deterministic frames, then ffmpeg.
{
  const FPS = 30, SECONDS = 15;
  const frames = path.join(OUT, "frames");
  fs.rmSync(frames, { recursive: true, force: true });
  fs.mkdirSync(frames);
  const p = await browser.newPage({ viewport: { width: 1080, height: 1920 }, deviceScaleFactor: 1 });
  await p.goto(`${BASE}/_campaign/reel.html`, { waitUntil: "load" });
  await p.evaluate(() => document.fonts.ready);
  for (let i = 0; i < FPS * SECONDS; i++) {
    await p.evaluate((t) => window.setTime(t), i / FPS);
    await p.screenshot({ path: path.join(frames, `f${String(i).padStart(4, "0")}.png`) });
  }
  await p.close();
  execFileSync(FFMPEG, ["-y", "-loglevel", "error", "-framerate", String(FPS), "-i", path.join(frames, "f%04d.png"),
    "-c:v", "libx264", "-pix_fmt", "yuv420p", "-crf", "20", "-movflags", "+faststart", path.join(OUT, "cv-reel-1080x1920.mp4")]);
  // A few stills for checking the captions on a phone-size view.
  for (const s of [1, 5, 9, 13]) fs.copyFileSync(path.join(frames, `f${String(s * FPS).padStart(4, "0")}.png`), path.join(OUT, `reel-still-${s}s.png`));
  fs.rmSync(frames, { recursive: true, force: true });
}
for (const t of Object.keys(shots)) fs.rmSync(path.join(HERE, `tpl-${t}.png`), { force: true });
await browser.close();
server.close();
console.log("done");
