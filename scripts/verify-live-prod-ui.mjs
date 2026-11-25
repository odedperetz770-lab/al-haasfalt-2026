import { chromium } from 'playwright-core';

async function main() {
  const browser = await chromium.launch({
    executablePath: 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
    headless: true
  });
  const page = await browser.newPage({ viewport: { width: 1400, height: 1000 } });
  await page.goto('https://al-haasfalt.com/odeon/?pass=121213', { waitUntil: 'networkidle' });
  await page.waitForTimeout(3000);

  const audit = await page.evaluate(() => {
    const header = document.getElementById('active-day-header-badge')?.textContent?.trim();
    const summary = document.getElementById('timeline-daily-pnl-row')?.textContent?.trim();
    const wf = document.getElementById('acc-bar-wf-summary')?.textContent?.trim();
    const liftClubs = document.getElementById('tournament-lift-clubs')?.textContent?.trim();
    const drawEl = document.querySelector('[data-draw-id="#53884"]');
    return {
      header,
      summary,
      wf,
      liftClubs,
      draw53884: drawEl ? {
        text: drawEl.innerText,
        hasNoFrozenText: drawEl.innerText.includes('אין חיזוי מוקפא'),
        hasShekels: drawEl.innerText.includes('₪'),
        hasHits: drawEl.innerText.includes('פגיעות')
      } : null
    };
  });
  console.log('LIVE PRODUCTION AUDIT RESULT:', JSON.stringify(audit, null, 2));

  await page.screenshot({ path: 'scripts/live_prod_ui_fixes_verified.png' });
  console.log('Screenshot successfully saved to scripts/live_prod_ui_fixes_verified.png');
  await browser.close();
}

main().catch(err => {
  console.error(err);
  process.exit(1);
});

