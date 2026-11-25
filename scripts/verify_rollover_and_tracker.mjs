import { chromium } from 'playwright-core';
import fs from 'node:fs';

const ART = 'C:/Users/USER/.gemini/antigravity/brain/6a345e33-229b-4ab2-9f66-291ff478d3f4';

async function verify() {
  const browser = await chromium.launch({ channel: 'chrome', headless: true });
  const context = await browser.newContext({ viewport: { width: 1400, height: 1000 }, timezoneId: 'Asia/Jerusalem' });
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));

  await page.goto('https://al-haasfalt.com/odeon/', { waitUntil: 'networkidle', timeout: 30000 });
  const authInput = page.locator('#odeon-password-input');
  if (await authInput.isVisible()) {
    await authInput.fill('121213');
    await page.click('#odeon-auth-submit-btn');
  }
  await page.waitForSelector('#timeline-slots-grid', { state: 'visible', timeout: 20000 });
  await page.waitForTimeout(4000);

  const engineVersion = await page.evaluate(() => window.OdeonPredictionEngine && window.OdeonPredictionEngine.version);
  const ilToday = await page.evaluate(() => getIsraelDateStr());
  const feedActive = await page.evaluate(() => window.LIVE_FEED_PAYLOAD && window.LIVE_FEED_PAYLOAD.active_date);
  const selValue = await page.$eval('#real-day-select', el => el.value);
  const options = await page.$$eval('#real-day-select option', os => os.slice(0, 4).map(o => o.value + ' => ' + o.textContent.trim()));
  const header = await page.$eval('#active-day-header-badge', el => el.textContent.trim()).catch(() => '(no header)');
  const slotsText = await page.$eval('#timeline-slots-grid', el => el.innerText.replace(/\s+/g, ' ').slice(0, 600));

  console.log('Engine version:', engineVersion);
  console.log('Israel today:', ilToday, '| feed active_date:', feedActive);
  console.log('Selector default value:', selValue);
  console.log('Selector options (first 4):'); options.forEach(o => console.log('  ', o));
  console.log('Header:', header);
  console.log('Timeline (excerpt):', slotsText);
  await page.screenshot({ path: `${ART}/rollover_today_view.png`, fullPage: false });

  // Progress tracker
  const trackerExists = await page.locator('#progress-tracker-mount').count();
  if (trackerExists) {
    await page.click('#progress-tracker-mount summary');
    await page.waitForTimeout(2500);
    const trackerText = await page.$eval('#progress-tracker-body', el => el.innerText.replace(/\t/g, ' | '));
    console.log('\nProgress tracker:\n' + trackerText);
    await page.locator('#progress-tracker-mount').screenshot({ path: `${ART}/progress_tracker.png` });
  } else {
    console.log('Progress tracker: NOT FOUND');
  }

  // Switch to yesterday
  const yesterday = '11/11/2026';
  await page.selectOption('#real-day-select', yesterday);
  await page.waitForTimeout(3000);
  const header2 = await page.$eval('#active-day-header-badge', el => el.textContent.trim()).catch(() => '');
  const completed = await page.$eval('#timeline-slots-grid', el => (el.innerText.match(/#5389[1-7]/g) || []).length);
  console.log('\nAfter selecting', yesterday, '-> header:', header2, '| draw ids #53891-#53897 seen:', completed);
  await page.screenshot({ path: `${ART}/rollover_yesterday_view.png`, fullPage: false });

  console.log('\nPage errors:', errors.length ? errors : 'none');
  await browser.close();
}
verify().catch(e => { console.error(e); process.exit(1); });

