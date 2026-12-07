// Usage: node scripts/contrast-audit.mjs [--json out.json] <path> [<path>...]   (reads from SHOT_BASE or http://127.0.0.1:4321)
// Mobile (390px) audit of every visible text node: computed font-size and WCAG contrast vs effective background.
// Reports elements under 17px (body text rule) and contrast below AA (4.5:1; 3:1 for large text).
import { chromium } from "@playwright/test";
import { existsSync, writeFileSync } from "node:fs";

const args = process.argv.slice(2);
let jsonOut = null;
const paths = [];
for (let i = 0; i < args.length; i++) {
  if (args[i] === "--json") jsonOut = args[++i];
  else paths.push(args[i]);
}
const base = process.env.SHOT_BASE || "http://127.0.0.1:4321";
const minPx = Number(process.env.MIN_PX || 17);
const exe = [
  "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe",
  "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe",
].find((p) => existsSync(p));
const browser = await chromium.launch(exe ? { executablePath: exe } : {});
const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, locale: "he-IL", serviceWorkers: "block" });

const evalFn = (minPx) => {
  const parse = (c) => {
    const m = c.match(/rgba?\(([^)]+)\)/);
    if (!m) return null;
    const p = m[1].split(/[ ,\/]+/).filter(Boolean).map(Number);
    return { r: p[0], g: p[1], b: p[2], a: p[3] === undefined ? 1 : p[3] };
  };
  const over = (top, bot) => ({
    r: top.r * top.a + bot.r * (1 - top.a),
    g: top.g * top.a + bot.g * (1 - top.a),
    b: top.b * top.a + bot.b * (1 - top.a),
    a: 1,
  });
  const lum = ({ r, g, b }) => {
    const f = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); };
    return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
  };
  const ratio = (a, b) => { const l1 = lum(a), l2 = lum(b); return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05); };
  const bgOf = (el) => {
    let layers = [];
    for (let e = el; e; e = e.parentElement) {
      const cs = getComputedStyle(e);
      if (cs.backgroundImage && cs.backgroundImage !== "none") return { unknown: true };
      const c = parse(cs.backgroundColor);
      if (c && c.a > 0) { layers.push(c); if (c.a >= 1) break; }
    }
    let bg = { r: 252, g: 252, b: 250, a: 1 };
    for (let i = layers.length - 1; i >= 0; i--) bg = over(layers[i], bg);
    return bg;
  };
  const out = [];
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  const seen = new Set();
  while (walker.nextNode()) {
    const n = walker.currentNode;
    if (!n.nodeValue.trim()) continue;
    const el = n.parentElement;
    if (!el || seen.has(el)) continue;
    if (el.closest("script,style,noscript,svg,[hidden],[aria-hidden='true'],template")) continue;
    const cs = getComputedStyle(el);
    if (cs.display === "none" || cs.visibility === "hidden" || Number(cs.opacity) === 0) continue;
    const r = el.getBoundingClientRect();
    if (r.width < 2 || r.height < 2) continue;
    // Skip text clipped off-screen/under hidden panels (offsetParent null covers display:none ancestors).
    if (el.offsetParent === null && cs.position !== "fixed") continue;
    seen.add(el);
    const size = parseFloat(cs.fontSize);
    const weight = Number(cs.fontWeight) || 400;
    const fg0 = parse(cs.color);
    const bg = bgOf(el);
    let cr = null;
    if (!bg.unknown && fg0) { const fg = fg0.a < 1 ? over(fg0, bg) : fg0; cr = ratio(fg, bg); }
    const large = size >= 24 || (size >= 18.66 && weight >= 700);
    const need = large ? 3 : 4.5;
    const label = (el.id ? "#" + el.id : "") + "." + [...el.classList].slice(0, 4).join(".");
    out.push({
      tag: el.tagName.toLowerCase(), cls: label, size: Math.round(size * 10) / 10, cr: cr === null ? null : Math.round(cr * 100) / 100,
      smallText: size < minPx, lowContrast: cr !== null && cr < need, color: cs.color,
      text: n.nodeValue.trim().slice(0, 40),
    });
  }
  return out;
};

const report = {};
for (const p of paths) {
  const page = await ctx.newPage();
  try {
    await page.goto(base + p, { waitUntil: "load", timeout: 120000 });
    await page.waitForTimeout(800);
    const rows = await page.evaluate(evalFn, minPx);
    report[p] = rows;
    const small = rows.filter((r) => r.smallText).length;
    const low = rows.filter((r) => r.lowContrast).length;
    console.log(`${p}  nodes=${rows.length} under${minPx}px=${small} lowContrast=${low}`);
  } catch (e) {
    console.log(`${p}  ERROR ${e.message.split("\n")[0]}`);
  }
  await page.close();
}
if (jsonOut) writeFileSync(jsonOut, JSON.stringify(report));
await browser.close();
