import { chromium } from 'playwright-core';
const base = process.argv[2] || 'https://al-haasfalt.com';
const out = process.argv[3] || 'docs/design/stage3-2026-11-12/before';
const b = await chromium.launch({ channel: 'chrome', headless: true });
const ctx = await b.newContext({ viewport: { width: 1280, height: 900 }, locale: 'he-IL' });
const p = await ctx.newPage();
await p.goto(base + '/services/cv-custom/?mode=scratch', { waitUntil: 'networkidle' });
await p.waitForTimeout(1500);
await p.locator('input[name="lang"][value="en"]').check({ force: true });
await p.waitForTimeout(2500);
await p.locator('#cv-template-picker').scrollIntoViewIfNeeded();
await p.waitForTimeout(1500);
await p.locator('#cv-template-picker').screenshot({ path: out + '/picker-en-1280.png' });
const info = await p.evaluate(() => ({
  langRadios: [...document.querySelectorAll('input[name="lang"]')].map(i => i.value + (i.checked ? '*' : '')),
  pickerPressed: [...document.querySelectorAll('.cvp-lang')].map(b => b.dataset.lang + ':' + b.getAttribute('aria-pressed')),
  iframes: [...document.querySelectorAll('#cv-template-picker .cv-thumb iframe')].slice(0, 4).map(f => { const r = f.getBoundingClientRect(); const box = f.parentElement.getBoundingClientRect(); return { pv: f.dataset.pv, src: f.getAttribute('src'), left: Math.round(r.left - box.left), w: Math.round(r.width), h1: f.contentDocument?.querySelector('h1')?.textContent }; }),
  docDir: document.documentElement.dir, formDir: document.getElementById('cv-unified-form')?.dir,
}));
console.log(JSON.stringify(info, null, 1));
await p.locator('input[name="lang"][value="ar"]').check({ force: true });
await p.waitForTimeout(1500);
console.log(JSON.stringify(await p.evaluate(() => ({ langRadios: [...document.querySelectorAll('input[name="lang"]')].map(i => i.value + (i.checked ? '*' : '')), pickerPressed: [...document.querySelectorAll('.cvp-lang')].map(b => b.dataset.lang + ':' + b.getAttribute('aria-pressed')) }))));
await b.close();
