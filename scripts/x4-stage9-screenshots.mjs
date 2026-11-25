import fs from 'node:fs';
import path from 'node:path';
import { chromium } from 'playwright-core';

// X4 stage 9: the X3 service pages load, the payment box shows the server price (5 ₪),
// and nothing is released without a payment. No PayPal order is created: no money moves.
// Usage: node scripts/x4-stage9-screenshots.mjs <base-url> <out-dir>
const base = (process.argv[2] || 'https://al-haasfalt.com').replace(/\/$/, '');
const out = path.resolve(process.argv[3] || 'docs/design/x4-stage-9/live');
fs.mkdirSync(out, { recursive: true });
const report = { pages: [], api: {} };

const closeCookies = async (page) => {
  const b = page.getByRole('button', { name: 'סגירה', exact: true });
  if (await b.count()) await b.first().click().catch(() => {});
};

const pages = [
  ['small-claim', '/services/small-claim-filing/'],
  ['defense', '/services/statement-of-defense/'],
  ['driver-shield', '/services/driver-shield/'],
  ['employer-claim', '/services/employer-claim/'],
  ['worsened-terms', '/services/worsened-terms/'],
  ['lease', '/documents/agreements/lease/'],
  ['articles', '/documents/articles/'],
  ['legal-tech', '/services/legal-tech/'],
];

const browser = await chromium.launch({ channel: 'chrome', headless: true });
for (const w of [390, 1280]) {
  const ctx = await browser.newContext({ viewport: { width: w, height: w < 768 ? 844 : 900 }, locale: 'he-IL' });
  for (const [name, url] of pages) {
    const page = await ctx.newPage();
    const errors = [];
    page.on('pageerror', (e) => errors.push(String(e)));
    page.on('console', (m) => { if (m.type() === 'error') errors.push('console: ' + m.text()); });
    const res = await page.goto(base + url, { waitUntil: 'networkidle' });
    await page.waitForTimeout(600);
    await closeCookies(page);
    const box = page.locator('.service-payment-card').first();
    let boxPrice = null;
    let boxVisible = false;
    if (await box.count()) {
      // The box sits behind the form step on most pages: read the price from the DOM either way.
      boxPrice = ((await box.locator('[data-pp-price]').first().textContent()) ?? '').trim();
      boxVisible = await box.isVisible();
    }
    if (boxVisible) {
      await box.scrollIntoViewIfNeeded();
      await box.screenshot({ path: path.join(out, `${name}-pay-${w}.png`) });
    } else {
      await page.screenshot({ path: path.join(out, `${name}-${w}.png`) });
    }
    const info = await page.evaluate(() => ({
      serviceId: document.querySelector('.service-payment-card')?.getAttribute('data-service-id') ?? null,
      hScroll: document.documentElement.scrollWidth > window.innerWidth,
    }));
    report.pages.push({ w, name, status: res?.status(), boxPrice, boxVisible, ...info, errors });
    await page.close();
  }
  await ctx.close();
}
await browser.close();

// Server side, no money: prices, released-file links with a fake token, the bypass refused while live.
const prices = await (await fetch(`${base}/api/prices`)).json();
report.api.pricesNot5 = Object.entries(prices.prices).filter(([, v]) => v.amount !== 5).map(([k]) => k);
const fake = 'f'.repeat(64);
report.api.docView = (await fetch(`${base}/documents/view/${fake}`)).status;
report.api.letter = (await fetch(`${base}/legal-demand/letter/${fake}`)).status;
const bypass = await fetch(`${base}/api/payment/test-bypass`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ code: 'not-a-code' }) });
report.api.testBypass = bypass.status;
const confirm = await fetch(`${base}/api/paypal/confirm-capture`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{}' });
report.api.confirmWithoutOrder = confirm.status;

fs.writeFileSync(path.join(out, 'report.json'), JSON.stringify(report, null, 2));
console.log(JSON.stringify(report, null, 2));
