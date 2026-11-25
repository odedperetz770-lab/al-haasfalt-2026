import fs from 'node:fs';
import path from 'node:path';
import { chromium } from 'playwright-core';

// X4 stage 8: lock 1 (notice before each service), the s. 63 representation notice, hidden routes stay hidden,
// and lock 2 on a real free draft PDF from the site (page 1 rendered with pdfjs).
// Usage: node scripts/x4-stage8-screenshots.mjs <base-url> <out-dir>
const base = (process.argv[2] || 'https://al-haasfalt.com').replace(/\/$/, '');
const out = path.resolve(process.argv[3] || 'docs/design/x4-stage-8/live');
fs.mkdirSync(out, { recursive: true });
const report = [];
const LOCK1 = "הפורטל 'על האספלט' מספק מערכת טכנולוגית לניתוח מסמכים ואוטומציה של טפסים.";

const closeCookies = async (page) => {
  const b = page.getByRole('button', { name: 'סגירה', exact: true });
  if (await b.count()) await b.first().click().catch(() => {});
};

const pages = [
  ['small-claim', '/services/small-claim-filing/'],
  ['defense', '/services/statement-of-defense/'],
  ['driver-shield', '/services/driver-shield/'],
  ['lease', '/documents/agreements/lease/'],
  ['construction', '/services/contract-construction/'],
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
    await page.waitForTimeout(400);
    await closeCookies(page);
    const lock1 = page.locator('p', { hasText: LOCK1 }).first();
    if (await lock1.count()) {
      const box = lock1.locator('xpath=ancestor::*[self::aside or self::div][1]');
      await box.scrollIntoViewIfNeeded();
      await box.screenshot({ path: path.join(out, `${name}-lock1-${w}.png`) });
    }
    const rep = page.locator('aside', { hasText: 'ייצוג בתביעות קטנות' }).first();
    if (await rep.count()) {
      await rep.scrollIntoViewIfNeeded();
      await rep.screenshot({ path: path.join(out, `${name}-s63-${w}.png`) });
    }
    const info = await page.evaluate(() => ({
      s63: document.body.innerText.includes('ייצוג בעל דין בבית משפט לתביעות קטנות על ידי עורך דין'),
      venueSelect: !!document.querySelector('[name="courtVenueBasis"]'),
      transferOption: !!document.querySelector('option[value="driver_transfer"], [data-value="driver_transfer"], input[value="driver_transfer"]'),
      hScroll: document.documentElement.scrollWidth > window.innerWidth,
    }));
    report.push({ w, name, status: res?.status(), lock1: (await lock1.count()) > 0, ...info, errors });
    await page.close();
  }
  await ctx.close();
}

// Lock 2: the free draft PDF endpoint (the same one the "PDF" button on the small-claim page calls).
{
  const ctx = await browser.newContext({ viewport: { width: 900, height: 1300 } });
  const viewer = await ctx.newPage();
  await viewer.goto(base + '/', { waitUntil: 'domcontentloaded' });
  const lines = Array.from({ length: 60 }, (_, i) => `<p>שורה ${i + 1}: טקסט בדיקה (ישראלי ישראלי, דוגמה).</p>`).join('');
  const pdfB64 = await viewer.evaluate(async ({ lines }) => {
    const r = await fetch('/api/documents/draft-pdf', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ html: `<h1>טיוטת בדיקה</h1>${lines}`, title: 'בדיקה', lang: 'he', stylesheets: [] }) });
    if (!r.ok) return 'ERR ' + r.status + ' ' + (await r.text()).slice(0, 200);
    const buf = new Uint8Array(await r.arrayBuffer());
    let s = ''; for (const b of buf) s += String.fromCharCode(b);
    return btoa(s);
  }, { lines });
  if (pdfB64.startsWith('ERR')) report.push({ draftPdf: pdfB64 });
  else {
    fs.writeFileSync(path.join(out, 'free-draft-live.pdf'), Buffer.from(pdfB64, 'base64'));
    const pdfjsSrc = fs.readFileSync(path.resolve('node_modules/pdfjs-dist/legacy/build/pdf.min.mjs'), 'utf8');
    const workerSrc = fs.readFileSync(path.resolve('node_modules/pdfjs-dist/legacy/build/pdf.worker.min.mjs'), 'utf8');
    const info = await viewer.evaluate(async ({ pdfjsSrc, workerSrc, bytes }) => {
      const lib = await import(URL.createObjectURL(new Blob([pdfjsSrc], { type: 'text/javascript' })));
      lib.GlobalWorkerOptions.workerSrc = URL.createObjectURL(new Blob([workerSrc], { type: 'text/javascript' }));
      const doc = await lib.getDocument({ data: Uint8Array.from(atob(bytes), (c) => c.charCodeAt(0)) }).promise;
      document.body.innerHTML = ''; document.body.style.background = '#888';
      const pg = await doc.getPage(1); const vp = pg.getViewport({ scale: 1.3 });
      const c = document.createElement('canvas'); c.width = vp.width; c.height = vp.height; document.body.appendChild(c);
      await pg.render({ canvasContext: c.getContext('2d'), viewport: vp }).promise;
      const text = (await pg.getTextContent()).items.map((t) => t.str).join(' ');
      return { pages: doc.numPages, hasFooterWords: /ייעוץ|ץועיי/.test(text) && /מוסמכת|תכמסומ/.test(text) };
    }, { pdfjsSrc, workerSrc, bytes: pdfB64 });
    await viewer.locator('canvas').first().screenshot({ path: path.join(out, 'free-draft-live-pdf-p1.png') });
    report.push({ draftPdf: info });
  }
  await ctx.close();
}

await browser.close();
fs.writeFileSync(path.join(out, 'report.json'), JSON.stringify(report, null, 2));
console.log(JSON.stringify(report, null, 2));
