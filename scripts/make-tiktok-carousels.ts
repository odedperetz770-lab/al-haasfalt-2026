/**
 * Renders the TikTok photo carousels (src/lib/marketing/social-queue.ts, buildTikTokRound) to
 * public/social/tiktok/<slug>-<n>.jpg, 1080x1920, in the share-card palette (scripts/make-share-cards.mjs).
 * Also writes docs/marketing/tiktok-round.json. Nothing is posted.
 * Run: node --experimental-strip-types --no-warnings scripts/make-tiktok-carousels.ts [YYYY-MM-DD]
 */
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { chromium } from "playwright-core";
import sharp from "sharp";
import { TIKTOK_UI, TRIAL_LABEL, buildTikTokRound, type CarouselSlide } from "../src/lib/marketing/social-queue.ts";

const root = new URL("..", import.meta.url);
const start = process.argv[2] ?? new Date().toISOString().slice(0, 10);
const round = buildTikTokRound(start);
const outDir = new URL("public/social/tiktok/", root);
mkdirSync(outDir, { recursive: true });

const font = (f: string) => `data:font/woff2;base64,${Buffer.from(readFileSync(new URL(`public/fonts/heebo/${f}`, root))).toString("base64")}`;
const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const cardData = (slug: string) => `data:image/jpeg;base64,${Buffer.from(readFileSync(new URL(`public/og/${slug}.jpg`, root))).toString("base64")}`;

// Share-card palette: cream #FBF7F1, ink #2E2118, brick #6E3226, brown #54453A, sand #F3EBDD, taupe #B9A48E.
const css = `
@font-face{font-family:H;src:url(${font("heebo-hebrew.woff2")}) format("woff2");font-weight:100 900;unicode-range:U+0590-05FF,U+200C-2010,U+20AA,U+25CC,U+FB1D-FB4F}
@font-face{font-family:H;src:url(${font("heebo-latin.woff2")}) format("woff2");font-weight:100 900}
body{margin:0;background:#ddd}
.s{width:1080px;height:1920px;position:relative;overflow:hidden;background:#FBF7F1;color:#2E2118;font-family:H,sans-serif;direction:rtl;margin-bottom:20px}
.brand{position:absolute;top:150px;right:90px;display:flex;align-items:center;gap:18px;font-weight:900;font-size:50px}
.brand svg{width:64px;height:64px}
.count{position:absolute;top:166px;left:90px;font-size:36px;font-weight:700;color:#54453A;direction:ltr}
/* Right padding keeps text clear of TikTok's side buttons; the bottom stays clear of the caption. */
.main{position:absolute;top:280px;bottom:620px;right:180px;left:90px;display:flex;flex-direction:column;justify-content:center;gap:40px}
.card{width:810px;height:426px;border-radius:28px;overflow:hidden;box-shadow:0 16px 40px rgba(46,33,24,.18);border:10px solid #fff;align-self:flex-start}
.card img{width:100%;height:100%;display:block}
.kicker{font-size:46px;font-weight:800;color:#6E3226}
h1{margin:0;font-size:96px;line-height:1.1;font-weight:900;letter-spacing:-1px}
.gives{font-size:54px;font-weight:700;color:#54453A;line-height:1.25}
.body{font-size:68px;font-weight:800;line-height:1.3}
.link{font-weight:900;direction:ltr;text-align:left;background:#F3EBDD;border-radius:24px;padding:34px 40px;line-height:1.3}
.bio{font-size:44px;font-weight:700;color:#54453A}
.foot{position:absolute;bottom:430px;right:180px;left:90px;display:flex;align-items:center;justify-content:space-between}
.price{padding:20px 52px;border-radius:999px;background:#6E3226;color:#fff;font-weight:900;font-size:68px}
.label{padding:16px 40px;border-radius:999px;border:4px solid #6E3226;color:#6E3226;font-weight:900;font-size:46px}
.road{position:absolute;left:0;right:0;bottom:0;height:250px;background:#2E2118}
.road::after{content:"";position:absolute;left:70px;right:470px;top:118px;height:12px;background:repeating-linear-gradient(90deg,#B9A48E 0 90px,transparent 90px 150px);border-radius:6px}
.url{position:absolute;bottom:98px;right:90px;color:#FBF7F1;font-weight:700;font-size:44px;direction:ltr}
`;

function slideHtml(slug: string, s: CarouselSlide, i: number, n: number, gives: string, price: string): string {
  // Every slide: service name, what it gives, the service's own price and "אתר בהרצה" (Oded, 6.11.2026).
  const g = `<div class="gives">${esc(gives)}</div>`;
  const link = s.body.split("/").map((seg) => `<span style="white-space:nowrap">${esc(seg)}</span>`).join("/<wbr>");
  const linkSize = s.body.length > 34 ? 44 : 56;
  const main =
    s.kind === "cover"
      ? `<div class="card"><img src="${cardData(slug)}" alt=""></div><h1>${esc(s.title)}</h1>${g}`
      : s.kind === "what"
        ? `<div class="kicker">${esc(s.sub)}</div><h1>${esc(s.title)}</h1>${s.body === gives ? "" : `<div class="body">${esc(s.body)}</div>`}${g}`
        : `<h1>${esc(s.title)}</h1>${g}<div class="kicker">${esc(s.sub)}</div><div class="link" style="font-size:${linkSize}px">${link}</div><div class="bio">${TIKTOK_UI.bio}</div>`;
  return `<div class="s" id="s-${slug}-${i + 1}">
<div class="brand"><svg viewBox="0 0 40 40"><path d="M6 32 L20 8 L34 32" fill="none" stroke="#6E3226" stroke-width="5" stroke-linejoin="round" stroke-linecap="round"/></svg>על האספלט</div>
<div class="count">${i + 1}/${n}</div>
<div class="main">${main}</div>
<div class="foot">${price ? `<div class="price">${price}</div>` : ""}<div class="label">${TRIAL_LABEL}</div></div>
<div class="road"></div><div class="url">al-haasfalt.com</div></div>`;
}

const html = `<!doctype html><html lang="he" dir="rtl"><head><meta charset="utf-8"><style>${css}</style></head><body>${round
  .map((c) => c.slides.map((s, i) => slideHtml(c.slug, s, i, c.slides.length, c.slides[0].sub, c.price)).join(""))
  .join("")}</body></html>`;

const browser = await chromium.launch({ executablePath: process.env.CHROME || "C:/Program Files/Google/Chrome/Application/chrome.exe" });
const page = await browser.newPage({ viewport: { width: 1080, height: 1920 } });
await page.setContent(html, { waitUntil: "load" });
await page.evaluate(() => document.fonts.ready);
for (const el of await page.$$(".s")) {
  const id = (await el.getAttribute("id"))!.replace(/^s-/, "");
  await sharp(await el.screenshot()).jpeg({ quality: 86, mozjpeg: true }).toFile(new URL(`${id}.jpg`, outDir).pathname.replace(/^\/([A-Z]:)/, "$1"));
}
await browser.close();
writeFileSync(new URL("docs/marketing/tiktok-round.json", root), `${JSON.stringify(round, null, 2)}\n`);
console.log(`${round.length} carousels, ${round.reduce((n, c) => n + c.slides.length, 0)} slides -> public/social/tiktok/`);
