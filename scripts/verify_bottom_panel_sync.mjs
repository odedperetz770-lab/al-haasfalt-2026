import { chromium } from 'playwright-core';

(async () => {
  const browser = await chromium.launch({
    channel: 'chrome',
    headless: true,
    args: ['--no-sandbox', '--disable-gpu', '--disable-setuid-sandbox']
  });
  const context = await browser.newContext({
    viewport: { width: 1400, height: 1800 },
    userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36'
  });
  const page = await context.newPage();

  const url = `https://al-haasfalt.com/odeon/?nocache=${Date.now()}`;
  console.log(`Navigating to ${url}...`);

  await page.goto(url, { waitUntil: 'networkidle', timeout: 35000 });
  await page.waitForTimeout(2000);

  // Authenticate if password prompt is visible
  const passInput = page.locator('#odeon-password-input');
  if (await passInput.isVisible()) {
    console.log('Authenticating with 121213...');
    await passInput.fill('121213');
    await page.locator('#odeon-auth-submit-btn').click();
  }

  await page.waitForSelector('#timeline-slots-grid', { timeout: 25000 });
  await page.waitForTimeout(4000);

  // Extract Timeline Card #53897 info
  const timelineCardInfo = await page.evaluate(() => {
    const cards = Array.from(document.querySelectorAll('.timeline-slot-card'));
    const lastCard = cards[cards.length - 1];
    if (!lastCard) return null;

    const title = lastCard.querySelector('.slot-header')?.innerText || '';
    const text = lastCard.innerText || '';
    return { title, text };
  });

  console.log('--- Timeline Card 7 (#53897) ---');
  console.log(timelineCardInfo?.text.slice(0, 300));

  // Extract Bottom Panel info
  const bottomPanelInfo = await page.evaluate(() => {
    const mount = document.getElementById('draw8-predictor-mount');
    if (!mount) return null;

    const header = mount.querySelector('span[style*="font-size: 1.08rem"]')?.innerText || '';
    const badge = mount.querySelector('#freeze-cutoff-status-pill')?.innerText || '';
    const actualSubInfo = mount.querySelector('div[style*="color: #cbd5e1"]')?.innerText || '';

    const heroCards = Array.from(mount.querySelectorAll('.hero-prediction-card')).map(card => {
      const suit = card.querySelector('.suit-name')?.innerText || '';
      const symbol = card.querySelector('span[style*="font-size: 1.35rem"]')?.innerText || '';
      const predicted = card.querySelector('.predicted-card')?.innerText.trim() || '';
      const backup = card.querySelector('.backup-row strong')?.innerText.trim() || '';
      const conf = card.querySelector('.confidence-val strong')?.innerText.trim() || '';
      const hitBadge = card.querySelector('span[style*="background: #16a34a"]')?.innerText.trim() || '';
      const actualLine = card.querySelector('div[style*="margin-top: 5px"]')?.innerText.trim() || '';
      const isGreenBorder = card.getAttribute('style')?.includes('border: 2.5px solid #22c55e') || card.getAttribute('style')?.includes('22c55e');

      return { suit, symbol, predicted, backup, conf, hitBadge, actualLine, isGreenBorder };
    });

    const ticketBox = mount.querySelector('div[style*="background: rgba(0, 0, 0, 0.65)"]')?.innerText || '';

    return { header, badge, actualSubInfo, heroCards, ticketBox };
  });

  console.log('\n--- Bottom Predictor Panel ---');
  console.log('Header:', bottomPanelInfo?.header);
  console.log('Badge:', bottomPanelInfo?.badge);
  console.log('Hero Cards:');
  console.table(bottomPanelInfo?.heroCards);
  console.log('Ticket Box Summary:');
  console.log(bottomPanelInfo?.ticketBox);

  // Capture full page screenshot
  const screenshotPath = 'C:/Users/USER/.gemini/antigravity/brain/6a345e33-229b-4ab2-9f66-291ff478d3f4/bottom_panel_sync_verified.png';
  await page.screenshot({ path: screenshotPath, fullPage: true });
  console.log(`\nScreenshot captured at: ${screenshotPath}`);

  // Assertions
  const headerCorrect = Boolean(bottomPanelInfo?.header.includes('סיכום הגרלת היעד #53897') && bottomPanelInfo?.header.includes('הסתיימה'));
  const cardsCorrect =
    bottomPanelInfo?.heroCards[0]?.predicted === '7' &&
    bottomPanelInfo?.heroCards[1]?.predicted === 'K' &&
    bottomPanelInfo?.heroCards[2]?.predicted === 'K' &&
    bottomPanelInfo?.heroCards[3]?.predicted === 'J';

  const backupsCorrect =
    bottomPanelInfo?.heroCards[0]?.backup === 'A' &&
    bottomPanelInfo?.heroCards[1]?.backup === 'Q' &&
    bottomPanelInfo?.heroCards[2]?.backup === '9' &&
    bottomPanelInfo?.heroCards[3]?.backup === '7';

  const spadeHit = Boolean(bottomPanelInfo?.heroCards[3]?.hitBadge.includes('פגיעה ישירה') || bottomPanelInfo?.heroCards[3]?.isGreenBorder);

  console.log('\n--- VERIFICATION CHECKS ---');
  console.log('1. Header has completed target draw #53897:', headerCorrect ? '✅ PASS' : '❌ FAIL');
  console.log('2. Predicted Top-1 cards [♣7, ♦K, ♥K, ♠J]:', cardsCorrect ? '✅ PASS' : '❌ FAIL');
  console.log('3. Predicted Top-2 cards [♣A, ♦Q, ♥9, ♠7]:', backupsCorrect ? '✅ PASS' : '❌ FAIL');
  console.log('4. ♠J highlighted in green with hit badge:', spadeHit ? '✅ PASS' : '❌ FAIL');

  await browser.close();

  if (!headerCorrect || !cardsCorrect || !backupsCorrect || !spadeHit) {
    console.error('VERIFICATION FAILED!');
    process.exit(1);
  } else {
    console.log('\n🎉 ALL LIVE PRODUCTION VERIFICATION CHECKS PASSED 100%!');
  }
})();
