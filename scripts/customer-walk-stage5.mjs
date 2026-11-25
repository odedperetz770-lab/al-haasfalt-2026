// Customer walk for the pages changed in stage 5 (command 12.11), at 390 and 1280, as a visitor.
// Per page: JS errors, visible "{{fact" / "TODO" / literal "[" leftovers, buttons/controls under 44px,
// English-only placeholder/aria-label/title on a Hebrew page, and a full-page screenshot.
// It fills nothing and submits nothing. Usage: node scripts/customer-walk-stage5.mjs <base> <out-dir> <path>...
import fs from 'node:fs';
import { chromium } from 'playwright-core';
const [base, out, ...paths] = process.argv.slice(2);
fs.mkdirSync(out, { recursive: true });
const browser = await chromium.launch({ channel: 'chrome', headless: true });
const report = {};
for (const p of paths) {
  report[p] = {};
  for (const w of [390, 1280]) {
    const ctx = await browser.newContext({ viewport: { width: w, height: w < 768 ? 844 : 900 }, locale: 'he-IL' });
    const page = await ctx.newPage();
    const errors = [];
    page.on('pageerror', (e) => errors.push(String(e).slice(0, 160)));
    const res = await page.goto(base + p, { waitUntil: 'networkidle' }).catch((e) => (errors.push('goto ' + e.message), null));
    await page.waitForTimeout(700);
    const c = page.locator('#cookie-consent-banner button').last();
    if (await c.isVisible().catch(() => false)) await c.click().catch(() => {});
    const r = await page.evaluate(() => {
      const main = document.querySelector('main') || document.body;
      const txt = main.innerText;
      const small = [];
      main.querySelectorAll('button, a[href], [role="button"], summary, select, input[type="submit"]').forEach((el) => {
        const b = el.getBoundingClientRect(); const st = getComputedStyle(el);
        if (!b.width || !b.height || st.visibility === 'hidden' || st.display === 'none') return;
        if (el.tagName === 'A' && st.display === 'inline') return; // running-text link
        if (b.height < 44) small.push(`${(el.textContent || el.getAttribute('aria-label') || '').replace(/\s+/g, ' ').trim().slice(0, 30)}:${Math.round(b.height)}`);
      });
      const enAttr = [];
      document.querySelectorAll('[placeholder],[aria-label],[title]').forEach((el) => {
        for (const a of ['placeholder', 'aria-label', 'title']) { const v = el.getAttribute(a); if (v && /^[A-Za-z][A-Za-z\s'’.,!?-]{3,}$/.test(v) && !/^(GoReady|LinkedIn|Facebook|WhatsApp|PDF|CV|B2B|MATCH)/i.test(v)) enAttr.push(`${a}=${v}`); }
      });
      return {
        h1: [...document.querySelectorAll('h1')].map((h) => h.textContent.trim().slice(0, 60)),
        fact: /\{\{fact/.test(txt), todo: /TODO/.test(txt),
        bracket: (txt.match(/\[[^\]\n]{0,25}/g) || []).filter((s) => !/^\[\s?\]/.test(s)).slice(0, 3),
        pending: (txt.match(/\(הנתון בבדיקה\)/g) || []).length,
        small: small.slice(0, 8), enAttr: [...new Set(enAttr)].slice(0, 5),
      };
    });
    // Scroll through so on-scroll reveal sections render before the full-page screenshot.
    await page.evaluate(async () => { for (let y = 0; y < document.body.scrollHeight; y += 500) { window.scrollTo(0, y); await new Promise((r) => setTimeout(r, 60)); } window.scrollTo(0, 0); });
    await page.waitForTimeout(400);
    const tag = p.replace(/^\/|\/$/g, '').replace(/[\/?=&]/g, '_') || 'home';
    await page.screenshot({ path: `${out}/${tag}-${w}.png`, fullPage: true }).catch(() => page.screenshot({ path: `${out}/${tag}-${w}.png` }));
    report[p][w] = { status: res?.status(), url: page.url().replace(base, ''), errors, ...r };
    await ctx.close();
  }
}
await browser.close();
fs.writeFileSync(`${out}/walk-report.json`, JSON.stringify(report, null, 1));
console.log(JSON.stringify(report, null, 1));
