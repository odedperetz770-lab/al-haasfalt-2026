import { chromium } from 'playwright-core';

async function verify() {
  const browser = await chromium.launch({
    channel: 'chrome',
    headless: true,
    args: ['--no-sandbox', '--disable-gpu', '--disable-setuid-sandbox']
  });
  const context = await browser.newContext({ viewport: { width: 1280, height: 900 } });
  const page = await context.newPage();

  console.log('Navigating to https://al-haasfalt.com/odeon/ ...');
  await page.goto('https://al-haasfalt.com/odeon/?cb=' + Date.now(), { timeout: 45000 });

  await page.waitForTimeout(2000);
  const passInput = page.locator('#odeon-password-input');
  if (await passInput.isVisible()) {
    console.log('Authenticating...');
    await passInput.fill('121213');
    await page.locator('#odeon-auth-submit-btn').click();
  }

  await page.waitForSelector('#timeline-slots-grid', { timeout: 25000 });
  await page.waitForTimeout(3000);

  const btn = await page.$('#btn-unfreeze-target-draw');
  const btnText = btn ? await btn.innerText() : 'NOT_FOUND';
  console.log('Unfreeze button in DOM:', btnText);

  const cutoffInfo = await page.$('#predictor-cutoff-info');
  const cutoffText = cutoffInfo ? await cutoffInfo.innerText() : 'NOT_FOUND';
  console.log('Predictor cutoff info:', cutoffText);

  const statusPill = await page.$('#freeze-cutoff-status-pill');
  const statusPillText = statusPill ? await statusPill.innerText() : 'NOT_FOUND';
  console.log('Freeze cutoff status pill:', statusPillText);

  await browser.close();
}

verify().catch(console.error);
