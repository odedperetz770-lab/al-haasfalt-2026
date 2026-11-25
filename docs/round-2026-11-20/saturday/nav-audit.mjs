// Names, links and family colours across: home gallery, moving strip, desktop nav, mobile menu, services hub.
// Also: does any fixed/floating element cover an important action at 390 / 1280. Local work2 dist only.
import fs from "node:fs";
import path from "node:path";
import http from "node:http";
import { createRequire } from "node:module";
const require = createRequire("C:/Users/USER/al-haasfalt/package.json");
const { chromium } = require("playwright-core");
const [DIST, OUT] = process.argv.slice(2);
fs.mkdirSync(OUT, { recursive: true });
const MIME = { ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".css": "text/css", ".svg": "image/svg+xml", ".png": "image/png", ".woff2": "font/woff2", ".json": "application/json", ".webp": "image/webp", ".jpg": "image/jpeg" };
const server = http.createServer((req, res) => {
  const u = decodeURIComponent((req.url || "/").split("?")[0]);
  if (u.startsWith("/api/")) { res.writeHead(404); res.end("{}"); return; }
  let fp = path.join(DIST, u);
  if (fs.existsSync(fp) && fs.statSync(fp).isDirectory()) fp = path.join(fp, "index.html");
  if (!fs.existsSync(fp)) { res.writeHead(404); res.end(); return; }
  res.writeHead(200, { "content-type": MIME[path.extname(fp)] || "application/octet-stream" });
  fs.createReadStream(fp).pipe(res);
});
await new Promise((r) => server.listen(0, "127.0.0.1", r));
const BASE = `http://127.0.0.1:${server.address().port}`;
const exists = (href) => {
  if (!href || !href.startsWith("/")) return null;
  const u = href.split(/[?#]/)[0];
  const fp = path.join(DIST, u);
  return fs.existsSync(fp) && (fs.statSync(fp).isFile() || fs.existsSync(path.join(fp, "index.html")));
};
const browser = await chromium.launch({ channel: "chrome" }).catch(() => chromium.launch());
const report = {};
for (const w of [390, 1280]) {
  const ctx = await browser.newContext({ viewport: { width: w, height: w === 390 ? 844 : 900 } });
  const p = await ctx.newPage();
  await p.goto(BASE + "/", { waitUntil: "networkidle" });
  await p.click("#cookie-consent-dismiss").catch(() => {});
  const home = await p.evaluate(() => {
    const t = (e) => (e?.textContent || "").replace(/\s+/g, " ").trim();
    const gallery = [...document.querySelectorAll(".home-fams a, .home-fams [data-fam] a")].map((a) => ({ text: t(a.querySelector("h3,h2,strong,.fam-title") || a).slice(0, 60), href: a.getAttribute("href"), color: getComputedStyle(a).borderTopColor }));
    const strip = [...document.querySelectorAll("[data-strip-moving] a:not([aria-hidden])")].map((a) => ({ text: t(a).slice(0, 60), href: a.getAttribute("href"), color: getComputedStyle(a.querySelector("span") || a).backgroundColor, border: getComputedStyle(a).borderInlineStartColor || getComputedStyle(a).borderRightColor }));
    const nav = [...document.querySelectorAll("header nav a, header a.desktop-nav-link")].filter((a) => a.offsetParent).map((a) => ({ text: t(a), href: a.getAttribute("href") }));
    // Fixed elements and what they overlap.
    const fixed = [...document.querySelectorAll("body *")].filter((e) => { const s = getComputedStyle(e); return (s.position === "fixed" || s.position === "sticky") && e.offsetParent !== null || (getComputedStyle(e).position === "fixed" && e.getBoundingClientRect().height > 0); })
      .map((e) => { const r = e.getBoundingClientRect(); return { tag: e.tagName, id: e.id, cls: String(e.className).slice(0, 50), aria: e.getAttribute("aria-label"), box: [Math.round(r.left), Math.round(r.top), Math.round(r.width), Math.round(r.height)] }; })
      .filter((f) => f.box[2] > 0 && f.box[3] > 0);
    return { gallery, strip, nav, fixed };
  });
  // Mobile menu contents (open it at 390).
  let mobileMenu = null;
  if (w === 390) {
    const btn = p.locator("button:has-text('תפריט')").first();
    if (await btn.count()) {
      await btn.click(); await p.waitForTimeout(400);
      mobileMenu = await p.evaluate(() => [...document.querySelectorAll("[data-mobile-menu] a, #mobile-menu a, dialog[open] a, [role=dialog] a")].filter((a) => a.offsetParent).map((a) => ({ text: a.textContent.replace(/\s+/g, " ").trim().slice(0, 60), href: a.getAttribute("href") })));
      await p.screenshot({ path: path.join(OUT, `menu-${w}.png`) });
    }
  }
  // Services hub sections.
  await p.goto(BASE + "/services/", { waitUntil: "networkidle" });
  const hub = await p.evaluate(() => [...document.querySelectorAll("main section[id], main [data-pilot-family-section], main h2")].map((e) => ({ tag: e.tagName, id: e.id, text: (e.querySelector?.("h2")?.textContent || e.textContent).replace(/\s+/g, " ").trim().slice(0, 60), color: getComputedStyle(e).borderTopColor })).slice(0, 30));
  const hubLinks = await p.evaluate(() => [...document.querySelectorAll("main a[href^='/'], main a[href^='#']")].slice(0, 80).map((a) => ({ text: a.textContent.replace(/\s+/g, " ").trim().slice(0, 50), href: a.getAttribute("href") })));
  // Covered-action check, fast: walk the page in viewport steps; at each step test the centre of every visible key action.
  const covered = [];
  for (const url of ["/", "/services/"]) {
    await p.goto(BASE + url, { waitUntil: "networkidle" });
    const res = await p.evaluate(async () => {
      const out = new Map();
      const sel = "main a.inline-flex, main button, main [data-pilot-strip] a:not([aria-hidden]), main .home-fams a, main a[href^='/services/'], main a[href^='#']";
      const H = document.documentElement.scrollHeight;
      for (let y = 0; y < H; y += Math.floor(innerHeight * 0.8)) {
        window.scrollTo(0, y); await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
        for (const e of document.querySelectorAll(sel)) {
          const b = e.getBoundingClientRect();
          if (!e.offsetParent || b.width === 0 || b.top < 0 || b.bottom > innerHeight) continue; // only fully visible ones
          const h = document.elementFromPoint(b.left + b.width / 2, b.top + b.height / 2);
          const key = (e.textContent || "").replace(/\s+/g, " ").trim().slice(0, 40) + " | " + e.getAttribute("href");
          if (h && !e.contains(h) && !h.contains(e)) { if (!out.has(key)) out.set(key, h.closest("[id]")?.id || h.tagName + "." + String(h.className).slice(0, 40)); }
          else out.set(key, out.get(key) === undefined ? null : out.get(key) && null);
        }
      }
      // an action counts as blocked only if it was covered at EVERY scroll position where it was fully visible
      return [...out].filter(([, v]) => v).map(([k, v]) => ({ action: k, coveredBy: v }));
    });
    for (const r of res) covered.push({ url, ...r });
  }
  report[w] = { home, mobileMenu, hub, hubLinks, covered };
  await ctx.close();
}
await browser.close(); server.close();
// Link existence
const all = [];
for (const w of [390, 1280]) {
  const r = report[w];
  for (const [k, list] of [["gallery", r.home.gallery], ["strip", r.home.strip], ["nav", r.home.nav], ["mobileMenu", r.mobileMenu || []], ["hubLinks", r.hubLinks]])
    for (const l of list) if (l.href?.startsWith("/") && exists(l.href) === false) all.push({ w, k, ...l });
}
report.brokenLinks = all;
fs.writeFileSync(path.join(OUT, "nav-audit.json"), JSON.stringify(report, null, 2));
console.log("broken:", JSON.stringify(all));
for (const w of [390, 1280]) console.log(w, "covered:", JSON.stringify(report[w].covered));
