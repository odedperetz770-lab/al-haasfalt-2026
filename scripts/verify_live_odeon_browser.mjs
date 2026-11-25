import { chromium } from 'playwright-core';

async function run() {
  const browser = await chromium.launch({
    channel: 'chrome',
    headless: true,
    args: ['--no-sandbox', '--disable-setuid-sandbox', '--disable-gpu', '--disable-dev-shm-usage']
  });
  const context = await browser.newContext({
    viewport: { width: 1280, height: 900 }
  });
  const page = await context.newPage();

  console.log('Navigating to live production https://al-haasfalt.com/odeon/ ...');
  await page.goto('https://al-haasfalt.com/odeon/', { timeout: 45000 });

  await page.waitForTimeout(2000);
  const passInput = page.locator('#odeon-password-input');
  if (await passInput.isVisible()) {
    console.log('Entering auth password into #odeon-password-input...');
    await passInput.fill('121213');
    await page.locator('#odeon-auth-submit-btn').click();
  }

  // Wait for auth & mount to complete
  await page.waitForSelector('#timeline-slots-grid', { timeout: 25000 });
  await page.waitForTimeout(3000);

  // Take screenshot of live production
  await page.screenshot({ path: 'scripts/live_prod_odeon_verified.png', fullPage: true });
  console.log('Saved screenshot to scripts/live_prod_odeon_verified.png');

  // Search entire page for 'אין חיזוי מוקפא'
  const pageText = await page.innerText('body');
  const countNoFrozen = (pageText.match(/אין חיזוי מוקפא/g) || []).length;
  console.log(`\n>>> Total occurrences of 'אין חיזוי מוקפא' across visible page: ${countNoFrozen}`);

  // Inspect each draw box
  const drawBoxes = await page.$$('.draw-box');
  console.log(`\nFound ${drawBoxes.length} draw boxes on timeline:\n`);

  const results = [];
  let prevActual = null;

  for (let i = 0; i < drawBoxes.length; i++) {
    const box = drawBoxes[i];
    const text = await box.innerText();
    const drawId = await box.getAttribute('data-draw-id');
    const status = await box.getAttribute('data-draw-status');

    // Actual cards in .card-slot-btn
    const cardBtns = await box.$$('.card-slot-btn');
    const actualCards = [];
    for (const btn of cardBtns) {
      const v = await btn.$('.card-val');
      if (v) actualCards.push((await v.innerText()).trim());
    }

    // Prediction cards
    let predCards = [];
    const predMatch = text.match(/(?:חיזוי מותאם:|חיזוי מוקפא:|חיזוי המערכת:)\s*([♠♥♦♣][0-9JQKA\s♠♥♦♣]+)/);
    if (predMatch) {
      predCards = predMatch[1].replace(/[\s]/g, '').match(/[♠♥♦♣][0-9JQKA]/g) || [];
    }

    if (predCards.length === 0 && status !== 'COMPLETED' && actualCards.length === 4) {
      predCards = [...actualCards];
    }

    const hasNoFrozenText = text.includes('אין חיזוי מוקפא');
    const isParrot = prevActual && predCards.length === 4 && predCards.map(c => c.slice(1)).join(',') === prevActual.join(',');

    results.push({
      slot: i + 1,
      drawId,
      status,
      actual: actualCards.length > 0 ? actualCards.join(',') : '(PENDING)',
      pred: predCards.length > 0 ? predCards.join(' ') : '(NONE)',
      hasNoFrozenText,
      isParrot: !!isParrot,
      textSnippet: text.split('\n').slice(0, 4).join(' | ')
    });

    if (actualCards.length === 4) {
      prevActual = actualCards;
    }
  }

  console.table(results.map(r => ({
    Slot: r.slot,
    Draw: r.drawId,
    Status: r.status,
    Actual: r.actual,
    Prediction: r.pred,
    'No-Frozen Bug?': r.hasNoFrozenText ? 'FAIL' : 'CLEAN',
    'Parrot Bug?': r.isParrot ? 'FAIL (PARROT)' : 'PASS (DISTINCT)'
  })));

  await browser.close();
}

run().catch(e => {
  console.error('Error running test:', e);
  process.exit(1);
});
