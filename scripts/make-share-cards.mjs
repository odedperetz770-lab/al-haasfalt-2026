// Builds the share-card gallery (one 1200x630 card per service) as a single HTML file.
// Stage 3.9 (22.12.2026): Full-bleed cinematic Nano Banana background photo filling 100% of the card,
// dark-olive RTL gradient scrim for >= 7:1 text contrast, olive pill, and bottom road bar with al-haasfalt.com.
// Usage: node --experimental-strip-types scripts/make-share-cards.mjs <out.html>
import fs from "node:fs";
import { SHARE_CARDS } from "../src/data/share-cards.ts";

const out = process.argv[2] ?? "share-cards.html";
const font = fs.readFileSync(new URL("../public/fonts/cv/Heebo-hebrew.woff2", import.meta.url)).toString("base64");
const latin = fs.readFileSync(new URL("../public/fonts/cv/Heebo-latin.woff2", import.meta.url)).toString("base64");
const seen = new Set();
const only = process.env.ONLY ? process.env.ONLY.split(",") : null;
const cards = Object.values(SHARE_CARDS).filter((c) => !seen.has(c.slug) && seen.add(c.slug) && (!only || only.includes(c.slug)));
const esc = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;");

// Map each art category to a cinematic Nano Banana fallback photo if a per-slug photo isn't present yet.
const ART_FALLBACK_PHOTO = {
  cv: "cv-polish.jpg",
  interview: "cv-polish.jpg",
  map: "database.jpg",
  match: "lectures.jpg",
  calc: "database.jpg",
  checklist: "before-you-sign.jpg",
  contract: "before-you-sign.jpg",
  court: "small-claim-filing.jpg",
  driver: "driver-shield.jpg",
  letter: "doc-nda.jpg",
  plane: "flight-compensation.jpg",
  phone: "small-claim-filing.jpg",
  tools: "small-claim-filing.jpg",
  timing: "right-timing.jpg",
};

const bgDataUri = (card) => {
  const candidates = [
    `${card.slug}.jpg`,
    `${card.slug}.png`,
    ART_FALLBACK_PHOTO[card.art] || "database.jpg",
  ];
  for (const name of candidates) {
    const f = new URL(`./share-photos/${name}`, import.meta.url);
    if (fs.existsSync(f)) {
      const mime = name.endsWith(".png") ? "image/png" : "image/jpeg";
      return `data:${mime};base64,${fs.readFileSync(f).toString("base64")}`;
    }
  }
  return "";
};

const html = `<!doctype html><html lang="he" dir="rtl"><head><meta charset="utf-8"><style>
@font-face{font-family:H;src:url(data:font/woff2;base64,${font}) format("woff2");font-weight:100 900;unicode-range:U+0590-05FF,U+200C-2010,U+20AA,U+25CC,U+FB1D-FB4F}
@font-face{font-family:H;src:url(data:font/woff2;base64,${latin}) format("woff2");font-weight:100 900}
*{box-sizing:border-box}
body{margin:0;background:#1c2212;font-family:H,sans-serif}
.card{width:1200px;height:630px;position:relative;overflow:hidden;background:#2B331B;margin-bottom:20px;color:#FFFFFF}
.bg{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;object-position:center}
.scrim{position:absolute;inset:0;background:linear-gradient(270deg,rgba(26,33,17,0.92) 0%,rgba(26,33,17,0.74) 50%,rgba(26,33,17,0.22) 100%)}
.road{position:absolute;left:0;right:0;bottom:0;height:88px;background:rgba(28,34,18,0.96);border-top:3px solid #5B6B3A}
.road::after{content:"";position:absolute;left:48px;right:330px;top:40px;height:6px;background:repeating-linear-gradient(90deg,#C5CEB0 0 54px,transparent 54px 92px);border-radius:4px;opacity:0.75}
.brand{position:absolute;top:42px;right:60px;display:flex;align-items:center;gap:12px;font-weight:900;font-size:30px;color:#EEF0E6;text-shadow:0 2px 10px rgba(0,0,0,0.45)}
.brand svg{width:40px;height:40px}
.text{position:absolute;top:128px;right:60px;width:690px}
h1{margin:0;font-size:62px;line-height:1.08;font-weight:900;letter-spacing:-0.8px;color:#FFFFFF;text-shadow:0 3px 14px rgba(0,0,0,0.45)}
.sub{margin-top:18px;font-size:31px;font-weight:700;color:#EEF0E6;line-height:1.3;text-shadow:0 2px 8px rgba(0,0,0,0.4)}
.pill{display:inline-block;margin-top:26px;padding:12px 28px;border-radius:999px;background:#5B6B3A;border:2px solid #EEF0E6;color:#FFFFFF;font-weight:900;font-size:27px;box-shadow:0 6px 18px rgba(0,0,0,0.3)}
.url{position:absolute;bottom:26px;right:60px;color:#EEF0E6;font-weight:800;font-size:25px;direction:ltr;letter-spacing:0.3px}
</style></head><body>
${cards.map((c) => {
  const bg = bgDataUri(c);
  return `<div class="card" id="card-${c.slug}">
${bg ? `<img class="bg" src="${bg}" alt="">` : ""}
<div class="scrim"></div>
<div class="brand"><svg viewBox="0 0 40 40"><path d="M6 32 L20 8 L34 32" fill="none" stroke="#C5CEB0" stroke-width="5" stroke-linejoin="round" stroke-linecap="round"/></svg>על האספלט</div>
<div class="text"><h1>${esc(c.headline)}</h1><div class="sub">${esc(c.sub)}</div><div class="pill">מתחילים עכשיו ←</div></div>
<div class="road"></div><div class="url">al-haasfalt.com</div>
</div>`;
}).join("\n")}
</body></html>`;
fs.writeFileSync(out, html);
console.log(cards.map((c) => c.slug).join(","));
