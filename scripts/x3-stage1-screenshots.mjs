import fs from 'node:fs';
import path from 'node:path';
import { chromium } from 'playwright-core';

// X3 stage 1: the form labels follow the document language picker (he / ar / bi).
// Usage: node scripts/x3-stage1-screenshots.mjs <base-url> <out-dir>
// Clicks the real picker button on each page, then saves a viewport screenshot of the form
// and a JSON of the first labels, the scope's lang and the submitted documentLanguage value.
const base = (process.argv[2] || 'http://localhost:4399').replace(/\/$/, '');
const out = path.resolve(process.argv[3] || 'docs/design/x3-stage-1');
fs.mkdirSync(out, { recursive: true });

const pages = [
  { name: 'small-claim', url: '/services/small-claim-filing/', scope: '#sc-wizard-section' },
  { name: 'agreement-lease', url: '/documents/agreements/lease/', scope: '#doc-form' },
];
const widths = [390, 1280];
const langs = ['he', 'ar', 'bi'];
const report = [];

const browser = await chromium.launch({ channel: 'chrome', headless: true });
for (const w of widths) {
  for (const p of pages) {
    const ctx = await browser.newContext({ viewport: { width: w, height: w < 768 ? 844 : 900 }, locale: 'he-IL' });
    const page = await ctx.newPage();
    const errors = [];
    page.on('pageerror', (e) => errors.push(String(e)));
    await page.goto(base + p.url, { waitUntil: 'networkidle' });
    await page.evaluate(() => { try { localStorage.removeItem('alhaasfalt_doc_lang'); } catch (e) {} });
    for (const lang of langs) {
      await page.locator(`[data-doc-lang-btn="${lang}"]`).first().click();
      await page.waitForTimeout(300);
      const info = await page.evaluate((sel) => {
        const s = document.querySelector(sel);
        const form = s.querySelector('form') || s;
        // Put the top of the form (first labels) on screen, below the sticky header.
        const first = form.querySelector('label') || form;
        first.scrollIntoView({ block: 'start', behavior: 'instant' });
        window.scrollBy({ top: -140, behavior: 'instant' });
        return {
          scopeLang: s.getAttribute('lang'),
          dir: s.getAttribute('dir'),
          documentLanguage: document.querySelector('.doc-lang-hidden-input')?.value,
          labels: [...s.querySelectorAll('label')].slice(0, 5).map((l) => l.textContent.replace(/\s+/g, ' ').trim()),
        };
      }, p.scope);
      await page.waitForTimeout(200);
      const file = `${p.name}-${lang}-${w}.png`;
      await page.screenshot({ path: path.join(out, file) });
      report.push({ page: p.name, width: w, lang, file, ...info });
    }
    report.push({ page: p.name, width: w, pageErrors: errors });
    await ctx.close();
  }
}
await browser.close();
fs.writeFileSync(path.join(out, 'report.json'), JSON.stringify({ base, report }, null, 2));
console.log(JSON.stringify(report.filter((r) => r.lang || r.pageErrors.length).map((r) => r.pageErrors ? r : `${r.page} ${r.width} ${r.lang}: scopeLang=${r.scopeLang} docLang=${r.documentLanguage} | ${r.labels[0]} | ${r.labels[1]}`), null, 1));
