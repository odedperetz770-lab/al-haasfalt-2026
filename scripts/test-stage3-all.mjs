import { chromium } from 'playwright-core';
import http from 'http';
import fs from 'fs';
import path from 'path';

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.csv': 'text/csv; charset=utf-8'
};

const server = http.createServer((req, res) => {
  let reqPath = req.url.split('?')[0];
  if (reqPath === '/' || reqPath === '/odeon' || reqPath === '/odeon/') reqPath = '/odeon/index.html';
  if (reqPath.startsWith('/odeon/api/dashboard-view')) {
    const dbHtml = fs.readFileSync('public/odeon/dashboard-view.html', 'utf8');
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
    return res.end(dbHtml);
  }
  const filePath = path.join(process.cwd(), 'public', reqPath.replace(/^\//, ''));
  if (fs.existsSync(filePath) && fs.statSync(filePath).isFile()) {
    const ext = path.extname(filePath);
    res.writeHead(200, { 'Content-Type': MIME_TYPES[ext] || 'text/plain' });
    return res.end(fs.readFileSync(filePath));
  }
  res.writeHead(404);
  res.end('Not found: ' + reqPath);
});

server.listen(3377, async () => {
  console.log('Test server listening on http://127.0.0.1:3377');
  const browser = await chromium.launch({ executablePath: 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe', headless: true });
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });

  page.on('console', msg => {
    if (msg.type() === 'error') console.log('[BROWSER ERROR]', msg.text());
  });

  // --- Step 3a: Simulate time BEFORE cutoff (18:40), freeze a sample prediction ---
  console.log('\n--- Running Step 3a: Freeze before cutoff (18:40) ---');
  await page.addInitScript(() => {
    window.ODEON_SIMULATED_ISRAEL_TIME = '18:40';
  });

  await page.goto('http://127.0.0.1:3377/odeon/?pass=121213', { waitUntil: 'networkidle' });

  // Verify button is active before cutoff
  const btnBefore = await page.evaluate(() => {
    const btn = document.getElementById('btn-lock-forward-test');
    return { text: btn.innerText.trim(), disabled: btn.disabled };
  });
  console.log('Button before cutoff (18:40):', btnBefore);

  // Click freeze
  await page.evaluate(async () => {
    await window.lockForwardTestToday();
  });
  await page.waitForTimeout(1000);

  // Verify ledger entry
  const ledgerState = await page.evaluate(() => {
    const records = JSON.parse(localStorage.getItem('odeon_frozen_predictions') || '[]');
    const r = records[0];
    const hash = r ? (r.sha256Hash || r.hash || '') : '';
    return {
      count: records.length,
      drawId: r ? r.drawId : null,
      date: r ? r.date : null,
      frozenAt: r ? r.frozenAt : null,
      sha256Hash: hash,
      hashValid: /^[a-f0-9]{64}$/i.test(hash)
    };
  });
  console.log('Sample freeze ledger state:', ledgerState);

  await page.screenshot({ path: 'C:/Users/USER/.gemini/antigravity/brain/6a345e33-229b-4ab2-9f66-291ff478d3f4/stage3a_sample_freeze_ledger.png' });
  console.log('Saved screenshot 3a.');

  // --- Step 3b: Simulate time AFTER cutoff (19:05) ---
  console.log('\n--- Running Step 3b: Cutoff blocked after 19:00 (19:05) ---');
  await page.evaluate(() => {
    window.ODEON_SIMULATED_ISRAEL_TIME = '19:05';
    // Clear local storage so it tests fresh attempt after cutoff
    localStorage.removeItem('odeon_frozen_predictions');
    window.FROZEN_RECORDS_CACHE = [];
    if (typeof fetchAndRenderFrozenTable === 'function') fetchAndRenderFrozenTable();
    if (typeof renderAll === 'function') renderAll();
  });
  await page.waitForTimeout(500);

  const btnAfter = await page.evaluate(() => {
    const btn = document.getElementById('btn-lock-forward-test');
    const hBtn = document.getElementById('btn-lock-forward-test-header');
    return {
      main: { text: btn.innerText.trim(), disabled: btn.disabled },
      header: { text: hBtn.innerText.trim(), disabled: hBtn.disabled }
    };
  });
  console.log('Button after cutoff (19:05):', btnAfter);

  // Try clicking it and ensure it blocks
  const clickBlockedResult = await page.evaluate(async () => {
    await window.lockForwardTestToday();
    const records = JSON.parse(localStorage.getItem('odeon_frozen_predictions') || '[]');
    return { recordsCount: records.length };
  });
  console.log('After clicking blocked button, records in ledger:', clickBlockedResult.recordsCount);

  await page.screenshot({ path: 'C:/Users/USER/.gemini/antigravity/brain/6a345e33-229b-4ab2-9f66-291ff478d3f4/stage3b_cutoff_blocked_1905.png' });
  console.log('Saved screenshot 3b.');

  // --- Step 3c: Add new draw to feed and check auto-update ---
  console.log('\n--- Running Step 3c: Ingest new draw (#53883) and check auto-update ---');
  await page.evaluate(() => {
    const feed = window.LIVE_FEED_PAYLOAD;
    if (feed && Array.isArray(feed.today_schedule)) {
      const targetSlot = feed.today_schedule.find(s => s.draw_id === '#53883' || s.draw_number === 53883);
      if (targetSlot) {
        targetSlot.status = 'COMPLETED';
        targetSlot.cards = ['8', '9', '10', 'J'];
      }
    }
    // Re-render
    if (typeof renderAll === 'function') renderAll();
  });
  await page.waitForTimeout(500);

  const slotStatus53883 = await page.evaluate(() => {
    const el = document.querySelector('[data-draw-id="#53883"], [data-draw-id="53883"]');
    return el ? {
      status: el.getAttribute('data-draw-status'),
      text: el.innerText.replace(/\s+/g, ' ')
    } : null;
  });
  console.log('Draw #53883 status after feed update:', slotStatus53883 ? slotStatus53883.status : 'not found');

  await page.screenshot({ path: 'C:/Users/USER/.gemini/antigravity/brain/6a345e33-229b-4ab2-9f66-291ff478d3f4/stage3c_feed_autoupdate_53883.png' });
  console.log('Saved screenshot 3c.');

  // --- Step 3d: Clean sample records, ledger strictly empty ---
  console.log('\n--- Running Step 3d: Clean all test records ---');
  await page.evaluate(() => {
    localStorage.removeItem('odeon_frozen_predictions');
    window.FROZEN_RECORDS_CACHE = [];
    if (typeof fetchAndRenderFrozenTable === 'function') fetchAndRenderFrozenTable();
    if (typeof renderAll === 'function') renderAll();
  });
  await page.waitForTimeout(500);

  const cleanLedger = await page.evaluate(() => {
    return {
      localStorage: localStorage.getItem('odeon_frozen_predictions'),
      cache: window.FROZEN_RECORDS_CACHE
    };
  });
  console.log('Clean ledger verification:', cleanLedger);

  await page.screenshot({ path: 'C:/Users/USER/.gemini/antigravity/brain/6a345e33-229b-4ab2-9f66-291ff478d3f4/stage3d_clean_ledger_verified.png' });
  console.log('Saved screenshot 3d.');

  await browser.close();
  server.close();
});
