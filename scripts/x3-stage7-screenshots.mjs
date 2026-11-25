import fs from 'node:fs';
import path from 'node:path';
import { chromium } from 'playwright-core';

// X3 stage 7: home "במה אפשר לעזור?" (documents tile, free-text row, clarify) + the smart assistant (clarify and a direct match).
// Usage: node scripts/x3-stage7-screenshots.mjs <base-url> <out-dir>
const base = (process.argv[2] || 'https://al-haasfalt.com').replace(/\/$/, '');
const out = path.resolve(process.argv[3] || 'docs/design/x3-stage-7/live');
fs.mkdirSync(out, { recursive: true });
const report = [];

const closeCookies = async (page) => {
  const b = page.getByRole('button', { name: 'סגירה', exact: true });
  if (await b.count()) await b.first().click().catch(() => {});
};

const browser = await chromium.launch({ channel: 'chrome', headless: true });
for (const w of [390, 1280]) {
  const ctx = await browser.newContext({ viewport: { width: w, height: w < 768 ? 844 : 900 }, locale: 'he-IL' });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  page.on('console', (m) => { if (m.type() === 'error') errors.push('console: ' + m.text()); });

  // 1) Home: the chooser, then the free-text box with a vague request -> one question with options.
  const res = await page.goto(base + '/', { waitUntil: 'networkidle' });
  await page.waitForTimeout(500);
  await closeCookies(page);
  const chooser = page.locator('.help-chooser');
  await chooser.scrollIntoViewIfNeeded();
  await chooser.locator('.hc-bar').screenshot({ path: path.join(out, `home-chooser-${w}.png`) });
  await page.click('#hc-open-other');
  await page.fill('#hc-other-text', 'צריך מכתב');
  await page.click('#hc-other-submit');
  await page.waitForSelector('#hc-other-clarify a', { timeout: 15000 });
  await page.locator('#hc-other-box').screenshot({ path: path.join(out, `home-clarify-${w}.png`) });
  const home = await page.evaluate(() => ({
    tiles: [...document.querySelectorAll('.hc-card')].map((a) => a.getAttribute('href')),
    options: [...document.querySelectorAll('#hc-other-clarify a')].map((a) => a.getAttribute('href')),
    hScroll: document.documentElement.scrollWidth > window.innerWidth,
  }));

  // 2) The assistant on /documents/: a vague request (clarify) and a precise one (direct match).
  await page.goto(base + '/documents/', { waitUntil: 'networkidle' });
  await page.waitForTimeout(400);
  await closeCookies(page);
  const ask = async (q) => {
    await page.evaluate(() => window.openLegalConcierge && window.openLegalConcierge());
    await page.waitForTimeout(400);
    await page.fill('#concierge-user-input', q);
    await page.click('#concierge-send-btn');
    await page.waitForSelector('#concierge-result-zone:not(.hidden)', { timeout: 15000 });
    await page.waitForTimeout(300);
  };
  await ask('צריך חוזה');
  await page.locator('#concierge-panel-card').screenshot({ path: path.join(out, `assistant-clarify-${w}.png`) });
  const clarify = await page.evaluate(() => [...document.querySelectorAll('#concierge-clarify a')].map((a) => a.getAttribute('href')));
  await page.click('#concierge-reset-btn');
  await ask('צריך זיכרון דברים לעסקה');
  await page.locator('#concierge-panel-card').screenshot({ path: path.join(out, `assistant-match-${w}.png`) });
  const match = await page.evaluate(() => ({
    title: document.getElementById('concierge-result-title')?.textContent,
    clarifyHidden: document.getElementById('concierge-clarify')?.classList.contains('hidden'),
  }));

  report.push({ width: w, status: res?.status(), home, clarify, match, errors });
  await ctx.close();
}
await browser.close();
fs.writeFileSync(path.join(out, 'report.json'), JSON.stringify(report, null, 2));
console.log(JSON.stringify(report, null, 2));
