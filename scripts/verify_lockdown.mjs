import { chromium } from 'playwright-core';

async function run() {
  const url = process.argv[2] || 'https://al-haasfalt.com/odeon/';
  console.log(`Verifying Odeon at: ${url}`);

  const browser = await chromium.launch({
    channel: 'chrome',
    headless: true,
    args: ['--no-sandbox', '--disable-setuid-sandbox', '--disable-gpu']
  });

  const context = await browser.newContext({ viewport: { width: 1366, height: 900 } });
  const page = await context.newPage();

  await page.goto(url + '?cb=' + Date.now(), { timeout: 45000 });
  await page.waitForTimeout(2000);

  // Authenticate if password modal is shown
  const passInput = page.locator('#odeon-password-input');
  if (await passInput.isVisible()) {
    console.log('Authenticating...');
    await passInput.fill('121213');
    await page.locator('#odeon-auth-submit-btn').click();
  }

  await page.waitForSelector('#timeline-slots-grid', { timeout: 30000 });
  await page.waitForTimeout(3000);

  // 1. Check Header Info
  const archiveCountEl = await page.locator('#header-archive-count').innerText();
  console.log('\n[1. Header Archive Info]:', archiveCountEl);
  if (archiveCountEl.includes('הגרלה אחרונה: # ()')) {
    throw new Error('FAIL: Header archive info still shows empty draw "# ()"');
  }

  // 2. Check Health warning badge
  const warningBadge = page.locator('#health-warning-badge');
  const isWarningVisible = await warningBadge.isVisible();
  console.log('[2. Health Warning Badge Visible]:', isWarningVisible);

  // 3. Check Bottom Panel (draw8-predictor-mount)
  const bottomPanel = page.locator('#draw8-predictor-mount');
  const bottomText = await bottomPanel.innerText();
  console.log('\n[3. Bottom Panel Text]:\n', bottomText.split('\n').filter(l => l.trim()).join(' | '));

  if (bottomText.includes('נחסם: עבר מועד הסף (19:00)')) {
    throw new Error('FAIL: Bottom panel still shows blocked 19:00 cutoff message!');
  }

  // 4. Check Timeline P&L 4-Card Optimizer Grid
  const pnlRow = page.locator('#timeline-daily-pnl-row');
  const pnlText = await pnlRow.innerText();
  console.log('\n[4. Timeline Daily P&L Optimizer Grid]:\n', pnlText.split('\n').filter(l => l.trim()).join(' | '));

  const hasC1Direct = pnlText.includes('צ\'אנס 1 (ישיר 5 ₪)') || pnlText.includes('צ\'אנס 1');
  const hasC1Hedge = pnlText.includes('צ\'אנס 1 (מגודר 15 ₪)') || pnlText.includes('מגודר');
  const hasC2 = pnlText.includes('צ\'אנס 2');
  const hasC4 = pnlText.includes('צ\'אנס 4');

  console.log(`Strategies present: C1 Direct: ${hasC1Direct}, C1 Hedge: ${hasC1Hedge}, C2: ${hasC2}, C4: ${hasC4}`);

  // Take full screenshot
  await page.screenshot({ path: 'scripts/lockdown_live_verified.png', fullPage: true });
  console.log('\nScreenshot saved to scripts/lockdown_live_verified.png');

  await browser.close();
}

run().catch(e => {
  console.error(e);
  process.exit(1);
});

