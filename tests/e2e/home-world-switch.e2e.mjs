#!/usr/bin/env node
// Home v2 field/legal switch really filters (Oded, 19.12.2026).
// "שטח" → zero visible legal cards/links and no visible "אספלט ליגל" heading; "ליגל" → the reverse.
// The choice is kept after navigating to another page and back.
// Header menus (home menu, desktop "השירותים" dropdown, mobile menu) are filtered the same way (runMenus).
// Usage: BASE=http://127.0.0.1:8797 [SHOTS=tests/pending-2026-12-19] node tests/e2e/home-world-switch.e2e.mjs
import { readFileSync, mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "./harness.mjs";

const root = join(dirname(fileURLToPath(import.meta.url)), "..", "..");
const BASE = (process.env.BASE || "http://127.0.0.1:8797").replace(/\/$/, "");
const SHOTS = process.env.SHOTS ? join(root, process.env.SHOTS) : "";
if (SHOTS) mkdirSync(SHOTS, { recursive: true });

// Hrefs per world, straight from the home data (ALL_SERVICES + SLIDES).
const data = readFileSync(join(root, "src/data/home-v2.ts"), "utf8");
const hrefs = { field: new Set(), legal: new Set() };
for (const m of data.matchAll(/world: "(field|legal)", href: "([^"]+)"/g)) hrefs[m[1]].add(m[2]);
const slidesBlock = data.slice(data.indexOf("export const SLIDES"), data.indexOf("export const ALL_SERVICES"));
const legalAt = slidesBlock.indexOf("legal: [");
for (const m of slidesBlock.matchAll(/href: "([^"]+)"/g)) hrefs[m.index > legalAt ? "legal" : "field"].add(m[1]);
for (const h of hrefs.field) if (hrefs.legal.has(h)) throw new Error(`href in both worlds: ${h}`);
const LABEL = { field: "אספלט שטח", legal: "אספלט ליגל" };

let failures = 0;
const check = (ok, msg) => { console.log(`${ok ? "PASS" : "FAIL"} ${msg}`); if (!ok) failures++; };

async function visibleOf(page, other) {
  return page.evaluate(({ list, label }) => {
    const body = document.querySelector(".hv-body");
    const vis = (el) => el.checkVisibility ? el.checkVisibility() : !!(el.offsetWidth || el.offsetHeight);
    const links = [...body.querySelectorAll("a[href]")]
      .filter((a) => list.includes(new URL(a.href).pathname) && vis(a))
      .map((a) => new URL(a.href).pathname);
    const headings = [...body.querySelectorAll("h2, h3, .hv-h3__sign, a, span")]
      .filter((el) => el.children.length === 0 && el.textContent.trim() === label && vis(el)).length;
    const cards = [...body.querySelectorAll(".hv-card, .hv-slide, [data-hv-slider]")].filter(vis).length;
    return { links, headings, cards, world: document.documentElement.getAttribute("data-world") };
  }, { list: [...hrefs[other]], label: LABEL[other] });
}

async function run(width, height, shots) {
  const browser = await chromium.launch({ executablePath: process.env.CHROME || "/usr/bin/google-chrome" });
  const ctx = await browser.newContext({ viewport: { width, height }, locale: "he-IL" });
  const page = await ctx.newPage();
  await page.goto(`${BASE}/`, { waitUntil: "load" });
  for (const [w, other] of [["field", "legal"], ["legal", "field"], ["field", "legal"]]) {
    await page.click(`[data-world-btn="${w}"]`);
    await page.waitForTimeout(250);
    const r = await visibleOf(page, other);
    check(r.world === w, `${width}: data-world=${w} after clicking ${w}`);
    check(r.links.length === 0, `${width}: ${w} shows zero ${other} links${r.links.length ? ` (got ${r.links.join(", ")})` : ""}`);
    check(r.headings === 0, `${width}: ${w} shows no "${LABEL[other]}" heading/label`);
    check(r.cards > 0, `${width}: ${w} still shows its own cards (${r.cards})`);
    if (shots && !shots.has(w)) {
      shots.add(w);
      await page.evaluate(() => {
        document.querySelectorAll(".hv-reveal").forEach((el) => el.classList.add("is-in"));
        document.querySelectorAll(".hv-body img[loading=lazy]").forEach((img) => { img.loading = "eager"; });
      });
      await page.waitForTimeout(2500);
      await page.evaluate(() => window.scrollTo(0, 0));
      await page.waitForTimeout(1500); // let the reveal fade finish before the full-page shot
      await page.screenshot({ path: join(SHOTS, `toggle-${w}-${width}.png`), fullPage: true });
    }
  }
  // Persistence: choose legal, go to another page, come back.
  await page.click('[data-world-btn="legal"]');
  await page.goto(`${BASE}/about/`, { waitUntil: "domcontentloaded" });
  check((await page.evaluate(() => document.documentElement.getAttribute("data-world"))) === "legal", `${width}: /about/ keeps legal`);
  await page.goto(`${BASE}/`, { waitUntil: "load" });
  const back = await visibleOf(page, "field");
  check(back.world === "legal" && back.links.length === 0 && back.headings === 0, `${width}: back on / still legal, zero field links`);
  check((await page.getAttribute('[data-world-btn="legal"]', "aria-pressed")) === "true", `${width}: ליגל button pressed after return`);
  // And field persists the same way.
  await page.click('[data-world-btn="field"]');
  await page.goto(`${BASE}/blog/`, { waitUntil: "domcontentloaded" });
  await page.goto(`${BASE}/`, { waitUntil: "load" });
  const back2 = await visibleOf(page, "legal");
  check(back2.world === "field" && back2.links.length === 0 && back2.headings === 0, `${width}: back on / still field, zero legal links`);
  await browser.close();
}

// ── Header menus by world (Oded, 19.12.2026) ─────────────────────────────────────────────
// The services menu (home menu, desktop "השירותים" dropdown, mobile menu) lists only the chosen world's services
// plus one small link "לשירותי ליגל" / "לשירותי שטח". Non-service links stay. The footer still lists both worlds.
const areas = readFileSync(join(root, "src/config/site-areas.ts"), "utf8");
const legalPrefixes = [...areas.slice(areas.indexOf("LEGAL_PATH_PREFIXES"), areas.indexOf("] as const")).matchAll(/"([^"]+)"/g)].map((m) => m[1]);
const NEUTRAL = new Set(["/", "/blog", "/about", "/faq", "/ask", "/contact", "/account", "/services", "/accessibility"]);
const SWITCH_LABEL = { field: "לשירותי ליגל", legal: "לשירותי שטח" };

async function menuState(page, sel) {
  return page.evaluate(({ sel, legalPrefixes, neutral }) => {
    const norm = (p) => p.replace(/\/+$/, "") || "/";
    const under = (p, x) => p === x || p.startsWith(`${x}/`) || p.startsWith(`${x}-`) || p.startsWith(`${x}.`);
    const worldOf = (href) => {
      const u = new URL(href, location.href);
      if (u.origin !== location.origin) return null;
      const p = norm(u.pathname);
      if (neutral.includes(p)) return null;
      if (p.startsWith("/documents/proofreading") || p.startsWith("/documents/articles")) return "field";
      return legalPrefixes.some((x) => under(p, x)) ? "legal" : "field";
    };
    // Shown = no ancestor is display:none (links inside a closed accordion fold still count: one tap away).
    const vis = (el) => { for (let n = el; n && n !== document.documentElement; n = n.parentElement) if (getComputedStyle(n).display === "none") return false; return true; };
    const box = document.querySelector(sel);
    const out = { field: [], legal: [], switches: [] };
    for (const a of box.querySelectorAll("a[href]")) {
      if (!vis(a)) continue;
      if (a.hasAttribute("data-world-switch")) { out.switches.push(a.textContent.replace("←", "").trim()); continue; }
      const w = worldOf(a.getAttribute("href"));
      if (w) out[w].push(norm(new URL(a.href).pathname));
    }
    const foot = { field: 0, legal: 0 };
    for (const a of document.querySelectorAll("footer a[href]")) {
      const w = worldOf(a.getAttribute("href"));
      if (w && a.offsetParent !== null) foot[w]++;
    }
    return { ...out, foot, world: document.documentElement.getAttribute("data-world") };
  }, { sel, legalPrefixes, neutral: [...NEUTRAL] });
}

async function openMenu(page, path, width) {
  if (path === "/") { await page.click("[data-hv-menu-btn]"); await page.waitForTimeout(450); return "#hv-menu"; }
  if (width < 1024) {
    await page.click("#mobile-menu-toggle");
    await page.waitForTimeout(400);
    // Open the first fold of this world, so the screenshot shows its services (closed folds still count, see vis).
    await page.evaluate(() => { const d = [...document.querySelectorAll("#mobile-menu details.mm-fold")].find((x) => x.offsetParent !== null); if (d) d.open = true; });
    await page.waitForTimeout(200);
    return "#mobile-menu";
  }
  await page.click("#flagship-services-btn");
  await page.waitForTimeout(400);
  return "#flagship-portal-dropdown";
}

async function runMenus(width, height) {
  const browser = await chromium.launch({ executablePath: process.env.CHROME || "/usr/bin/google-chrome" });
  const ctx = await browser.newContext({ viewport: { width, height }, locale: "he-IL" });
  const page = await ctx.newPage();
  for (const path of ["/", "/blog/"]) {
    for (const [w, other] of [["field", "legal"], ["legal", "field"]]) {
      await page.goto(`${BASE}${path}`, { waitUntil: "load" });
      await page.evaluate((w) => localStorage.setItem("ah-world", w), w);
      await page.reload({ waitUntil: "load" });
      const sel = await openMenu(page, path, width);
      const r = await menuState(page, sel);
      const tag = `${width} ${path} menu ${w}`;
      check(r.world === w, `${tag}: data-world=${w}`);
      check(r[other].length === 0, `${tag}: zero visible ${other} service links${r[other].length ? ` (got ${r[other].join(", ")})` : ""}`);
      check(r[w].length > 0, `${tag}: shows its own services (${r[w].length})`);
      check(r.switches.length === 1 && r.switches[0] === SWITCH_LABEL[w], `${tag}: one switch link "${SWITCH_LABEL[w]}" (got ${JSON.stringify(r.switches)})`);
      check(r.foot.field > 0 && r.foot.legal > 0, `${tag}: footer still lists both worlds (field ${r.foot.field}, legal ${r.foot.legal})`);
      if (SHOTS && path === "/blog/") await page.screenshot({ path: join(SHOTS, `menu-${w}-${width}.png`) });
      if (SHOTS && path === "/") await page.screenshot({ path: join(SHOTS, `menu-${w}-${width}-home.png`) });
    }
  }
  // The switch link: on the home page it swaps the world in place and the open menu now lists the other world.
  await page.goto(`${BASE}/`, { waitUntil: "load" });
  await page.evaluate(() => localStorage.setItem("ah-world", "field"));
  await page.reload({ waitUntil: "load" });
  await openMenu(page, "/", width);
  await page.click('#hv-menu a[data-world-switch="legal"]');
  await page.waitForTimeout(300);
  const sw = await menuState(page, "#hv-menu");
  check(sw.world === "legal" && sw.field.length === 0 && sw.legal.length > 0 && sw.switches[0] === SWITCH_LABEL.legal,
    `${width} home: "לשירותי ליגל" switches to legal in place (menu still open, zero field links)`);
  check((await page.evaluate(() => localStorage.getItem("ah-world"))) === "legal", `${width} home: switch link saved legal`);
  // On an inner page it saves the world and goes to that world's hub.
  await page.goto(`${BASE}/blog/`, { waitUntil: "load" });
  const sel = await openMenu(page, "/blog/", width);
  await Promise.all([page.waitForURL(/\/shetach\/$/), page.click(`${sel} a[data-world-switch="field"]`)]);
  check((await page.evaluate(() => [document.documentElement.getAttribute("data-world"), localStorage.getItem("ah-world")].join())) === "field,field",
    `${width} /blog/: "לשירותי שטח" goes to /shetach/ in field`);
  await browser.close();
}

console.log(`field hrefs ${hrefs.field.size}, legal hrefs ${hrefs.legal.size}`);
await run(390, 844, SHOTS ? new Set() : null);
await run(1280, 900, SHOTS ? new Set() : null);
await runMenus(390, 844);
await runMenus(1280, 900);
if (failures) { console.error(`${failures} check(s) failed`); process.exit(1); }
console.log("all checks passed");
