// Home v2 visual evidence (19.12.2026). Run with the local worker up (bash /tmp/wd-start.sh):
//   CHROME=/usr/bin/google-chrome node tests/design-v2/shoot.mjs
// Writes screenshots, a mobile video and checks.json into tests/design-v2/.
import { chromium } from "../e2e/harness.mjs";
import { mkdirSync, writeFileSync, readdirSync, renameSync, rmSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const OUT = dirname(fileURLToPath(import.meta.url));
const BASE = process.env.BASE || "http://127.0.0.1:8797";
const only = process.argv[2] || "all";
mkdirSync(OUT, { recursive: true });
const browser = await chromium.launch({ executablePath: process.env.CHROME || "/usr/bin/google-chrome", args: ["--no-sandbox"] });
const results = {};
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function page(vp, opts = {}) {
  const ctx = await browser.newContext({ viewport: vp, locale: "he-IL", deviceScaleFactor: 1, hasTouch: vp.width < 800, isMobile: vp.width < 800, ...opts });
  await ctx.addInitScript(() => { try { localStorage.setItem("cookie-consent", JSON.stringify({ necessary: true })); } catch {} });
  const p = await ctx.newPage();
  const errors = [];
  p.on("console", (m) => { if (m.type() === "error") errors.push(m.text().slice(0, 200)); });
  p.on("pageerror", (e) => errors.push("pageerror: " + e.message.slice(0, 200)));
  return { ctx, p, errors };
}

async function settle(p) {
  await p.evaluate(async () => {
    // Trigger lazy images and the scroll reveal, then come back up.
    for (let y = 0; y < document.body.scrollHeight; y += 400) { window.scrollTo({ top: y, behavior: "instant" }); await new Promise((r) => setTimeout(r, 120)); }
    document.querySelectorAll("img[loading=lazy]").forEach((i) => { if (i.offsetParent) i.loading = "eager"; });
    await Promise.all([...document.images].filter((i) => i.offsetParent && !i.complete).map((i) => new Promise((r) => { i.onload = i.onerror = r; setTimeout(r, 4000); })));
    window.scrollTo({ top: 0, behavior: "instant" });
    document.querySelectorAll(".hv-reveal").forEach((el) => el.classList.add("is-in"));
    document.querySelectorAll("#cookie-consent-banner").forEach((el) => el.remove());
  });
  await sleep(700);
}

async function hideCookie(p) {
  await p.addStyleTag({ content: "#cookie-consent-banner,#cookie-banner{display:none!important}" }).catch(() => {});
}

// Click by coordinates, like a person (Playwright's click may scroll the page first, which would hide a real jump).
async function clickAt(p, sel) {
  const b = await p.locator(sel).first().boundingBox();
  await p.mouse.click(b.x + b.width / 2, b.y + b.height / 2);
}

const VPS = { m: { width: 390, height: 844 }, d: { width: 1280, height: 900 } };

if (only === "all" || only === "shots") {
  for (const [k, vp] of Object.entries(VPS)) {
    for (const world of ["field", "legal"]) {
      const { ctx, p, errors } = await page(vp);
      await ctx.addInitScript((w) => { try { localStorage.setItem("ah-world", w); } catch {} }, world);
      await p.goto(BASE + "/", { waitUntil: "networkidle" });
      await hideCookie(p);
      await settle(p);
      await p.screenshot({ path: join(OUT, `${k}-${world}-top.png`) });
      await p.screenshot({ path: join(OUT, `${k}-${world}-full.jpg`), fullPage: true, type: "jpeg", quality: 78 });
      // second slide
      await p.evaluate((w) => { window.scrollTo({ top: 0, behavior: "instant" }); document.querySelector(`[data-world-only="${w}"] [data-hv-dot="1"]`).click(); }, world);
      await sleep(900);
      await p.screenshot({ path: join(OUT, `${k}-${world}-slide2.png`) });
      if (world === "field") {
        await p.evaluate(() => document.querySelector("[data-hv-menu-btn]").click());
        await sleep(700);
        await p.screenshot({ path: join(OUT, `${k}-menu-open.png`) });
      }
      results[`${k}-${world}-errors`] = errors;
      await ctx.close();
    }
  }
}

if (only === "all" || only === "checks") {
  // Horizontal scroll, touch targets, switch behaviour, persistence, autoplay, pause, reduced motion.
  for (const w of [360, 390, 768, 1280]) {
    for (const world of ["field", "legal"]) {
      const { ctx, p, errors } = await page({ width: w, height: 860 });
      await ctx.addInitScript((wd) => { try { localStorage.setItem("ah-world", wd); } catch {} }, world);
      await p.goto(BASE + "/", { waitUntil: "networkidle" });
      await settle(p);
      const r = await p.evaluate(() => {
        const sw = document.documentElement.scrollWidth, cw = document.documentElement.clientWidth;
        const small = [];
        document.querySelectorAll(".hv-header a, .hv-header button, .hv a, .hv button").forEach((el) => {
          const b = el.getBoundingClientRect();
          if (!b.width || !b.height) return;
          if (el.closest(".hv-menu") && !el.closest(".hv-menu.is-open")) return;
          if (b.height < 44 || b.width < 44) small.push(`${el.className || el.tagName}:${Math.round(b.width)}x${Math.round(b.height)}:${(el.textContent || "").trim().slice(0, 24)}`);
        });
        const clipped = [];
        document.querySelectorAll(".hv-slide.is-active .hv-slide__plate").forEach((pl) => {
          if (!pl.offsetParent) return;
          const tr = pl.closest(".hv-slider__track").getBoundingClientRect();
          pl.querySelectorAll(".hv-slide__title,.hv-slide__line,.hv-btn").forEach((t) => {
            const b = t.getBoundingClientRect();
            if (b.bottom > tr.bottom - 60 || b.right > tr.right + 1 || b.left < tr.left - 1) clipped.push((t.textContent || "").trim().slice(0, 30));
          });
        });
        return { overflowX: sw > cw, sw, cw, small, clipped, h1: document.querySelectorAll("h1").length };
      });
      // Check every slide of the visible slider for clipping.
      const slideClips = [];
      const n = await p.locator(`[data-world-only="${world}"] [data-hv-dot]`).count();
      for (let i = 0; i < n; i++) {
        await p.evaluate(([wd, idx]) => document.querySelector(`[data-world-only="${wd}"] [data-hv-dot="${idx}"]`).click(), [world, i]);
        await sleep(800);
        const c = await p.evaluate(() => {
          const out = [];
          const s = [...document.querySelectorAll(".hv-slide.is-active")].find((x) => x.offsetParent);
          const tr = s.closest(".hv-slider__track").getBoundingClientRect();
          const ctrl = s.closest(".hv-slider").querySelector(".hv-slider__controls").getBoundingClientRect();
          s.querySelectorAll(".hv-slide__title,.hv-slide__line,.hv-btn").forEach((t) => {
            const b = t.getBoundingClientRect();
            const overlapCtrl = b.bottom > ctrl.top && b.top < ctrl.bottom && b.left < ctrl.right && b.right > ctrl.left;
            if (b.bottom > tr.bottom || b.right > tr.right + 1 || b.left < tr.left - 1 || overlapCtrl) out.push((t.textContent || "").trim().slice(0, 30));
          });
          return out;
        });
        if (c.length) slideClips.push({ slide: i, c });
      }
      results[`w${w}-${world}`] = { ...r, slideClips, errors };
      await ctx.close();
    }
  }

  // Switch, persistence across pages, scroll position, slider autoplay and pause.
  {
    const { ctx, p, errors } = await page(VPS.d);
    await p.goto(BASE + "/", { waitUntil: "networkidle" });
    const before = await p.evaluate(() => document.documentElement.dataset.world);
    await p.evaluate(() => window.scrollTo(0, 900));
    await sleep(300);
    const y0 = await p.evaluate(() => scrollY);
    await clickAt(p, '[data-world-btn="legal"]');
    await sleep(500);
    const afterLegal = await p.evaluate(() => ({
      world: document.documentElement.dataset.world,
      y: scrollY,
      visibleSlider: [...document.querySelectorAll("[data-hv-slider]")].filter((s) => s.offsetParent).map((s) => s.dataset.worldOnly),
      fieldVisible: [...document.querySelectorAll('[data-world-only="field"]')].some((e) => e.offsetParent),
      firstStory: [...document.querySelectorAll(".hv-story-lead")].find((e) => e.offsetParent)?.getAttribute("href"),
      accent: getComputedStyle(document.documentElement).getPropertyValue("--hv-accent").trim(),
      saved: localStorage.getItem("ah-world"),
    }));
    await p.goto(BASE + "/services/", { waitUntil: "domcontentloaded" });
    const onServices = await p.evaluate(() => document.documentElement.dataset.world);
    await p.goto(BASE + "/", { waitUntil: "networkidle" });
    const backHome = await p.evaluate(() => ({ world: document.documentElement.dataset.world, pressed: document.querySelector('[data-world-btn="legal"]').getAttribute("aria-pressed") }));
    await p.evaluate(() => window.scrollTo(0, 900));
    await sleep(200);
    await clickAt(p, '[data-world-btn="field"]');
    await sleep(500);
    const backField = await p.evaluate(() => ({
      world: document.documentElement.dataset.world,
      y: scrollY,
      legalVisible: [...document.querySelectorAll('[data-world-only="legal"]')].some((e) => e.offsetParent),
      accent: getComputedStyle(document.documentElement).getPropertyValue("--hv-accent").trim(),
    }));
    // autoplay
    await p.evaluate(() => window.scrollTo(0, 0));
    await p.mouse.move(5, 880);
    const idx = () => p.evaluate(() => [...document.querySelectorAll("[data-hv-slider]")].find((s) => s.offsetParent).querySelectorAll("[data-hv-slide]").length && [...[...document.querySelectorAll("[data-hv-slider]")].find((s) => s.offsetParent).querySelectorAll("[data-hv-slide]")].findIndex((s) => s.classList.contains("is-active")));
    const i0 = await idx();
    await sleep(5600);
    const i1 = await idx();
    // hover pause
    await p.hover('[data-world-only="field"] .hv-slider__track');
    await sleep(6000);
    const i2 = await idx();
    await p.mouse.move(5, 880);
    await sleep(5600);
    const i3 = await idx();
    // manual next/prev
    await p.click('[data-world-only="field"] [data-hv-next]');
    await sleep(200);
    const i4 = await idx();
    await p.click('[data-world-only="field"] [data-hv-prev]');
    await sleep(200);
    const i5 = await idx();
    // menu open/close: second click and outside click and Escape
    await p.click("[data-hv-menu-btn]"); await sleep(350);
    const m1 = await p.evaluate(() => document.querySelector("[data-hv-menu]").classList.contains("is-open"));
    await p.click("[data-hv-menu-btn]"); await sleep(350);
    const m2 = await p.evaluate(() => document.querySelector("[data-hv-menu]").classList.contains("is-open"));
    await p.click("[data-hv-menu-btn]"); await sleep(350);
    await p.mouse.click(640, 700); await sleep(350);
    const m3 = await p.evaluate(() => document.querySelector("[data-hv-menu]").classList.contains("is-open"));
    await p.click("[data-hv-menu-btn]"); await sleep(350);
    await p.keyboard.press("Escape"); await sleep(350);
    const m4 = await p.evaluate(() => document.querySelector("[data-hv-menu]").classList.contains("is-open"));
    // hover styles on a card (desktop)
    await p.evaluate(() => document.querySelectorAll(".hv-reveal").forEach((e) => e.classList.add("is-in")));
    const card = p.locator('[data-world-only="field"] .hv-top-card').first();
    await card.scrollIntoViewIfNeeded();
    await sleep(300);
    const t0 = await card.evaluate((e) => getComputedStyle(e).transform);
    await card.hover(); await sleep(400);
    const hov = await card.evaluate((e) => ({ t: getComputedStyle(e).transform, s: getComputedStyle(e).boxShadow, dur: getComputedStyle(e).transitionDuration }));
    await p.screenshot({ path: join(OUT, "d-card-hover.png"), clip: await card.evaluate((e) => { const b = e.getBoundingClientRect(); return { x: Math.max(0, b.x - 30), y: Math.max(0, b.y - 30), width: b.width + 60, height: b.height + 60 }; }) });
    const box = await card.boundingBox();
    await p.mouse.move(box.x + 20, box.y + 20);
    await p.mouse.down();
    await sleep(60);
    const pressed = await card.evaluate((e) => getComputedStyle(e).transform);
    await p.mouse.up();
    results.behaviour = { before, y0, afterLegal, onServices, backHome, backField, autoplay: { i0, i1, hoverStart: i1, afterHover6s: i2, afterLeave: i3, next: i4, prev: i5 }, menu: { open: m1, secondClickClosed: !m2, outsideClosed: !m3, escClosed: !m4 }, hover: { t0, ...hov, pressed }, errors };
    await ctx.close();
  }
  // Mobile: no sticky hover after tap.
  {
    const { ctx, p } = await page(VPS.m);
    await p.goto(BASE + "/", { waitUntil: "networkidle" });
    await p.evaluate(() => document.querySelectorAll(".hv-reveal").forEach((e) => e.classList.add("is-in")));
    const card = p.locator('[data-world-only="field"] .hv-top-card').first();
    await card.scrollIntoViewIfNeeded();
    const href = await card.getAttribute("href");
    await Promise.all([p.waitForURL((u) => new URL(u).pathname !== "/", { timeout: 15000 }).catch(() => {}), card.tap()]);
    const landed = new URL(p.url()).pathname;
    await p.goto(BASE + "/", { waitUntil: "networkidle" });
    await p.evaluate(() => document.querySelectorAll(".hv-reveal").forEach((e) => e.classList.add("is-in")));
    const t = await p.locator('[data-world-only="field"] .hv-top-card').first().evaluate((e) => getComputedStyle(e).transform);
    // touch pause: hold slider
    results.mobile = { cardHref: href, landed, transformAfterTap: t, hoverMediaMatches: await p.evaluate(() => matchMedia("(hover: hover) and (pointer: fine)").matches) };
    await ctx.close();
  }
  // Reduced motion: no autoplay, no reveal hiding.
  {
    const { ctx, p } = await page(VPS.m, { reducedMotion: "reduce" });
    await p.goto(BASE + "/", { waitUntil: "networkidle" });
    await sleep(6000);
    results.reducedMotion = await p.evaluate(() => {
      const s = [...document.querySelectorAll("[data-hv-slider]")].find((x) => x.offsetParent);
      return {
        activeIndex: [...s.querySelectorAll("[data-hv-slide]")].findIndex((x) => x.classList.contains("is-active")),
        playing: s.classList.contains("is-playing"),
        hvJs: document.documentElement.classList.contains("hv-js"),
        slideTransition: getComputedStyle(s.querySelector("[data-hv-slide]")).transitionDuration,
      };
    });
    await ctx.close();
  }
  // Every card link goes to a page that answers 200.
  {
    const { ctx, p } = await page(VPS.d);
    await p.goto(BASE + "/", { waitUntil: "domcontentloaded" });
    const hrefs = await p.evaluate(() => [...new Set([...document.querySelectorAll(".hv a[href^='/'], .hv-header a[href^='/']")].map((a) => a.getAttribute("href")))]);
    const bad = [];
    for (const h of hrefs) {
      const r = await ctx.request.get(BASE + h, { maxRedirects: 5 });
      if (r.status() >= 400) bad.push(`${h} ${r.status()}`);
    }
    results.links = { count: hrefs.length, bad };
    await ctx.close();
  }
}

if (only === "all" || only === "inner") {
  for (const [name, path] of [["services", "/services/"], ["small-claim", "/services/small-claim-filing/"], ["blog-post", "/blog/field-sales-employment-contract-clauses/"], ["shetach", "/shetach/"], ["legal", "/legal/"]]) {
    const { ctx, p, errors } = await page(VPS.m);
    await p.goto(BASE + path, { waitUntil: "networkidle" });
    await hideCookie(p);
    await sleep(800);
    await p.screenshot({ path: join(OUT, `inner-${name}-390.png`) });
    results[`inner-${name}-errors`] = errors;
    await ctx.close();
  }
}

if (only === "all" || only === "video") {
  const vdir = join(OUT, "_video");
  rmSync(vdir, { recursive: true, force: true });
  const ctx = await browser.newContext({ viewport: VPS.m, deviceScaleFactor: 2, hasTouch: true, isMobile: true, locale: "he-IL", recordVideo: { dir: vdir, size: { width: 390, height: 844 } } });
  await ctx.addInitScript(() => { try { localStorage.setItem("ah-world", "field"); } catch {} });
  const p = await ctx.newPage();
  await p.goto(BASE + "/", { waitUntil: "networkidle" });
  await hideCookie(p);
  await sleep(6500); // slider moves by itself
  await p.tap('[data-world-btn="legal"]');
  await sleep(2500);
  await p.evaluate(() => window.scrollBy({ top: 700, behavior: "smooth" }));
  await sleep(1800);
  await p.evaluate(() => window.scrollTo({ top: 0, behavior: "smooth" }));
  await sleep(1200);
  await p.tap('[data-world-only="legal"] [data-hv-next]');
  await sleep(1500);
  await p.tap('[data-world-btn="field"]');
  await sleep(2200);
  await p.tap("[data-hv-menu-btn]");
  await sleep(1800);
  await p.tap("[data-hv-menu-btn]");
  await sleep(1000);
  // a button press (slide CTA) - hold so the 1px press shows, then follow it
  const btn = p.locator('[data-world-only="field"] .hv-slide.is-active .hv-btn');
  const b = await btn.boundingBox();
  await p.mouse.move(b.x + b.width / 2, b.y + b.height / 2);
  await p.mouse.down(); await sleep(350); await p.mouse.up();
  await sleep(2500);
  await ctx.close();
  const f = readdirSync(vdir).find((x) => x.endsWith(".webm"));
  if (f) renameSync(join(vdir, f), join(OUT, "mobile-demo.webm"));
  rmSync(vdir, { recursive: true, force: true });
}

await browser.close();
writeFileSync(join(OUT, `checks-${only}.json`), JSON.stringify(results, null, 2));
console.log(JSON.stringify(results, null, 2).slice(0, 6000));
