#!/usr/bin/env node
// Home v2 field/legal switch really filters (Oded, 19.12.2026).
// "שטח" → zero visible legal cards/links and no visible "אספלט ליגל" heading; "ליגל" → the reverse.
// The choice is kept after navigating to another page and back.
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

console.log(`field hrefs ${hrefs.field.size}, legal hrefs ${hrefs.legal.size}`);
await run(390, 844, SHOTS ? new Set() : null);
await run(1280, 900, SHOTS ? new Set() : null);
if (failures) { console.error(`${failures} check(s) failed`); process.exit(1); }
console.log("all checks passed");
