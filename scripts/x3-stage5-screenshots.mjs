import fs from 'node:fs';
import path from 'node:path';
import { chromium } from 'playwright-core';

// X3 stage 5: driver shield (Self-Help box, compressed ticket upload, OCR preview with the fixed sample).
// Usage: node scripts/x3-stage5-screenshots.mjs <base-url> <out-dir> [--ocr]
// --ocr (local worker with DOC_AI_FIXTURE only): uploads a generated 2400px ticket image, checks it is
//   compressed, and calls /api/driver-shield/ocr-preview once (the fixed sample, no model call).
const base = (process.argv[2] || 'https://al-haasfalt.com').replace(/\/$/, '');
const out = path.resolve(process.argv[3] || 'docs/design/x3-stage-5/live');
const ocr = process.argv.includes('--ocr');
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
  const res = await page.goto(base + '/services/driver-shield/', { waitUntil: 'networkidle' });
  await page.waitForTimeout(400);
  await closeCookies(page);
  const checks = await page.evaluate(() => ({
    selfHelp: !!document.querySelector('#driver-shield-form [name="selfHelpAck"]'),
    paymentBox: !!document.querySelector('[data-payment-gate], [id*="payment"], [class*="payment"]'),
    stage5Visible: !!document.querySelector('[data-ds-routes], [data-ds-radar], [data-ds-grounds], #ds-routes, #ds-radar, #ds-grounds'),
    hScroll: document.documentElement.scrollWidth > window.innerWidth,
  }));
  await page.screenshot({ path: path.join(out, `driver-shield-${w}.png`) });
  // The form opens after a track is picked.
  await page.locator('[data-gated-cta][data-track="police"]').first().click();
  await page.waitForTimeout(500);
  const ack = page.locator('#driver-shield-form [name="selfHelpAck"]').first();
  if (await ack.count()) {
    // The form is a wizard: show the last step ("סיכום ושליחה") for the screenshot only.
    await page.evaluate(() => {
      const step = document.querySelector('#driver-shield-form [name="selfHelpAck"]').closest('[data-wizard-step]');
      if (step) { step.classList.remove('hidden'); step.style.display = 'block'; }
      document.querySelector('#driver-shield-form [name="selfHelpAck"]').closest('label').scrollIntoView({ block: 'center' });
    });
    await page.waitForTimeout(300);
    const step = page.locator('[data-wizard-step="סיכום ושליחה"]').first();
    await step.evaluate((el) => { el.removeAttribute('hidden'); el.classList.remove('hidden'); el.style.setProperty('display', 'block', 'important'); });
    await page.locator('label[for="driver-self-help-ack"]').screenshot({ path: path.join(out, `driver-shield-selfhelp-${w}.png`) }).catch((e) => errors.push('shot: ' + String(e).slice(0, 120)));
  }

  if (ocr && w === 390) {
    // A large generated "ticket" photo, to check the client compression.
    const big = await page.evaluate(async () => {
      const c = document.createElement('canvas'); c.width = 2400; c.height = 3200;
      const g = c.getContext('2d');
      for (let i = 0; i < 4000; i++) { g.fillStyle = `hsl(${i % 360},40%,${30 + (i % 50)}%)`; g.fillRect(Math.random() * 2400, Math.random() * 3200, 60, 60); }
      g.fillStyle = '#000'; g.font = '80px sans-serif'; g.fillText('דוח 12345678', 400, 400);
      const b = await new Promise((r) => c.toBlob(r, 'image/png'));
      return Array.from(new Uint8Array(await b.arrayBuffer()));
    });
    const src = path.join(out, '_ticket-sample.png');
    fs.writeFileSync(src, Buffer.from(big));
    await page.locator('#ticketFile').setInputFiles(src);
    await page.waitForTimeout(2500);
    const comp = await page.evaluate(async () => {
      const f = document.getElementById('ticketFile').files[0];
      const out = await window.dsPrepareTicketFile(f);
      return { inBytes: f.size, outBytes: out.size, outType: out.type, outName: out.name };
    }).catch((e) => ({ error: String(e) }));
    // One preview call with a small image (the fixture path).
    const preview = await page.evaluate(async () => {
      const c = document.createElement('canvas'); c.width = 800; c.height = 600;
      const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, 800, 600); g.fillStyle = '#000'; g.font = '40px sans-serif'; g.fillText('12345678', 100, 100);
      const data = c.toDataURL('image/jpeg', 0.8).split(',')[1];
      const r = await fetch('/api/driver-shield/ocr-preview', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ mimeType: 'image/jpeg', data }) });
      return { status: r.status, body: await r.json().catch(() => null) };
    });
    fs.unlinkSync(src);
    report.push({ ocr: { sourceBytes: big.length, compression: comp, preview } });
  }
  // Approved 30.10.2026: the routes chooser is visible.
  const routes = page.locator('[data-ds-routes]').first();
  checks.routes = (await routes.count()) ? await routes.isVisible() : false;
  if (checks.routes) {
    await routes.scrollIntoViewIfNeeded();
    await routes.screenshot({ path: path.join(out, `driver-shield-routes-${w}.png`) });
  }
  if (process.argv.includes('--ui-ocr') && w === 390) {
    // A fake ticket image (no real person): the page compresses it and calls the OCR preview itself.
    const img = await page.evaluate(async () => {
      const c = document.createElement('canvas'); c.width = 1200; c.height = 1600;
      const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, 1200, 1600); g.fillStyle = '#000';
      g.direction = 'rtl'; g.textAlign = 'right'; g.font = 'bold 64px sans-serif';
      g.fillText('הודעת תשלום קנס - דוגמה', 1120, 160);
      g.font = '52px sans-serif';
      [['מספר דוח: 98765432', 320], ['תאריך העבירה: 15/10/2026', 440], ['סכום הקנס: 250 ש"ח', 560], ['שם: ישראל ישראלי (דוגמה)', 680]].forEach(([t, y]) => g.fillText(t, 1120, y));
      const b = await new Promise((r) => c.toBlob(r, 'image/png'));
      return Array.from(new Uint8Array(await b.arrayBuffer()));
    });
    const src = path.join(out, '_fake-ticket.png');
    fs.writeFileSync(src, Buffer.from(img));
    const respP = page.waitForResponse((r) => r.url().includes('/api/driver-shield/ocr-preview'), { timeout: 60000 }).catch(() => null);
    await page.locator('#ticketFile').setInputFiles(src);
    const resp = await respP;
    await page.waitForTimeout(800);
    const fields = await page.evaluate(() => {
      const v = (n) => document.querySelector(`#driver-shield-form [name="${n}"]:not(:disabled)`)?.value ?? null;
      return { ticketNumberHint: v('ticketNumberHint'), ticketDateTimeHint: v('ticketDateTimeHint'), fineAmountHint: v('fineAmountHint'), status: document.getElementById('ocr-preview-status')?.textContent?.trim() };
    });
    fs.unlinkSync(src);
    report.push({ uiOcr: { httpStatus: resp && resp.status(), body: resp ? await resp.json().catch(() => null) : null, fields } });
    const st = page.locator('#ocr-preview-status');
    if (await st.isVisible().catch(() => false)) {
      await st.evaluate((el) => el.closest('[data-wizard-step]')?.classList.remove('hidden'));
      await st.locator('xpath=..').screenshot({ path: path.join(out, `driver-shield-ocr-status-${w}.png`) }).catch(() => {});
    }
  }
  report.push({ width: w, status: res && res.status(), ...checks, errors });
  await ctx.close();
}
await browser.close();
fs.writeFileSync(path.join(out, 'report.json'), JSON.stringify(report, null, 2));
console.log(JSON.stringify(report, null, 2));
