import fs from 'node:fs';
import path from 'node:path';
import { chromium } from 'playwright-core';

// X3 stage 2: nothing is wired into pages, so this only checks that the live site didn't change.
// Usage: node scripts/x3-stage2-screenshots.mjs <base-url> <out-dir>
// Saves a viewport screenshot per page and width, plus page errors and console errors.
const base = (process.argv[2] || 'https://al-haasfalt.com').replace(/\/$/, '');
const out = path.resolve(process.argv[3] || 'docs/design/x3-stage-2/live');
fs.mkdirSync(out, { recursive: true });

const pages = [
  { name: 'home', url: '/' },
  { name: 'documents', url: '/documents/' },
  { name: 'small-claim', url: '/services/small-claim-filing/' },
];
const widths = [390, 1280];
const report = [];

const browser = await chromium.launch({ channel: 'chrome', headless: true });
for (const w of widths) {
  for (const p of pages) {
    const ctx = await browser.newContext({ viewport: { width: w, height: w < 768 ? 844 : 900 }, locale: 'he-IL' });
    const page = await ctx.newPage();
    const errors = [];
    page.on('pageerror', (e) => errors.push(String(e)));
    page.on('console', (m) => { if (m.type() === 'error') errors.push('console: ' + m.text()); });
    const res = await page.goto(base + p.url, { waitUntil: 'networkidle' });
    await page.waitForTimeout(500);
    const file = `${p.name}-${w}.png`;
    await page.screenshot({ path: path.join(out, file) });
    report.push({ page: p.name, width: w, status: res?.status(), file, errors });
    await ctx.close();
  }
}
await browser.close();
fs.writeFileSync(path.join(out, 'report.json'), JSON.stringify({ base, report }, null, 2));
console.log(JSON.stringify(report, null, 1));
