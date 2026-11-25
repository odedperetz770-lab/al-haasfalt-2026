import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { chromium } from 'playwright-core';

// X4 stage 10: the revision panel (local samples from x4-stage10-panel-samples.ts) at 390 / 1280,
// and on the live site the documents pages load and fake tokens are refused. No order, no money.
// Usage: node scripts/x4-stage10-screenshots.mjs <base-url> <local-dir> <live-out-dir>
const base = (process.argv[2] || 'https://al-haasfalt.com').replace(/\/$/, '');
const localDir = path.resolve(process.argv[3] || 'docs/design/x4-stage-10/local');
const out = path.resolve(process.argv[4] || 'docs/design/x4-stage-10/live');
fs.mkdirSync(out, { recursive: true });
const report = { local: [], pages: [], api: {} };
const fake = 'a'.repeat(64);

const browser = await chromium.launch({ channel: 'chrome', headless: true });
for (const w of [390, 1280]) {
  const ctx = await browser.newContext({ viewport: { width: w, height: w < 768 ? 844 : 900 }, locale: 'he-IL' });
  for (const name of ['open', 'pending', 'exhausted']) {
    const page = await ctx.newPage();
    const errors = [];
    page.on('pageerror', (e) => errors.push(String(e)));
    await page.goto(pathToFileURL(path.join(localDir, `${name}.html`)).href, { waitUntil: 'load' });
    await page.waitForTimeout(300);
    const panel = page.locator('.rv-panel').first();
    await panel.scrollIntoViewIfNeeded();
    const info = await page.evaluate(() => {
      const p = document.querySelector('.rv-panel');
      const btn = p?.querySelector('a.rv-btn');
      return { text: p?.textContent?.replace(/\s+/g, ' ').trim(), btnHeight: btn ? btn.getBoundingClientRect().height : null,
        hScroll: document.documentElement.scrollWidth > window.innerWidth };
    });
    await panel.screenshot({ path: path.join(localDir, `${name}-panel-${w}.png`) });
    await page.screenshot({ path: path.join(localDir, `${name}-${w}.png`) });
    report.local.push({ name, w, ...info, errors });
    await page.close();
  }
  for (const [name, url] of [['documents', '/documents/'], ['articles', '/documents/articles/'], ['proofreading', '/documents/proofreading/']]) {
    const page = await ctx.newPage();
    const errors = [];
    page.on('pageerror', (e) => errors.push(String(e)));
    page.on('console', (m) => { if (m.type() === 'error') errors.push('console: ' + m.text()); });
    const res = await page.goto(base + url, { waitUntil: 'networkidle' });
    const hScroll = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
    await page.screenshot({ path: path.join(out, `${name}-${w}.png`) });
    report.pages.push({ name, w, status: res?.status(), hScroll, errors });
    await page.close();
  }
  await ctx.close();
}
await browser.close();
for (const [k, u] of [['viewFake', `/documents/view/${fake}`], ['viewReviseFake', `/documents/view/${fake}/revise`], ['reviseFake', `/revise/${fake}`]]) {
  report.api[k] = (await fetch(base + u, { redirect: 'manual' })).status;
}
report.api.viewReviseFakePost = (await fetch(`${base}/documents/view/${fake}/revise`, { method: 'POST', body: new FormData() })).status;
fs.writeFileSync(path.join(out, 'report.json'), JSON.stringify(report, null, 2));
console.log(JSON.stringify(report, null, 1));
