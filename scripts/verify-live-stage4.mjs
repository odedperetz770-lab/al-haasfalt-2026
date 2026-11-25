import { chromium } from 'playwright-core';
import fs from 'fs';
import path from 'path';

async function main() {
  const browser = await chromium.launch({
    executablePath: 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
    headless: true
  });
  const page = await browser.newPage({ viewport: { width: 1400, height: 1100 } });

  await page.goto('https://al-haasfalt.com/odeon/?pass=121213', { waitUntil: 'networkidle' });
  await page.waitForTimeout(4000);

  const rows = await page.$$eval('#frozen-predictions-table-body tr', trs => {
    return trs.map(tr => Array.from(tr.querySelectorAll('td')).map(td => td.textContent.trim()));
  });
  console.log(`Frozen rows rendered in #frozen-predictions-table-body: ${rows.length}`);
  for (const r of rows) {
    console.log('Row:', r.join(' | '));
  }

  await browser.close();
}

main().catch(err => {
  console.error(err);
  process.exit(1);
});
