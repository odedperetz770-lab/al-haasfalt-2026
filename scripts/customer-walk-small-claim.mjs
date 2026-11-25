import fs from 'node:fs';
import path from 'node:path';
import { chromium } from 'playwright-core';

// Customer walk-through of the small-claim path, as a visitor with dummy data, at 390 and 1280.
// Wizard steps 1-5 -> free partial preview -> "full document" button -> paid form (#upload-section).
// Stops BEFORE submitting the paid form (no service request, no email, no payment).
// Per screen it records: visible buttons/links shorter than 44px, the status messages shown,
// and finally which wizard values arrived in the paid form.
// Usage: node scripts/customer-walk-small-claim.mjs <base-url> <out-dir> [path]
const base = (process.argv[2] || 'http://localhost:8799').replace(/\/$/, '');
const out = path.resolve(process.argv[3] || 'docs/design/stage2-2026-11-12/walk');
const pagePath = process.argv[4] || '/services/small-claim-filing/';
fs.mkdirSync(out, { recursive: true });
const tag = pagePath.includes('/ar/') ? 'ar' : 'he';

const DATA = {
  'sc-p-name': 'דנה בדיקה', 'sc-p-id': '000000018', 'sc-p-address': 'רחוב הדמה 1, חיפה', 'sc-p-phone': '0521234567', 'sc-p-email': 'test@example.com',
  'sc-d-name': 'חברת דמה בע"מ', 'sc-d-address': 'רחוב הניסוי 2, באר שבע', 'sc-court-city': 'חיפה',
  'sc-incident-date': '01/10/2026', 'sc-story': 'טקסט דמה לבדיקה. הזמנתי שירות ושילמתי, והשירות לא סופק.',
  'sc-amount': '15000', 'sc-damages-breakdown': 'רכיב דמה: 15,000 ₪ החזר תשלום.',
};

// Small tap targets inside the given scopes (visible only).
async function smallTargets(page, scopes) {
  return page.evaluate((scopes) => {
    const res = [];
    const seen = new Set();
    for (const sel of scopes) {
      document.querySelectorAll(sel).forEach((root) => {
        root.querySelectorAll('button, a[href], [role="button"], input[type="submit"], input[type="button"], summary').forEach((el) => {
          if (seen.has(el)) return; seen.add(el);
          const r = el.getBoundingClientRect();
          const st = getComputedStyle(el);
          if (r.width === 0 || r.height === 0 || st.visibility === 'hidden' || st.display === 'none' || el.closest('[hidden]')) return;
          // Inline text links inside a sentence are not buttons.
          if (el.tagName === 'A' && st.display === 'inline' && !el.className.match(/btn|rounded|px-|py-/)) return;
          if (r.height < 44) res.push({ text: (el.textContent || el.getAttribute('aria-label') || '').replace(/\s+/g, ' ').trim().slice(0, 50), id: el.id || null, h: Math.round(r.height) });
        });
      });
    }
    return res;
  }, scopes);
}

async function messages(page, sel) {
  return page.evaluate((sel) => [...document.querySelectorAll(sel)].filter((e) => e.offsetParent !== null).map((e) => e.textContent.replace(/\s+/g, ' ').trim()).filter(Boolean).slice(0, 12), sel);
}

const report = {};
const browser = await chromium.launch({ channel: 'chrome', headless: true });
for (const w of [390, 1280]) {
  const ctx = await browser.newContext({ viewport: { width: w, height: w < 768 ? 844 : 900 }, locale: 'he-IL' });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  const r = (report[w] = { errors, screens: [] });
  await page.goto(base + pagePath, { waitUntil: 'networkidle' });
  await page.waitForTimeout(1500);
  const consent = page.locator('#cookie-consent-banner button').filter({ hasText: 'סגירה' });
  if (await consent.count()) await consent.first().click().catch(() => {});
  // Stage 4 service template: an opening screen first; "מתחילים" opens the flow.
  const start = page.locator('[data-svc-start]');
  if (await start.count()) {
    r.intro = { small: await smallTargets(page, ['[data-svc-intro]']), startHeight: await start.first().evaluate((e) => Math.round(e.getBoundingClientRect().height)) };
    await page.screenshot({ path: path.join(out, `${tag}-intro-${w}.png`) });
    await start.first().click();
    await page.waitForTimeout(600);
    r.focus = await page.evaluate(() => ({ htmlFocus: document.documentElement.classList.contains('svc-focus'), headerVisible: !!document.querySelector('#main-site-header')?.offsetParent }));
    await page.screenshot({ path: path.join(out, `${tag}-started-${w}.png`) });
  }
  const fill = (id) => page.locator('#' + id).fill(DATA[id]);
  const next = async () => { await page.locator('#sc-wizard-form .sc-step-pane:not(.hidden) .sc-next-btn').click(); await page.waitForTimeout(400); };
  const screen = async (name, scopes, msgSel) => {
    r.screens.push({ name, small: await smallTargets(page, scopes), messages: msgSel ? await messages(page, msgSel) : undefined });
    await page.screenshot({ path: path.join(out, `${tag}-${name}-${w}.png`) });
  };
  const wiz = ['#sc-wizard-form .sc-step-pane:not(.hidden)', '#sc-steps-header-claim'];

  for (const id of ['sc-p-name', 'sc-p-id', 'sc-p-address', 'sc-p-phone', 'sc-p-email']) await fill(id);
  await screen('step1', wiz);
  await next();
  for (const id of ['sc-d-name', 'sc-d-address']) await fill(id);
  if (await page.locator('#sc-court-city').count()) await fill('sc-court-city');
  await screen('step2', wiz);
  await next();
  await fill('sc-incident-date');
  await page.locator('.sc-topic-chip').first().click().catch(() => {});
  await fill('sc-story');
  await screen('step3', wiz);
  await next();
  await fill('sc-amount');
  await fill('sc-damages-breakdown');
  await page.waitForTimeout(2000);
  await screen('step4', wiz);
  await next();
  const decl = page.locator('#sc-declaration-checkbox');
  if (await decl.count()) await decl.check().catch(() => {});
  await screen('step5', wiz);
  await page.locator('#sc-submit-claim-btn').click();
  await page.waitForTimeout(2500);
  await page.locator('#sc-result-pane').scrollIntoViewIfNeeded().catch(() => {});
  await screen('result', ['#sc-result-pane'], '#sc-result-pane h4, #sc-result-pane strong, #sc-result-pane p');
  r.ctaHeight = await page.locator('#sc-get-full-btn').evaluate((e) => Math.round(e.getBoundingClientRect().height)).catch(() => null);
  await page.locator('#sc-get-full-btn').click().catch(() => {});
  await page.waitForTimeout(1500);
  r.afterCtaInUploadSection = await page.evaluate(() => {
    const u = document.getElementById('upload-section');
    if (!u) return null;
    const rect = u.getBoundingClientRect();
    return rect.top < innerHeight && rect.bottom > 0;
  });
  await screen('paid-form', ['#upload-section'], '#upload-section #sc-carried, #upload-section [role="status"]');
  r.carried = await page.evaluate(() => {
    const o = {};
    for (const id of ['sc-name', 'sc-phone', 'sc-email', 'sc-my-city', 'sc-amount-final', 'sc-opp-name', 'sc-opp-city', 'sc-court-location', 'sc-free-text']) {
      const e = document.getElementById(id);
      o[id] = e ? e.value : 'MISSING';
    }
    o.carriedBox = document.getElementById('sc-carried')?.hidden === false ? document.getElementById('sc-carried-list')?.textContent : null;
    return o;
  });
  // Payment box on the page (rendered behind the gate until the form is sent): sizes only, no click.
  r.payButtons = await page.evaluate(() => [...document.querySelectorAll('#sc-submit-btn, [data-paypal-button], .service-payment-box button')].map((e) => ({ id: e.id || null, text: e.textContent.replace(/\s+/g, ' ').trim().slice(0, 40), h: Math.round(e.getBoundingClientRect().height) })));
  await ctx.close();
}
await browser.close();
fs.writeFileSync(path.join(out, `${tag}-report.json`), JSON.stringify(report, null, 2));
console.log(JSON.stringify(report, null, 1));
