// Renders the ADDITIONAL campaign variants locally (the original assets in ../out stay as they are):
//   card-v2-<theme>-1080x1350.png and reel-v2-<theme>-1080x1920.mp4 for theme = original | proposed.
// Same text, scenes and sample data as ../card.html and ../reel.html; only the colours (theme) and the safe-zone layout differ.
// Template images: the site's own /cv-preview templates, sample person, contact details masked (same as ../render-assets.mjs).
// Usage: node marketing/cv-campaign/variants/render-variants.mjs <dist> <outDir> <ffmpegPath>
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import http from "node:http";
import { execFileSync } from "node:child_process";
import { createRequire } from "node:module";
const require = createRequire("C:/Users/USER/al-haasfalt/package.json");
const { chromium } = require("playwright-core");

const [DIST, OUT, FFMPEG] = process.argv.slice(2);
fs.mkdirSync(OUT, { recursive: true });
const HERE = path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, "$1"));
const TPL = fs.mkdtempSync(path.join(os.tmpdir(), "cv-tpl-"));
const MIME = { ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".css": "text/css", ".svg": "image/svg+xml", ".png": "image/png", ".woff2": "font/woff2", ".json": "application/json" };
const server = http.createServer((req, res) => {
  const u = decodeURIComponent((req.url || "/").split("?")[0]);
  let fp;
  if (u.startsWith("/_campaign/tpl-")) fp = path.join(TPL, u.slice("/_campaign/".length));
  else if (u.startsWith("/_campaign/variants/")) fp = path.join(HERE, u.slice("/_campaign/variants/".length));
  else fp = path.join(DIST, u);
  if (fs.existsSync(fp) && fs.statSync(fp).isDirectory()) fp = path.join(fp, "index.html");
  if (!fs.existsSync(fp)) { res.writeHead(404); res.end(); return; }
  res.writeHead(200, { "content-type": MIME[path.extname(fp)] || "application/octet-stream" });
  fs.createReadStream(fp).pipe(res);
});
await new Promise((r) => server.listen(0, "127.0.0.1", r));
const BASE = `http://127.0.0.1:${server.address().port}`;
const browser = await chromium.launch();

for (const t of ["clean", "field", "executive"]) {
  const p = await browser.newPage({ viewport: { width: 794, height: 1123 }, deviceScaleFactor: 2 });
  await p.goto(`${BASE}/cv-preview/${t}.html?photo=none`, { waitUntil: "load" });
  await p.waitForTimeout(600);
  await p.evaluate(() => {
    const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    for (let n = w.nextNode(); n; n = w.nextNode()) {
      n.nodeValue = n.nodeValue
        .replace(/[\w.+-]+@[\w-]+\.[\w.]+/g, "••••••")
        .replace(/(?:\+?972[\s-]?|0)5\d[\s-]?\d{3}[\s-]?\d{4}|05\d-?\d{7}/g, "•••-•••••••");
    }
  });
  await p.locator(".page").first().screenshot({ path: path.join(TPL, `tpl-${t}.png`) });
  await p.close();
}

const FPS = 30, SECONDS = 15;
for (const theme of ["original", "proposed"]) {
  {
    const p = await browser.newPage({ viewport: { width: 1080, height: 1350 } });
    await p.goto(`${BASE}/_campaign/variants/card-v2.html?theme=${theme}`, { waitUntil: "load" });
    await p.evaluate(() => document.fonts.ready);
    await p.screenshot({ path: path.join(OUT, `card-v2-${theme}-1080x1350.png`) });
    await p.close();
  }
  const frames = path.join(OUT, `frames-${theme}`);
  fs.rmSync(frames, { recursive: true, force: true });
  fs.mkdirSync(frames);
  const p = await browser.newPage({ viewport: { width: 1080, height: 1920 } });
  await p.goto(`${BASE}/_campaign/variants/reel-v2.html?theme=${theme}`, { waitUntil: "load" });
  await p.evaluate(() => document.fonts.ready);
  for (let i = 0; i < FPS * SECONDS; i++) {
    await p.evaluate((t) => window.setTime(t), i / FPS);
    await p.screenshot({ path: path.join(frames, `f${String(i).padStart(4, "0")}.png`) });
  }
  await p.close();
  execFileSync(FFMPEG, ["-y", "-loglevel", "error", "-framerate", String(FPS), "-i", path.join(frames, "f%04d.png"),
    "-c:v", "libx264", "-pix_fmt", "yuv420p", "-crf", "20", "-movflags", "+faststart", path.join(OUT, `reel-v2-${theme}-1080x1920.mp4`)]);
  for (const s of [0, 1, 5, 9, 13]) fs.copyFileSync(path.join(frames, `f${String(s * FPS).padStart(4, "0")}.png`), path.join(OUT, `reel-v2-${theme}-still-${s}s.png`));
  fs.rmSync(frames, { recursive: true, force: true });
}
await browser.close();
server.close();
fs.rmSync(TPL, { recursive: true, force: true });
console.log("done");
