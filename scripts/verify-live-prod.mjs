import { chromium } from 'playwright-core';

(async () => {
  const chromePath = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
  const browser = await chromium.launch({ executablePath: chromePath, headless: true });
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });

  const consoleErrors = [];
  page.on('console', msg => {
    if (msg.type() === 'error') consoleErrors.push(msg.text());
  });

  console.log('Navigating to live production...');
  await page.goto('https://www.al-haasfalt.com/odeon/?pass=121213', { waitUntil: 'networkidle', timeout: 35000 });

  const btnText = await page.evaluate(() => {
    const el = document.getElementById('btn-lock-forward-test');
    return el ? { text: el.innerText.trim(), disabled: el.disabled } : null;
  });
  console.log('Live production freeze button:', btnText);

  const headerBtnText = await page.evaluate(() => {
    const el = document.getElementById('btn-lock-forward-test-header');
    return el ? { text: el.innerText.trim(), disabled: el.disabled } : null;
  });
  console.log('Live production header freeze button:', headerBtnText);

  const timelineHtml = await page.evaluate(() => {
    const el = document.getElementById('timeline-slots-grid');
    return el ? el.innerHTML : '';
  });
  console.log('Has prediction row in cards:', timelineHtml.includes('חיזוי:'));
  console.log('Has "אין חיזוי מוקפא":', timelineHtml.includes('אין חיזוי מוקפא'));
  console.log('Has actual result row:', timelineHtml.includes('תוצאה אמיתית:'));

  console.log('Console errors count:', consoleErrors.length);
  if (consoleErrors.length > 0) console.log('Errors:', consoleErrors);

  await page.screenshot({ path: 'C:/Users/USER/.gemini/antigravity/brain/6a345e33-229b-4ab2-9f66-291ff478d3f4/live_production_stage1_to_4_verified.png' });
  console.log('Live production screenshot saved successfully.');

  await browser.close();
})().catch(console.error);

