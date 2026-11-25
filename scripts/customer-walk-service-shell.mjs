import fs from 'node:fs';
import path from 'node:path';
import { chromium } from 'playwright-core';

// Customer walk for every service page that uses ServiceStartShell (stage 4, 12.11).
// Per page, at 390 and 1280, as a visitor: opening screen -> "start" -> flow -> extras.
// It fills nothing and submits nothing (no service request, no email, no payment).
// Per page it records:
// - JS errors.
// - The h1 on the opening screen, and that only the opening screen shows before "start".
// - That "start" opens the flow, and that the site header is hidden on a phone.
// - Visible buttons, links and fields shorter than 44px in the opening screen, the bar and the flow.
// - Hebrew letters in the visible text, placeholder, aria-label and title of an Arabic page.
// - Accordion summaries and their heights.
// Usage: node scripts/customer-walk-service-shell.mjs <base-url> <out-dir> <path> [path...]
const base = (process.argv[2] || 'http://localhost:8799').replace(/\/$/, '');
const out = path.resolve(process.argv[3] || 'docs/design/stage4-2026-11-12/rollout');
const paths = process.argv.slice(4);
fs.mkdirSync(out, { recursive: true });

async function small(page, scopes) {
  return page.evaluate((scopes) => {
    const res = [];
    const seen = new Set();
    for (const sel of scopes) {
      document.querySelectorAll(sel).forEach((root) => {
        root.querySelectorAll('button, a[href], [role="button"], input[type="submit"], input[type="button"], summary, select, input[type="text"], input[type="email"], input[type="tel"], textarea').forEach((el) => {
          if (seen.has(el)) return; seen.add(el);
          const r = el.getBoundingClientRect();
          const st = getComputedStyle(el);
          if (r.width === 0 || r.height === 0 || st.visibility === 'hidden' || st.display === 'none' || el.closest('[hidden]')) return;
          if (el.tagName === 'A' && st.display === 'inline' && !el.className.match(/btn|rounded|px-|py-/)) return;
          if (r.height < 44) res.push({ text: (el.textContent || el.getAttribute('aria-label') || el.getAttribute('placeholder') || el.name || '').replace(/\s+/g, ' ').trim().slice(0, 40), id: el.id || null, h: Math.round(r.height) });
        });
      });
    }
    return res.slice(0, 15);
  }, scopes);
}

const report = {};
const browser = await chromium.launch({ channel: 'chrome', headless: true });
for (const p of paths) {
  const tag = p.replace(/^\/|\/$/g, '').replace(/\//g, '_');
  report[p] = {};
  for (const w of [390, 1280]) {
    const ctx = await browser.newContext({ viewport: { width: w, height: w < 768 ? 844 : 900 }, locale: p.startsWith('/ar/') ? 'ar' : 'he-IL' });
    const page = await ctx.newPage();
    const errors = [];
    page.on('pageerror', (e) => errors.push(String(e).slice(0, 200)));
    const r = (report[p][w] = { errors });
    await page.goto(base + p, { waitUntil: 'networkidle' }).catch((e) => errors.push('goto: ' + e.message));
    await page.waitForTimeout(800);
    const consent = page.locator('#cookie-consent-banner button').last();
    if (await consent.isVisible().catch(() => false)) await consent.click().catch(() => {});
    if (!(await page.locator('[data-svc-shell]').count())) { r.noShell = true; await ctx.close(); continue; }
    r.intro = await page.evaluate(() => {
      const s = document.querySelector('[data-svc-shell]');
      const vis = (sel) => { const e = s.querySelector(sel); return !!e && getComputedStyle(e).display !== 'none'; };
      return { state: s.dataset.state, h1: s.querySelector('h1')?.textContent.trim(), flowVisible: vis('[data-svc-flow]'), extrasVisible: vis('[data-svc-extras]'), h1Count: document.querySelectorAll('h1').length };
    });
    r.introSmall = await small(page, ['[data-svc-intro]']);
    await page.screenshot({ path: path.join(out, `${tag}-intro-${w}.png`) });
    await page.locator('[data-svc-start]').click().catch((e) => errors.push('start: ' + e.message));
    await page.waitForTimeout(700);
    r.started = await page.evaluate(() => {
      const s = document.querySelector('[data-svc-shell]');
      const flow = s.querySelector('[data-svc-flow]');
      return {
        state: s.dataset.state,
        focusClass: document.documentElement.classList.contains('svc-focus'),
        headerVisible: !!document.querySelector('#main-site-header')?.offsetParent,
        flowHeight: Math.round(flow.getBoundingClientRect().height),
        activeIsBack: document.activeElement?.hasAttribute('data-svc-back') || false,
        summaries: [...s.querySelectorAll('.svc-acc > summary')].map((e) => ({ t: e.textContent.trim(), h: Math.round(e.getBoundingClientRect().height) })),
      };
    });
    r.flowSmall = await small(page, ['[data-svc-bar]', '[data-svc-flow]']);
    if (p.startsWith('/ar/')) {
      r.hebrew = await page.evaluate(() => {
        const he = /[א-ת]/;
        const s = document.querySelector('[data-svc-shell]');
        const hits = [];
        const walker = document.createTreeWalker(s, NodeFilter.SHOW_TEXT);
        while (walker.nextNode()) {
          const n = walker.currentNode; const el = n.parentElement;
          if (!el || !el.offsetParent || !he.test(n.textContent)) continue;
          hits.push(n.textContent.trim().slice(0, 50));
        }
        s.querySelectorAll('[placeholder], [aria-label], [title]').forEach((el) => {
          if (!el.offsetParent && el.tagName !== 'INPUT') return;
          for (const a of ['placeholder', 'aria-label', 'title']) { const v = el.getAttribute(a); if (v && he.test(v)) hits.push(`${a}: ${v.slice(0, 40)}`); }
        });
        return [...new Set(hits)].slice(0, 20);
      });
    }
    await page.screenshot({ path: path.join(out, `${tag}-started-${w}.png`) });
    const ex = page.locator('[data-svc-extras]');
    if (await ex.count()) { await ex.scrollIntoViewIfNeeded().catch(() => {}); await page.waitForTimeout(300); await page.screenshot({ path: path.join(out, `${tag}-extras-${w}.png`) }); }
    // Back to the opening screen with the bar button.
    await page.locator('[data-svc-back]').click().catch((e) => errors.push('back: ' + e.message));
    await page.waitForTimeout(600);
    r.afterBack = await page.evaluate(() => document.querySelector('[data-svc-shell]').dataset.state);
    await ctx.close();
  }
}
await browser.close();
fs.writeFileSync(path.join(out, 'report.json'), JSON.stringify(report, null, 2));
// Short summary: one line per page and width.
for (const [p, ws] of Object.entries(report)) {
  for (const [w, r] of Object.entries(ws)) {
    if (r.noShell) { console.log(`${p} ${w}: NO SHELL`); continue; }
    const issues = [];
    if (r.errors.length) issues.push(`errors=${r.errors.length}`);
    if (r.intro?.state !== 'intro' || r.intro?.flowVisible) issues.push('intro-not-clean');
    if (r.started?.state !== 'started' || !r.started?.flowHeight) issues.push('flow-not-open');
    if (w === '390' && r.started?.headerVisible) issues.push('header-visible-on-phone');
    if (r.introSmall?.length) issues.push(`introSmall=${r.introSmall.length}`);
    if (r.flowSmall?.length) issues.push(`flowSmall=${r.flowSmall.length}`);
    if (r.hebrew?.length) issues.push(`hebrew=${r.hebrew.length}`);
    if (r.afterBack !== 'intro') issues.push('back-failed');
    console.log(`${p} ${w}: ${issues.length ? issues.join(' ') : 'OK'} | h1="${r.intro?.h1}" | acc=${r.started?.summaries?.length}`);
  }
}
