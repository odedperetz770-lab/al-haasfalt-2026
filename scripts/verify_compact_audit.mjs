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

  // Authenticate
  const passInput = page.locator('#odeon-password-input');
  if (await passInput.isVisible()) {
    console.log('Authenticating with 121213...');
    await passInput.fill('121213');
    await page.locator('#odeon-auth-submit-btn').click();
  }

  await page.waitForSelector('#timeline-slots-grid', { timeout: 25000 });
  await page.waitForTimeout(4000);

  // Verify the compact audit section details element
  const auditSection = page.locator('details.compact-audit-section, #truth-vs-prediction-section');
  const isDetailsPresent = await auditSection.count() > 0;
  console.log('Is details section present:', isDetailsPresent ? '✅ YES' : '❌ NO');

  const isOpenByDefault = await auditSection.evaluate(el => el.hasAttribute('open'));
  console.log('Is section closed by default:', !isOpenByDefault ? '✅ YES (CLOSED)' : '❌ NO (OPEN)');

  const summaryText = await auditSection.locator('summary').innerText();
  console.log('Summary header text:', summaryText);

  // Screenshot while closed
  const screenshotClosed = 'C:/Users/USER/.gemini/antigravity/brain/6a345e33-229b-4ab2-9f66-291ff478d3f4/audit_section_closed.png';
  await page.screenshot({ path: screenshotClosed });
  console.log(`Screenshot (closed) saved at: ${screenshotClosed}`);

  // Now expand the details section
  console.log('Expanding section...');
  await auditSection.locator('summary').click();
  await page.waitForTimeout(2000);

  // Check the rows inside #truth-draws-container
  const rows = await page.evaluate(() => {
    const container = document.getElementById('truth-draws-container');
    if (!container) return [];
    return Array.from(container.querySelectorAll('.truth-draw-row')).map(r => ({
      text: r.innerText.replace(/\s+/g, ' ').trim(),
      display: window.getComputedStyle(r).display,
      height: r.offsetHeight
    }));
  });

  console.log(`\nFound ${rows.length} compact draw rows:`);
  console.table(rows);

  // Screenshot while expanded
  const screenshotOpen = 'C:/Users/USER/.gemini/antigravity/brain/6a345e33-229b-4ab2-9f66-291ff478d3f4/audit_section_expanded.png';
  await page.screenshot({ path: screenshotOpen });
  console.log(`Screenshot (expanded) saved at: ${screenshotOpen}`);

  const has7Rows = rows.length === 7;
  const allFlex = rows.every(r => r.display === 'flex');
  const compactHeight = rows.every(r => r.height < 90);
  const correctSummary = summaryText.includes('יומן אימות פרודקשן היסטורי') && summaryText.includes('Out-of-Sample Audit');

  console.log('\n--- VERIFICATION AUDIT RESULTS ---');
  console.log('1. Section is <details> and closed by default:', (!isOpenByDefault && isDetailsPresent) ? '✅ PASS' : '❌ FAIL');
  console.log('2. Summary text matches required pattern:', correctSummary ? '✅ PASS' : '❌ FAIL');
  console.log('3. Exactly 7 compact rows for today:', has7Rows ? '✅ PASS' : '❌ FAIL');
  console.log('4. All rows are horizontal flex:', allFlex ? '✅ PASS' : '❌ FAIL');
  console.log('5. Row height is compact (< 90px vs > 400px before):', compactHeight ? '✅ PASS' : '❌ FAIL');

  await browser.close();

  if (!isDetailsPresent || isOpenByDefault || !correctSummary || !has7Rows || !allFlex || !compactHeight) {
    console.error('Audit verification failed!');
    process.exit(1);
  } else {
    console.log('\n🎉 ALL COMPACT AUDIT VERIFICATION CHECKS PASSED 100%!');
  }
})();

