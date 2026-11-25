import { chromium } from 'playwright-core';
const base = process.argv[2] || 'https://al-haasfalt.com';
const out = process.argv[3] || 'docs/design/stage3-2026-11-12/before';
const b = await chromium.launch({ channel: 'chrome', headless: true });
for (const w of [390, 1280]) {
  const ctx = await b.newContext({ viewport: { width: w, height: w < 768 ? 844 : 900 }, locale: 'he-IL' });
  const p = await ctx.newPage();
  await p.goto(base + '/services/cv/', { waitUntil: 'networkidle' });
  await p.waitForTimeout(1500);
  await p.screenshot({ path: `${out}/cv-top-${w}.png` });
  const r = await p.evaluate(() => {
    const c = document.querySelector('input[name="cvCity"]');
    return { cityFound: !!c, cityVisible: c ? c.offsetParent !== null : null, cityId: c?.id, location: document.getElementById('cv-pv-location')?.textContent };
  });
  const city = p.locator('input[name="cvCity"]');
  if (await city.count()) { await city.first().fill('חיפה', { force: true }).catch(e => r.fillErr = String(e).slice(0, 120)); await p.waitForTimeout(400); }
  r.locationAfter = await p.evaluate(() => document.getElementById('cv-pv-location')?.textContent);
  console.log(w, JSON.stringify(r));
  await ctx.close();
}
await b.close();
