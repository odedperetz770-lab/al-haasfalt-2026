// Measures the REAL rendered text boxes of reel-v2 in every frame (after the font loads, during motion and cross-fades).
// Safe band: y 269..1248, x >= 65; right reserve x <= 920 is a working assumption for the TikTok/Reels button column
// (not a platform compliance check). Prints, per theme, the worst box per element and any frame that leaves the band.
// Usage: node marketing/cv-campaign/variants/measure-safe.mjs <dist> [margin=12]
import fs from "node:fs";
import path from "node:path";
import http from "node:http";
import { createRequire } from "node:module";
const require = createRequire("C:/Users/USER/al-haasfalt/package.json");
const { chromium } = require("playwright-core");
const [DIST, MARGIN = "12"] = process.argv.slice(2);
const M = Number(MARGIN);
const HERE = path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, "$1"));
const server = http.createServer((req, res) => {
  const u = decodeURIComponent((req.url || "/").split("?")[0]);
  let fp = u.startsWith("/_campaign/variants/") ? path.join(HERE, u.slice("/_campaign/variants/".length)) : path.join(DIST, u);
  if (!fs.existsSync(fp) || fs.statSync(fp).isDirectory()) { res.writeHead(404); res.end(); return; }
  res.writeHead(200, { "content-type": fp.endsWith(".html") ? "text/html; charset=utf-8" : fp.endsWith(".woff2") ? "font/woff2" : "application/octet-stream" });
  fs.createReadStream(fp).pipe(res);
});
await new Promise((r) => server.listen(0, "127.0.0.1", r));
const BASE = `http://127.0.0.1:${server.address().port}`;
const b = await chromium.launch();
const SAFE = { top: 269, bottom: 1248, left: 65, right: 920 };
const out = {};
for (const theme of ["original", "proposed"]) {
  const p = await b.newPage({ viewport: { width: 1080, height: 1920 } });
  await p.goto(`${BASE}/_campaign/variants/reel-v2.html?theme=${theme}`, { waitUntil: "load" });
  await p.evaluate(() => document.fonts.ready);
  const fontOk = await p.evaluate(() => document.fonts.check('800 50px Heebo', "אבג"));
  const worst = {}; const bad = [];
  for (let i = 0; i < 450; i++) {
    const t = i / 30;
    const boxes = await p.evaluate((t) => {
      window.setTime(t);
      const r = [];
      for (const sc of document.querySelectorAll(".scene")) {
        if (parseFloat(sc.style.opacity || "0") < 0.02) continue;
        for (const el of sc.querySelectorAll(".brand,h1,.sub,.cap,.end-url,.end-note")) {
          // Text extent (Range), plus the caption's own background box, which carries the text.
          const rg = document.createRange(); rg.selectNodeContents(el); const tr = rg.getBoundingClientRect();
          const bx = el.getBoundingClientRect();
          const box = el.classList.contains("cap") ? bx : tr;
          r.push({ id: `${sc.id} ${el.tagName.toLowerCase()}${el.className ? "." + el.className : ""}`, top: box.top, bottom: box.bottom, left: box.left, right: box.right, lines: Math.round(tr.height / parseFloat(getComputedStyle(el).lineHeight)) });
        }
      }
      return r;
    }, t);
    for (const x of boxes) {
      const w = (worst[x.id] ??= { top: 1e9, bottom: -1, left: 1e9, right: -1, lines: 0 });
      w.top = Math.min(w.top, x.top); w.bottom = Math.max(w.bottom, x.bottom); w.left = Math.min(w.left, x.left); w.right = Math.max(w.right, x.right); w.lines = Math.max(w.lines, x.lines);
      if (x.top < SAFE.top + M || x.bottom > SAFE.bottom - M || x.left < SAFE.left || x.right > SAFE.right) bad.push({ t: t.toFixed(2), ...x });
    }
  }
  for (const w of Object.values(worst)) for (const k of ["top", "bottom", "left", "right"]) w[k] = Math.round(w[k]);
  out[theme] = { fontOk, worst, framesOutsideBand: bad.length, firstBad: bad.slice(0, 3) };
  await p.close();
}
await b.close(); server.close();
console.log(JSON.stringify({ safe: SAFE, margin: M, ...out }, null, 1));
