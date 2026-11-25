import fs from 'node:fs';
import path from 'node:path';
import { chromium } from 'playwright-core';

// Stage 2 (command 12.11.2026): small-claim fee text, free result pane, /register/.
// Dummy data only, stops before any payment.
// Usage: node scripts/stage2-2026-11-12-shots.mjs <base-url> <out-dir>
const base = (process.argv[2] || 'http://localhost:4399').replace(/\/$/, '');
const out = path.resolve(process.argv[3] || 'docs/design/stage2-2026-11-12/before');
fs.mkdirSync(out, { recursive: true });
const report = {};

const browser = await chromium.launch({ channel: 'chrome', headless: true });
for (const w of [390, 1280]) {
  const ctx = await browser.newContext({ viewport: { width: w, height: w < 768 ? 844 : 900 }, locale: 'he-IL' });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  const r = (report[w] = { errors });

  // /register/ as a brand-new visitor (no cookies)
  await page.goto(base + '/register/', { waitUntil: 'networkidle' });
  await page.waitForTimeout(800);
  r.register = await page.evaluate(() => {
    const g = document.getElementById('customer-account-gate');
    const vis = (sel) => { const el = g?.querySelector(sel); return !!el && !el.classList.contains('hidden') && el.offsetParent !== null; };
    return { formVisible: vis('[data-cag-auth]'), loggedInVisible: vis('[data-cag-content]') };
  });
  await page.screenshot({ path: path.join(out, `register-${w}.png`) });

  // Small claim wizard
  await page.goto(base + '/services/small-claim-filing/', { waitUntil: 'networkidle' });
  await page.waitForTimeout(1500);
  const fill = async (id, v) => { await page.locator('#' + id).fill(v); };
  const next = async () => { await page.locator('#sc-wizard-form .sc-step-pane:not(.hidden) .sc-next-btn').click(); await page.waitForTimeout(300); };
  await fill('sc-p-name', 'דנה בדיקה');
  await fill('sc-p-id', '000000018');
  await fill('sc-p-address', 'רחוב הדמה 1, עיר בדיקה');
  await fill('sc-p-phone', '0521234567');
  await next();
  await fill('sc-d-name', 'חברת דמה בע"מ');
  await fill('sc-d-address', 'רחוב הניסוי 2, עיר בדיקה');
  await next();
  await fill('sc-incident-date', '01/10/2026');
  await page.locator('.sc-topic-chip').first().click().catch(() => {});
  await fill('sc-story', 'זה טקסט דמה לבדיקה. הזמנתי שירות ושילמתי, והשירות לא סופק. פניתי בכתב ולא קיבלתי מענה. סוף-הסיפור-סימן-בדיקה.');
  await next();
  await fill('sc-amount', '15000');
  await fill('sc-damages-breakdown', 'רכיב דמה: 15,000 ₪ החזר תשלום. סימן-סעד-בדיקה.');
  await page.waitForTimeout(2500); // let /api/prices load and swap
  r.step4 = await page.evaluate(() => {
    const pane = document.getElementById('sc-step-4');
    const minLine = [...pane.querySelectorAll('span')].map((s) => s.textContent.trim()).find((t) => t.includes('מינימום')) || null;
    return { minLine, liveFee: document.getElementById('sc-live-fee-val')?.textContent?.trim() };
  });
  await page.locator('#sc-live-fee-val').scrollIntoViewIfNeeded();
  await page.screenshot({ path: path.join(out, `small-claim-step4-${w}.png`) });
  // A fee equal to an old list price (5,000 -> 50, 6,500 -> 65) must not be rewritten to the launch price.
  r.feeSamples = {};
  for (const a of ['5000', '6500', '15000']) {
    await fill('sc-amount', a);
    await page.waitForTimeout(400);
    r.feeSamples[a] = await page.locator('#sc-live-fee-val').textContent();
  }
  await next();
  await page.waitForTimeout(1500);
  r.step5 = await page.evaluate(() => ({ sumFee: document.getElementById('sc-sum-fee')?.textContent?.trim(), pvFee: document.getElementById('sc-pv-fee')?.textContent?.trim() }));
  await page.locator('#sc-sum-fee').scrollIntoViewIfNeeded();
  await page.screenshot({ path: path.join(out, `small-claim-step5-${w}.png`) });

  // Free submit: what does the visitor get without paying?
  const decl = page.locator('#sc-declaration-checkbox');
  if (await decl.count()) await decl.check().catch(() => {});
  const procResp = page.waitForResponse((res) => res.url().includes('/api/services/small-claim/process'), { timeout: 15000 }).catch(() => null);
  await page.locator('#sc-submit-claim-btn').click();
  const resp = await procResp;
  let body = null;
  try { body = resp ? await resp.json() : null; } catch {}
  const html = body?.document_html || '';
  r.process = {
    status: resp?.status() ?? null,
    keys: body ? Object.keys(body) : null,
    htmlLength: html.length,
    containsStoryTail: html.includes('סוף-הסיפור-סימן-בדיקה') || JSON.stringify(body || {}).includes('סוף-הסיפור-סימן-בדיקה'),
    containsRemedy: JSON.stringify(body || {}).includes('סימן-סעד-בדיקה'),
  };
  await page.waitForTimeout(1200);
  r.result = await page.evaluate(() => {
    const vis = (id) => { const el = document.getElementById(id); return !!el && el.offsetParent !== null; };
    const pane = document.getElementById('sc-result-pane');
    const cta = [...(pane?.querySelectorAll('button, a') || [])].map((b) => b.textContent.replace(/\s+/g, ' ').trim()).find((t) => t.includes('המסמך המלא')) || null;
    return {
      resultVisible: vis('sc-result-pane'), printBtn: vis('sc-print-btn'), pdfBtn: vis('sc-download-pdf-btn'), cta,
      lockedTails: document.querySelectorAll('.sc-locked-tail').length,
      previewText: (document.getElementById('sc-document-preview')?.textContent || '').includes('סוף-הסיפור-סימן-בדיקה'),
    };
  });
  await page.locator('#sc-result-pane').scrollIntoViewIfNeeded().catch(() => {});
  await page.screenshot({ path: path.join(out, `small-claim-result-${w}.png`) });
  await ctx.close();
}
await browser.close();
fs.writeFileSync(path.join(out, 'report.json'), JSON.stringify(report, null, 2));
console.log(JSON.stringify(report, null, 2));
