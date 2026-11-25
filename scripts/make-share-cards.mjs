// Builds the share-card gallery (one 1200x630 card per service) as a single HTML file.
// Screenshot each #card-<slug> to public/og/<slug>.png (done with Playwright).
// Usage: node --experimental-strip-types scripts/make-share-cards.mjs <out.html>
import fs from "node:fs";
import { SHARE_CARDS } from "../src/data/share-cards.ts";
import { svg } from "./share-art.mjs";

const out = process.argv[2] ?? "share-cards.html";
const font = fs.readFileSync(new URL("../public/fonts/cv/Heebo-hebrew.woff2", import.meta.url)).toString("base64");
const latin = fs.readFileSync(new URL("../public/fonts/cv/Heebo-latin.woff2", import.meta.url)).toString("base64");
const seen = new Set();
const only = process.env.ONLY ? process.env.ONLY.split(",") : null;
const cards = Object.values(SHARE_CARDS).filter((c) => !seen.has(c.slug) && seen.add(c.slug) && (!only || only.includes(c.slug)));
const esc = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;");
// FLUX photo for the circle when one exists (scripts/make-share-photos.mjs), else the drawn icon.
const photo = (slug) => {
  const f = new URL(`./share-photos/${slug}.jpg`, import.meta.url);
  return fs.existsSync(f) ? `<img src="data:image/jpeg;base64,${fs.readFileSync(f).toString("base64")}" alt="">` : null;
};

const html = `<!doctype html><html lang="he" dir="rtl"><head><meta charset="utf-8"><style>
@font-face{font-family:H;src:url(data:font/woff2;base64,${font}) format("woff2");font-weight:100 900;unicode-range:U+0590-05FF,U+200C-2010,U+20AA,U+25CC,U+FB1D-FB4F}
@font-face{font-family:H;src:url(data:font/woff2;base64,${latin}) format("woff2");font-weight:100 900}
body{margin:0;background:#ccc;font-family:H,sans-serif}
.card{width:1200px;height:630px;position:relative;overflow:hidden;background:#FBF7F1;margin-bottom:20px;color:#2E2118}
.card::before{content:"";position:absolute;inset:0;background:radial-gradient(circle at 85% 20%,#F7EFEA 0,transparent 45%)}
.road{position:absolute;left:0;right:0;bottom:0;height:120px;background:#2E2118}
.road::after{content:"";position:absolute;left:40px;right:340px;top:56px;height:8px;background:repeating-linear-gradient(90deg,#B9A48E 0 60px,transparent 60px 100px);border-radius:4px}
.brand{position:absolute;top:48px;right:64px;display:flex;align-items:center;gap:14px;font-weight:900;font-size:34px}
.brand svg{width:44px;height:44px}
.art{position:absolute;top:58px;left:70px;width:400px;height:400px;border-radius:50%;background:#F3EBDD;overflow:hidden;display:flex;align-items:center;justify-content:center}.art svg{width:330px;height:330px}.art img{width:100%;height:100%;object-fit:cover}.art.photo{border:10px solid #fff;box-shadow:0 10px 30px rgba(46,33,24,.18)}
.text{position:absolute;top:130px;right:64px;width:640px}
h1{margin:0;font-size:66px;line-height:1.08;font-weight:900;letter-spacing:-1px}
.sub{margin-top:20px;font-size:34px;font-weight:700;color:#54453A}
.pill{display:inline-block;margin-top:24px;padding:10px 26px;border-radius:999px;background:#6E3226;color:#fff;font-weight:900;font-size:30px}
.url{position:absolute;bottom:42px;right:64px;color:#fff;font-weight:700;font-size:26px;direction:ltr}
</style></head><body>
${cards.map((c) => `<div class="card" id="card-${c.slug}">
<div class="brand"><svg viewBox="0 0 40 40"><path d="M6 32 L20 8 L34 32" fill="none" stroke="#6E3226" stroke-width="5" stroke-linejoin="round" stroke-linecap="round"/></svg>על האספלט</div>
<div class="text"><h1>${esc(c.headline)}</h1><div class="sub">${esc(c.sub)}</div><div class="pill">מתחילים עכשיו ←</div></div>
${photo(c.slug) ? `<div class="art photo">${photo(c.slug)}</div>` : `<div class="art">${svg(c.art)}</div>`}
<div class="road"></div><div class="url">al-haasfalt.com</div>
</div>`).join("\n")}
</body></html>`;
fs.writeFileSync(out, html);
console.log(cards.map((c) => c.slug).join(","));
