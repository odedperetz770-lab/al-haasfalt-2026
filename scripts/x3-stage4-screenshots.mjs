import fs from 'node:fs';
import path from 'node:path';
import { chromium } from 'playwright-core';

// X3 stage 4: /documents/ (Self-Help box, milestones, Smart Blur + watermark on the free draft).
// Usage: node scripts/x3-stage4-screenshots.mjs <base-url> <out-dir> [--interact] [--pdf]
// --interact (local only): fills a lease and a demand letter, opens the A4 modal, submits the demand
//   letter on the local test path and checks the payment box opens.
// --pdf: prints the demand letter page to a real PDF and renders page 1 to PNG (pdfjs), to check the watermark size.
const base = (process.argv[2] || 'https://al-haasfalt.com').replace(/\/$/, '');
const out = path.resolve(process.argv[3] || 'docs/design/x3-stage-4/live');
const interact = process.argv.includes('--interact');
const pdf = process.argv.includes('--pdf') || process.argv.includes('--only-pdf');
fs.mkdirSync(out, { recursive: true });

const pages = [
  { name: 'hub', url: '/documents/' },
  { name: 'lease', url: '/documents/agreements/lease/' },
  { name: 'mou', url: '/documents/agreements/mou/' },
  { name: 'demand', url: '/documents/letters/demand/' },
  { name: 'termination', url: '/documents/letters/termination/' },
  { name: 'proofreading', url: '/documents/proofreading/' },
];
// --only-pdf: skip the page screenshots (the local worker sometimes stops after a long run).
const widths = process.argv.includes('--only-pdf') ? [] : [390, 1280];
const report = [];

const closeCookies = async (page) => {
  const b = page.getByRole('button', { name: 'סגירה', exact: true });
  if (await b.count()) await b.first().click().catch(() => {});
};

const browser = await chromium.launch({ channel: 'chrome', headless: true });
for (const w of widths) {
  for (const p of pages) {
    const ctx = await browser.newContext({ viewport: { width: w, height: w < 768 ? 844 : 900 }, locale: 'he-IL' });
    const page = await ctx.newPage();
    const errors = [];
    page.on('pageerror', (e) => errors.push(String(e)));
    page.on('console', (m) => { if (m.type() === 'error') errors.push('console: ' + m.text()); });
    const res = await page.goto(base + p.url, { waitUntil: 'networkidle' });
    await page.waitForTimeout(400);
    await closeCookies(page);
    const checks = await page.evaluate(() => ({
      selfHelp: !!document.querySelector('#ag-legal-confirm[name="selfHelpAck"]'),
      milestones: !!document.querySelector('#doc-milestones'),
      guard: !!document.querySelector('.dg-wrap'),
      noticeCalc: !!document.getElementById('ag-notice-calc'),
      paymentBox: !!document.querySelector('[data-payment-gate], [id*="payment"], [class*="payment"]'),
      hScroll: document.documentElement.scrollWidth > window.innerWidth,
    }));
    await page.screenshot({ path: path.join(out, `${p.name}-${w}.png`) });
    if (checks.guard) {
      await page.locator('#ag-preview').scrollIntoViewIfNeeded();
      await page.screenshot({ path: path.join(out, `${p.name}-preview-${w}.png`) });
    }

    if (interact && p.name === 'lease') {
      await page.locator('#ag-landlord').fill('ישראלי ישראלי');
      await page.locator('#ag-tenant').fill('ישראלה ישראלי');
      await page.locator('#ag-propertyAddress').fill('רחוב הדוגמה 1, תל אביב');
      await page.locator('#ag-monthlyRent').fill('5,000');
      // The lease balance switch and the handover annex stay hidden until Oded approves their wording.
      checks.pendingHidden = (await page.locator('#ag-leaseBalance, #ag-meterWater').count()) === 0;
      await page.locator('#ag-preview').scrollIntoViewIfNeeded();
      await page.waitForTimeout(300);
      await page.screenshot({ path: path.join(out, `lease-filled-${w}.png`) });
      await page.locator('[data-open-doc-preview]').first().click();
      await page.waitForTimeout(600);
      await page.screenshot({ path: path.join(out, `lease-modal-${w}.png`) });
    }

    if (interact && p.name === 'demand') {
      await page.locator('#ag-sender').fill('ישראלי ישראלי');
      await page.locator('#ag-debtor').fill('חברת דוגמה בע"מ');
      await page.locator('#ag-debtAmount').fill('1,200');
      await page.locator('#ag-debtGrounds').fill('חשבונית 1 שלא שולמה');
      await page.locator('[data-quick="7"]').click();
      await page.locator('#ag-contactName').fill('ישראלי ישראלי');
      await page.locator('#ag-contactPhone').fill('0501234567');
      await page.locator('#ag-contactEmail').fill('qa-test@example.com');
      await page.locator('#ag-legal-confirm').check();
      await page.locator('#ag-privacy').check();
      await page.locator('#doc-milestones').scrollIntoViewIfNeeded();
      await page.screenshot({ path: path.join(out, `demand-filled-${w}.png`) });
      await page.locator('#ag-submit').click();
      await page.waitForTimeout(500);
      const cont = page.locator('#ag-risk-continue');
      if (await cont.isVisible()) await cont.click();
      await page.waitForTimeout(2000);
      checks.submitStatus = await page.locator('#ag-status').textContent();
      checks.paymentOpen = await page.evaluate(() => !!document.querySelector('[data-gate-unlocked]:not(.hidden)'));
      await page.screenshot({ path: path.join(out, `demand-submitted-${w}.png`), fullPage: false });
    }

    report.push({ page: p.name, width: w, status: res?.status(), ...checks, errors });
    await ctx.close();
  }
}

if (pdf) {
  // A real PDF of the free draft (print of the demand letter page), page 1 rendered to PNG with pdfjs.
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 }, locale: 'he-IL' });
  const page = await ctx.newPage();
  await page.goto(base + '/documents/letters/demand/', { waitUntil: 'networkidle' });
  await page.locator('#ag-sender').fill('ישראלי ישראלי');
  await page.locator('#ag-debtor').fill('חברת דוגמה בע"מ');
  await page.locator('#ag-debtAmount').fill('1,200');
  await closeCookies(page);
  // The customer's free PDF = the A4 preview modal's print button ("save as PDF"): print with the modal open.
  await page.locator('[data-open-doc-preview]').first().click();
  await page.waitForTimeout(800);
  const pdfPath = path.join(out, 'demand-free-draft.pdf');
  await page.pdf({ path: pdfPath, format: 'A4', printBackground: true });
  const bytes = fs.readFileSync(pdfPath).toString('base64');
  const viewer = await ctx.newPage();
  await viewer.setViewportSize({ width: 900, height: 1300 });
  await viewer.goto(base + '/', { waitUntil: 'domcontentloaded' });
  const pdfjsSrc = fs.readFileSync(path.resolve('node_modules/pdfjs-dist/legacy/build/pdf.min.mjs'), 'utf8');
  const workerSrc = fs.readFileSync(path.resolve('node_modules/pdfjs-dist/legacy/build/pdf.worker.min.mjs'), 'utf8');
  const pages = await viewer.evaluate(async ({ pdfjsSrc, workerSrc, bytes }) => {
    const lib = await import(URL.createObjectURL(new Blob([pdfjsSrc], { type: 'text/javascript' })));
    lib.GlobalWorkerOptions.workerSrc = URL.createObjectURL(new Blob([workerSrc], { type: 'text/javascript' }));
    const data = Uint8Array.from(atob(bytes), (c) => c.charCodeAt(0));
    const doc = await lib.getDocument({ data }).promise;
    document.body.innerHTML = '';
    document.body.style.background = '#888';
    for (let i = 1; i <= Math.min(doc.numPages, 3); i++) {
      const pg = await doc.getPage(i);
      const vp = pg.getViewport({ scale: 1.4 });
      const c = document.createElement('canvas');
      c.width = vp.width; c.height = vp.height; c.style.display = 'block'; c.style.margin = '8px auto';
      document.body.appendChild(c);
      await pg.render({ canvasContext: c.getContext('2d'), viewport: vp }).promise;
    }
    return doc.numPages;
  }, { pdfjsSrc, workerSrc, bytes });
  const canvases = viewer.locator('canvas');
  for (let i = 0; i < await canvases.count(); i++) await canvases.nth(i).screenshot({ path: path.join(out, `demand-free-draft-pdf-p${i + 1}.png`) });
  report.push({ pdf: pdfPath, pdfPages: pages });
  await ctx.close();
}

await browser.close();
fs.writeFileSync(path.join(out, 'report.json'), JSON.stringify(report, null, 2));
console.log(JSON.stringify(report, null, 2));
