import fs from 'node:fs';
import path from 'node:path';
import { chromium } from 'playwright-core';
// Screenshots + DOM facts for the stage-3 CV page. Usage: node scripts/cv-stage3-shots.mjs <base> <out>
const base = (process.argv[2] || 'https://al-haasfalt.com').replace(/\/$/, '');
const out = path.resolve(process.argv[3] || 'docs/design/stage3-2026-11-12/before');
fs.mkdirSync(out, { recursive: true });
const browser = await chromium.launch({ channel: 'chrome', headless: true });
const facts = {};
for (const w of [390, 1280]) {
  const ctx = await browser.newContext({ viewport: { width: w, height: w < 768 ? 844 : 900 }, locale: 'he-IL' });
  const page = await ctx.newPage();
  const errs = []; page.on('pageerror', (e) => errs.push(String(e)));
  await page.goto(base + '/services/cv-custom/?mode=scratch', { waitUntil: 'networkidle' });
  await page.waitForTimeout(1500);
  const c = page.locator('#cookie-consent-banner button').filter({ hasText: 'סגירה' });
  if (await c.count()) await c.first().click().catch(() => {});
  await page.screenshot({ path: path.join(out, `top-${w}.png`) });
  await page.locator('#cv-unified-form').screenshot({ path: path.join(out, `form-he-${w}.png`) }).catch(() => {});
  for (const lang of ['en', 'ar']) {
    await page.locator(`input[name="lang"][value="${lang}"]`).check({ force: true });
    await page.waitForTimeout(800);
    await page.locator('#cv-unified-form').screenshot({ path: path.join(out, `form-${lang}-${w}.png`) }).catch(() => {});
    facts[`${w}-${lang}`] = await page.evaluate(() => ({
      checkedLang: document.querySelector('input[name="lang"]:checked')?.value,
      body: document.body.innerText.slice(0, 0),
    }));
  }
  facts[`${w}-errors`] = errs;
  await ctx.close();
}
fs.writeFileSync(path.join(out, 'facts.json'), JSON.stringify(facts, null, 2));
await browser.close();
console.log(JSON.stringify(facts));
