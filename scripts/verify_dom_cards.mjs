import { chromium } from 'playwright-core';

async function run() {
  const browser = await chromium.launch({
    channel: 'chrome',
    headless: true,
    args: ['--no-sandbox', '--disable-setuid-sandbox', '--disable-gpu']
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

  // Take screenshot
  await page.screenshot({ path: 'scripts/live_prod_dom_verified.png', fullPage: true });

  const drawBoxes = await page.$$('.draw-box');
  console.log(`\nFound ${drawBoxes.length} draw boxes on timeline:\n`);

  for (let i = 0; i < drawBoxes.length; i++) {
    const box = drawBoxes[i];
    const text = await box.innerText();
    const drawId = await box.getAttribute('data-draw-id');
    const status = await box.getAttribute('data-draw-status');

    console.log(`--- [Slot ${i + 1}] Draw: ${drawId} (${status}) ---`);
    console.log(text.split('\n').filter(l => l.trim()).join(' | '));
  }

  await browser.close();
}

run().catch(e => {
  console.error(e);
  process.exit(1);
});

