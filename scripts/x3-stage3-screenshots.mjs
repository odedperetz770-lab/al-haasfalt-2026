import fs from 'node:fs';
import path from 'node:path';
import { chromium } from 'playwright-core';

// X3 stage 3: the CV pages (ATS panel, sticky bar on mobile, upgrade button, new templates).
// Usage: node scripts/x3-stage3-screenshots.mjs <base-url> <out-dir> [--interact]
// --interact (local only): fills a few fields and clicks "✨ שדרג להישג מדיד" on /services/cv/.
// Saves screenshots per page and width, plus page errors and console errors.
const base = (process.argv[2] || 'https://al-haasfalt.com').replace(/\/$/, '');
const out = path.resolve(process.argv[3] || 'docs/design/x3-stage-3/live');
const interact = process.argv.includes('--interact');
fs.mkdirSync(out, { recursive: true });

const pages = [
  { name: 'cv', url: '/services/cv/' },
  { name: 'cv-custom', url: '/services/cv-custom/' },
  { name: 'executive', url: '/services/executive-resume/' },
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
    const checks = await page.evaluate(() => ({
      atsPanel: !!document.querySelector('[data-cv-ats-panel], [id$="ats-panel"], .cv-ats-panel'),
      paymentBox: !!document.querySelector('[data-payment-gate], [id*="payment"], [class*="payment"]'),
      wordAI: /בינה מלאכותית/.test(document.querySelector('[data-cv-ats-panel], .cv-ats-panel')?.textContent || ''),
    }));
    await page.screenshot({ path: path.join(out, `${p.name}-${w}.png`) });

    if (interact && p.name === 'cv') {
      // Close the cookie notice (the "סגירה" choice) so it doesn't cover the bottom of the screen.
      const closeCookies = page.getByRole('button', { name: 'סגירה', exact: true });
      if (await closeCookies.count()) await closeCookies.first().click().catch(() => {});
      await page.locator('#cvp-name').fill('ישראלי ישראלי');
      await page.locator('#cvp-role').fill('סוכן מכירות שטח B2B');
      await page.locator('#cvp-email').fill('israel.sample@example.com');
      const ach = page.locator('textarea[name="whAchievements"]').first();
      if (await ach.count()) {
        if (!(await ach.isVisible())) {
          // Work history is on a later wizard step: reveal its step for the check.
          await page.evaluate(() => document.querySelectorAll('[data-step-panel]').forEach((s) => { s.classList.remove('hidden'); s.classList.add('flex'); }));
        }
        await ach.fill('פתחתי לקוחות חדשים באזור הצפון והגדלתי את המכירות');
        await ach.scrollIntoViewIfNeeded();
        await page.getByRole('button', { name: /שדרג להישג מדיד/ }).first().click();
        await page.waitForTimeout(1500);
        await page.screenshot({ path: path.join(out, `cv-upgrade-${w}.png`) });
      }
      if (w < 768) {
        await page.locator('#cvp-name').scrollIntoViewIfNeeded();
        // No field focused: the site's bottom menu is shown, the ATS bar must sit above it.
        await page.evaluate(() => (document.activeElement instanceof HTMLElement) && document.activeElement.blur());
        await page.waitForTimeout(600);
        await page.screenshot({ path: path.join(out, `cv-sticky-${w}.png`) });
      } else {
        await page.locator('#cv-col-preview').scrollIntoViewIfNeeded();
        await page.screenshot({ path: path.join(out, `cv-panel-${w}.png`) });
      }
    }
    report.push({ page: p.name, width: w, status: res?.status(), checks, errors });
    await ctx.close();
  }
}
for (const id of ['junior', 'hybrid']) {
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 } });
  const page = await ctx.newPage();
  const res = await page.goto(`${base}/cv-preview/${id}.html`, { waitUntil: 'networkidle' });
  await page.screenshot({ path: path.join(out, `template-${id}.png`), fullPage: true });
  report.push({ page: `cv-preview/${id}`, width: 1280, status: res?.status(), errors: [] });
  await ctx.close();
}
await browser.close();
fs.writeFileSync(path.join(out, 'report.json'), JSON.stringify({ base, report }, null, 2));
console.log(JSON.stringify(report, null, 1));
