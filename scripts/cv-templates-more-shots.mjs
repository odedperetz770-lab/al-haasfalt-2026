import fs from 'node:fs';
import path from 'node:path';
import { chromium } from 'playwright-core';

// Six new CV designs on the site: each /cv-preview/<id>.html at 390 and 1280, the gallery
// /templates/cv/ at both widths, and the new cards in the gallery at 390 (the preview card).
// Usage: node scripts/cv-templates-more-shots.mjs <base-url> <out-dir>
const base = (process.argv[2] || 'http://localhost:4391').replace(/\/$/, '');
const out = path.resolve(process.argv[3] || 'docs/design/cv-templates-more/site');
fs.mkdirSync(out, { recursive: true });
const ids = ['agency', 'scorecard', 'atelier', 'care', 'route', 'rail'];
const report = [];
const browser = await chromium.launch({ channel: 'chrome', headless: true });
for (const w of [390, 1280]) {
  const ctx = await browser.newContext({ viewport: { width: w, height: w < 768 ? 844 : 900 }, locale: 'he-IL' });
  for (const id of ids) {
    const page = await ctx.newPage();
    const errors = [];
    page.on('pageerror', (e) => errors.push(String(e)));
    const res = await page.goto(`${base}/cv-preview/${id}.html`, { waitUntil: 'networkidle' });
    await page.waitForSelector('html[data-fit]');
    const info = await page.evaluate(() => ({ fit: document.documentElement.dataset.fit, hscroll: document.documentElement.scrollWidth > innerWidth + 1 }));
    await page.screenshot({ path: path.join(out, `preview-${id}-${w}.png`), fullPage: true });
    report.push({ url: `/cv-preview/${id}`, width: w, status: res?.status(), ...info, errors });
    await page.close();
  }
  const page = await ctx.newPage();
  // astro dev (trailingSlash: always) 404s /cv-preview/<id>; the live site serves it. Point the thumbnails at the .html file.
  await page.route(/\/cv-preview\/[a-z]+$/, (r) => r.continue({ url: r.request().url() + '.html' }));
  const res = await page.goto(`${base}/templates/cv/`, { waitUntil: 'networkidle' });
  const hscroll = await page.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1);
  const cards = page.locator('.cvg-card');
  const n = await cards.count();
  for (const id of ids) {
    const card = page.locator(`.cvg-card:has(a[data-pv="${id}"])`).first();
    await card.scrollIntoViewIfNeeded();
    await page.waitForTimeout(700);
    await card.screenshot({ path: path.join(out, `card-${id}-${w}.png`) });
  }
  report.push({ url: '/templates/cv/', width: w, status: res?.status(), cards: n, hscroll });
  await ctx.close();
}
await browser.close();
fs.writeFileSync(path.join(out, 'report.json'), JSON.stringify(report, null, 2));
console.table(report.map((r) => ({ ...r, errors: (r.errors || []).length })));
