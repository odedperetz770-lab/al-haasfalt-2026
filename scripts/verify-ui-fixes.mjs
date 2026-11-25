import { chromium } from 'playwright-core';
import http from 'http';
import fs from 'fs';
import path from 'path';

const chromePath = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const publicDir = path.resolve('public');
const mimeTypes = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.svg': 'image/svg+xml'
};

const server = http.createServer((req, res) => {
  let reqPath = req.url.split('?')[0];
  if (reqPath === '/' || reqPath === '/odeon' || reqPath === '/odeon/') {
    reqPath = '/odeon/index.html';
  }
  if (reqPath === '/odeon/api/dashboard-view' || reqPath === '/api/dashboard-view') {
    const html = fs.readFileSync(path.join(publicDir, 'odeon/dashboard-view.html'), 'utf8');
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
    return res.end(html);
  }
  // Strip leading slash
  let cleanPath = reqPath.replace(/^\//, '');
  if (!cleanPath.startsWith('odeon/')) {
    cleanPath = 'odeon/' + cleanPath;
  }
  const filePath = path.join(publicDir, cleanPath);
  
  if (fs.existsSync(filePath) && fs.statSync(filePath).isFile()) {
    const ext = path.extname(filePath).toLowerCase();
    res.writeHead(200, { 'Content-Type': mimeTypes[ext] || 'application/octet-stream' });
    res.end(fs.readFileSync(filePath));
  } else {
    console.log('404 for:', req.url, '-> filePath:', filePath);
    res.writeHead(404);
    res.end('Not found');
  }
});

server.listen(8089, async () => {
  console.log('Test server listening on http://localhost:8089');
  const browser = await chromium.launch({ executablePath: chromePath, headless: true });
  const context = await browser.newContext({ viewport: { width: 1400, height: 1000 } });
  const page = await context.newPage();
  page.on('console', msg => {
    if (msg.type() === 'error' || msg.text().includes('error')) console.log('BROWSER LOG:', msg.text());
  });
  page.on('pageerror', err => console.log('PAGE ERROR:', err.message));

  try {
    await page.goto('http://localhost:8089/odeon/index.html?pass=121213', { waitUntil: 'networkidle' });
    await page.waitForTimeout(3000);

    // 1. Verify Day selector and header badge
    const headerBadgeText = await page.evaluate(() => {
      const el = document.getElementById('active-day-header-badge');
      return el ? el.textContent.trim() : '';
    });
    console.log('Header badge text:', headerBadgeText);

    const selectOptions = await page.evaluate(() => {
      const opts = Array.from(document.querySelectorAll('#real-day-select option'));
      return opts.map(o => ({ value: o.value, text: o.textContent.trim() }));
    });
    console.log('Real day select options:', selectOptions.slice(0, 3));

    // 2. Verify completed draw without frozen prediction (e.g. #53884)
    const draw53884Box = await page.evaluate(() => {
      const el = document.querySelector('[data-draw-id="#53884"]');
      if (!el) return null;
      return {
        text: el.innerText,
        hasPnl5: !!el.querySelector('.draw-pnl-5nis'),
        hasPnl10: !!el.querySelector('.draw-pnl-10nis'),
        hasFrozenCardText: el.innerText.includes('אין חיזוי מוקפא'),
        hasHitsText: el.innerText.includes('פגיעות'),
        hasShekelSign: el.innerText.includes('₪')
      };
    });
    console.log('Draw #53884 box audit:', draw53884Box);

    // 3. Verify timeline daily summary
    const dailySummaryText = await page.evaluate(() => {
      const el = document.getElementById('timeline-daily-pnl-row');
      return el ? el.innerText.trim() : '';
    });
    console.log('Timeline daily summary text:', dailySummaryText);

    // 4. Verify accordion 4 (Walk-Forward) and Booster Lift
    const wfSummaryText = await page.evaluate(() => {
      const el = document.getElementById('acc-bar-wf-summary');
      return el ? el.textContent.trim() : '';
    });
    console.log('Walk-Forward accordion summary:', wfSummaryText);

    const boosterSummaryText = await page.evaluate(() => {
      const el = document.getElementById('acc-bar-booster-summary');
      return el ? el.textContent.trim() : '';
    });
    console.log('Booster accordion summary:', boosterSummaryText);

    const perfCombAcc = await page.evaluate(() => {
      const el = document.getElementById('perf-comb-acc');
      return el ? el.textContent.trim() : '';
    });
    console.log('Perf comb acc KPI:', perfCombAcc);

    const liftClubs = await page.evaluate(() => {
      const el = document.getElementById('tournament-lift-clubs');
      return el ? el.textContent.trim() : '';
    });
    const liftHearts = await page.evaluate(() => {
      const el = document.getElementById('tournament-lift-hearts');
      return el ? el.textContent.trim() : '';
    });
    console.log('Tournament lift clubs:', liftClubs);
    console.log('Tournament lift hearts:', liftHearts);

    // 5. Screenshot verification
    const screenshotPath = path.resolve('scripts/ui_fixes_local_verified.png');
    await page.screenshot({ path: screenshotPath, fullPage: false });
    console.log('Screenshot saved to:', screenshotPath);

    // Copy screenshot to artifact directory
    const artifactPath = 'C:\\Users\\USER\\.gemini\\antigravity\\brain\\6a345e33-229b-4ab2-9f66-291ff478d3f4\\ui_fixes_local_verified.png';
    fs.copyFileSync(screenshotPath, artifactPath);

    // Check assertions
    const asserts = [
      { name: 'Day selector has Tuesday / 10/11', pass: headerBadgeText.includes('10/11') && (headerBadgeText.includes("יום ג'") || headerBadgeText.includes("יום שלישי")) },
      { name: 'Completed draw #53884 has NO 5 NIS PnL', pass: draw53884Box && !draw53884Box.hasPnl5 },
      { name: 'Completed draw #53884 has NO 10 NIS PnL', pass: draw53884Box && !draw53884Box.hasPnl10 },
      { name: 'Completed draw #53884 has NO hits count text', pass: draw53884Box && !draw53884Box.hasHitsText },
      { name: 'Completed draw #53884 has NO shekel sign', pass: draw53884Box && !draw53884Box.hasShekelSign },
      { name: 'Completed draw #53884 shows "אין חיזוי מוקפא"', pass: draw53884Box && draw53884Box.hasFrozenCardText },
      { name: 'Timeline daily summary shows zero-state text', pass: dailySummaryText.includes('אין עדיין הגרלות עם חיזוי מוקפא') && !dailySummaryText.includes('₪') },
      { name: 'Walk-Forward summary is "לא נמדד עדיין"', pass: wfSummaryText.includes('לא נמדד עדיין') },
      { name: 'Booster lift is "לא נמדד עדיין"', pass: boosterSummaryText.includes('לא נמדד עדיין') && liftHearts.includes('לא נמדד עדיין') }
    ];

    console.log('\n--- ASSERTION SUMMARY ---');
    let allPassed = true;
    for (const a of asserts) {
      console.log(`${a.pass ? '✅' : '❌'} ${a.name}`);
      if (!a.pass) allPassed = false;
    }

    if (allPassed) {
      console.log('\n🎉 ALL 4 REQUIREMENTS VERIFIED LOCALLY!');
    } else {
      console.error('\n⚠️ SOME ASSERTIONS FAILED');
      process.exitCode = 1;
    }
  } catch (err) {
    console.error('Error during verification:', err);
    process.exitCode = 1;
  } finally {
    await browser.close();
    server.close();
  }
});
