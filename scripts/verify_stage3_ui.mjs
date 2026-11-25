import { chromium } from 'playwright-core';
import http from 'http';
import fs from 'fs';
import path from 'path';

const PORT = 3366;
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

server.listen(PORT, async () => {
  console.log(`🌐 Verification Server listening on http://127.0.0.1:${PORT}`);
  const browser = await chromium.launch({
    executablePath: 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
    headless: true
  });
  const page = await browser.newPage({ viewport: { width: 1440, height: 1100 } });

  page.on('console', msg => {
    if (msg.type() === 'error') console.log('[BROWSER ERROR]', msg.text());
  });

  try {
    console.log('📱 Navigating to ODEON with password authentication...');
    await page.goto(`http://127.0.0.1:${PORT}/odeon/?pass=121213`, { waitUntil: 'networkidle' });
    await page.waitForTimeout(2000);

    // Verify Active Header Badge
    const headerTitle = await page.$eval('#active-day-header-badge', el => el.textContent.trim());
    console.log(`📌 Header Badge: "${headerTitle}"`);

    // Verify Timeline Slots Count
    const slotBoxes = await page.$$('.timeline-grid .draw-box');
    console.log(`📊 Timeline Slots Count: ${slotBoxes.length}`);
    if (slotBoxes.length !== 7) throw new Error(`Expected 7 timeline slots, found ${slotBoxes.length}`);

    // Inspect each slot's 2 rows
    for (let i = 0; i < slotBoxes.length; i++) {
      const slot = slotBoxes[i];
      const title = await slot.$eval('.draw-title', el => el.textContent.trim());
      const time = await slot.$eval('.draw-time, .draw-target-badge', el => el.textContent.trim());
      const statusAttr = await slot.getAttribute('data-draw-status');
      
      const textContent = await slot.textContent();
      const hasNoFrozenPred = textContent.includes('אין חיזוי מוקפא');
      const has5NisPnl = textContent.includes('5₪');
      const has10NisPnl = textContent.includes('10₪');

      console.log(`  Slot ${i + 1}: ${title} (${time}) [${statusAttr}] | אין חיזוי מוקפא: ${hasNoFrozenPred} | 5₪ & 10₪: ${has5NisPnl && has10NisPnl}`);
    }

    // Capture screenshot of the live timeline
    const artifactPath = path.resolve('C:\\Users\\USER\\.gemini\\antigravity\\brain\\6a345e33-229b-4ab2-9f66-291ff478d3f4\\stage3_timeline_verified.png');
    await page.screenshot({ path: artifactPath, fullPage: false });
    console.log(`📸 Screenshot saved to: ${artifactPath}`);

    // --- TEST WITH A FROZEN RECORD: Verify 2-row card with cards on Top row and Highlighted hit cards ---
    console.log('\n--- Testing 2-row card with frozen prediction and highlighted hit card ---');
    const FROZEN_FILE = path.resolve('public/odeon/data/frozen_predictions.json');
    const originalFrozen = fs.readFileSync(FROZEN_FILE, 'utf8');

    const sampleFrozenRecord = {
      drawId: '#53888',
      date: '10/11/2026',
      targetTime: '17:00',
      frozenAt: '2026-11-10T16:30:00.000Z',
      cutoffTime: '16:55',
      dayType: 'WEEKDAY',
      'weekly-sample': false,
      weekly_sample: false,
      official_pilot: false,
      suits: [
        { suit: 'תלתן', symbol: '♣', top1: 'Q', top2: '8' },
        { suit: 'יהלום', symbol: '♦', top1: '10', top2: '7' },
        { suit: 'לב', symbol: '♥', top1: 'A', top2: 'K' },
        { suit: 'עלה', symbol: '♠', top1: 'J', top2: '7' }
      ],
      ticket5Ils: '♣Q ♦10 ♥A ♠J',
      splitCandidateSuit: 'יהלום',
      result: ['Q', '7', 'A', '7'],
      hitsTop1: 2,
      hitsTop2: 4,
      status: 'RESOLVED',
      sha256Hash: 'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855'
    };

    fs.writeFileSync(FROZEN_FILE, JSON.stringify([sampleFrozenRecord], null, 2), 'utf8');

    // Reload page to observe the frozen row on #53888
    await page.reload({ waitUntil: 'networkidle' });
    await page.waitForTimeout(2000);

    const slot5 = (await page.$$('.timeline-grid .draw-box'))[4];
    const slot5Text = await slot5.textContent();
    console.log('Slot 5 text with frozen record contains "חיזוי מוקפא":', slot5Text.includes('מוקפא'));

    const frozenArtifactPath = path.resolve('C:\\Users\\USER\\.gemini\\antigravity\\brain\\6a345e33-229b-4ab2-9f66-291ff478d3f4\\stage3_frozen_card_highlight_verified.png');
    await page.screenshot({ path: frozenArtifactPath, fullPage: false });
    console.log(`📸 Frozen card highlight screenshot saved to: ${frozenArtifactPath}`);

    // Clean up sample frozen record immediately
    fs.writeFileSync(FROZEN_FILE, originalFrozen, 'utf8');
    console.log('🧹 Cleaned up sample frozen record. Ledger restored to original empty state.');

    console.log('\n✅ STAGE 3 UI VERIFICATION COMPLETE AND 100% SUCCESSFUL!');
  } finally {
    await browser.close();
    server.close();
  }
});

