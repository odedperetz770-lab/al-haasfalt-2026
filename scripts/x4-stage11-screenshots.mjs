import fs from 'node:fs';
import path from 'node:path';
import { chromium } from 'playwright-core';

// X4 stage 11: /refund-request/ at 390 / 1280, and the refusal of an unknown order number
// (400, nothing saved, no mail). With --submit-unlinked: ONE real submission without an order
// number; Oded gets the ops mail, the "customer" mail goes to Resend's test sink (delivered@resend.dev),
// so no real customer is mailed. No money moves in any mode.
// Usage: node scripts/x4-stage11-screenshots.mjs <base-url> <out-dir> [--submit-unlinked]
const base = (process.argv[2] || 'https://al-haasfalt.com').replace(/\/$/, '');
const out = path.resolve(process.argv[3] || 'docs/design/x4-stage-11/live');
const submitUnlinked = process.argv.includes('--submit-unlinked');
fs.mkdirSync(out, { recursive: true });
const report = { base, pages: [], badOrder: [], unlinked: null };
const SINK = 'delivered@resend.dev';

async function fill(page, orderNo) {
  await page.fill('#orderNo', orderNo);
  await page.fill('#fullName', 'בדיקה X4 שלב 11');
  await page.fill('#email', SINK);
  await page.fill('#phone', '0500000000');
  await page.selectOption('#serviceName', { index: 1 });
  await page.fill('#amountPaid', '5');
  await page.selectOption('#deliverableStatus', { index: 1 });
  await page.fill('#reason', 'בדיקה טכנית של שלב 11. נא להתעלם, אין לבצע החזר.');
}

const browser = await chromium.launch({ channel: 'chrome', headless: true });
for (const w of [390, 1280]) {
  const ctx = await browser.newContext({ viewport: { width: w, height: w < 768 ? 844 : 900 }, locale: 'he-IL' });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  const res = await page.goto(`${base}/refund-request/`, { waitUntil: 'networkidle' });
  const info = await page.evaluate(() => ({
    hScroll: document.documentElement.scrollWidth > window.innerWidth,
    tokenField: !!document.querySelector('#revisionToken'),
  }));
  await page.screenshot({ path: path.join(out, `refund-request-${w}.png`), fullPage: true });
  await page.locator('#orderNo').scrollIntoViewIfNeeded();
  await page.screenshot({ path: path.join(out, `order-fields-${w}.png`) });
  report.pages.push({ w, status: res?.status(), ...info, errors });

  // Unknown order number: the server must refuse (400) and the banner must show.
  await fill(page, 'AS-000000');
  const [resp] = await Promise.all([
    page.waitForResponse((r) => r.url().includes('/api/submit-refund-request')),
    page.click('#submit-btn'),
  ]);
  await page.waitForTimeout(800);
  const banner = await page.locator('#form-error-banner').textContent();
  await page.screenshot({ path: path.join(out, `bad-order-${w}.png`) });
  report.badOrder.push({ w, status: resp.status(), banner: banner?.trim(), successHidden: await page.locator('#refund-success').isHidden() });
  await ctx.close();
}

if (submitUnlinked) {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, locale: 'he-IL' });
  const page = await ctx.newPage();
  await page.goto(`${base}/refund-request/`, { waitUntil: 'networkidle' });
  await fill(page, '');
  const [resp] = await Promise.all([
    page.waitForResponse((r) => r.url().includes('/api/submit-refund-request')),
    page.click('#submit-btn'),
  ]);
  const body = await resp.json().catch(() => null);
  await page.waitForTimeout(800);
  await page.screenshot({ path: path.join(out, 'unlinked-success-390.png') });
  report.unlinked = { status: resp.status(), ok: body?.ok ?? false, requestId: body?.requestId ?? null };
  await ctx.close();
}

await browser.close();
fs.writeFileSync(path.join(out, 'report.json'), JSON.stringify(report, null, 2));
console.log(JSON.stringify(report, null, 2));
