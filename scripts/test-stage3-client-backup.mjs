import http from 'http';
import fs from 'fs';
import path from 'path';
import assert from 'assert';
import { chromium } from 'playwright-core';

console.log('🧪 Starting Stage 3: Client-side Backup Feed and Auto-Reconciliation Tests...');

const publicDir = path.resolve('public');
const chromePath = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';

const mimeTypes = {
  '.html': 'text/html',
  '.js': 'application/javascript',
  '.json': 'application/json',
  '.css': 'text/css',
  '.png': 'image/png'
};

// Create local test server that mimics Cloudflare Worker's /odeon/api/live-results
const server = http.createServer(async (req, res) => {
  const urlObj = new URL(req.url, 'http://localhost:8092');
  const reqPath = urlObj.pathname;

  if (reqPath === '/odeon/api/live-results' || reqPath === '/api/odeon/live-results') {
    // Return mock or real backup response
    res.writeHead(200, {
      'Content-Type': 'application/json; charset=utf-8',
      'Access-Control-Allow-Origin': '*'
    });
    res.end(JSON.stringify({
      status: 'success',
      source: 'lottoplus.co.il/chance',
      count: 1,
      latest: {
        draw_id: 53889,
        draw_num: '#53889',
        date: '10/11/2026',
        cards: ['K', 'A', '7', 'A']
      },
      draws: [
        {
          draw_id: 53889,
          draw_num: '#53889',
          date: '10/11/2026',
          cards: ['K', 'A', '7', 'A']
        }
      ]
    }));
    return;
  }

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
    res.writeHead(404);
    res.end('Not found: ' + filePath);
  }
});

server.listen(8092, async () => {
  console.log('Test server listening on http://localhost:8092');
  const browser = await chromium.launch({ executablePath: chromePath, headless: true });
  const page = await browser.newPage({ viewport: { width: 1400, height: 1000 } });

  const consoleLogs = [];
  page.on('console', msg => {
    consoleLogs.push(msg.text());
  });

  try {
    await page.goto('http://localhost:8092/odeon/index.html?pass=121213', { waitUntil: 'networkidle' });
    await page.waitForTimeout(2000);

    // Test calling checkBackupSourcesForPendingDraws directly in browser context
    const reconcileResult = await page.evaluate(async () => {
      // Simulate an unresolved frozen prediction for draw #53889
      window.FROZEN_RECORDS_CACHE = [
        {
          drawId: '#53889',
          date: '10/11/2026',
          targetTime: '19:00',
          cutoffTime: '18:55',
          suits: [
            { suit: 'תלתן', symbol: '♣', top1: '7', top2: '9' },
            { suit: 'יהלום', symbol: '♦', top1: 'Q', top2: '10' },
            { suit: 'לב', symbol: '♥', top1: '8', top2: '7' },
            { suit: 'עלה', symbol: '♠', top1: 'J', top2: 'A' }
          ],
          result: null,
          hitsTop1: null,
          hitsTop2: null,
          status: 'FROZEN_PENDING_DRAW',
          sha256Hash: '9eab457d89e4cba85871ffe24d496d18422e9bffbcff8852e7154e4f540878cc'
        }
      ];

      // Trigger the backup check
      await window.checkBackupSourcesForPendingDraws();

      const updatedRecord = window.FROZEN_RECORDS_CACHE.find(r => r.drawId === '#53889');
      return {
        updatedRecord,
        latestDrawsMap: window.latestDrawsMap
      };
    });

    console.log('Reconciled Record:', reconcileResult.updatedRecord);

    assert(reconcileResult.updatedRecord, 'Record must exist');
    assert.deepStrictEqual(reconcileResult.updatedRecord.result, ['K', 'A', '7', 'A'], 'Result cards must be filled from backup');
    assert.strictEqual(reconcileResult.updatedRecord.hitsTop1, 0, 'hitsTop1 must be 0');
    assert.strictEqual(reconcileResult.updatedRecord.hitsTop2, 2, 'hitsTop2 must be 2');
    assert.strictEqual(reconcileResult.updatedRecord.status, 'RESOLVED', 'Status must be RESOLVED');
    assert.strictEqual(reconcileResult.updatedRecord.sha256Hash, '9eab457d89e4cba85871ffe24d496d18422e9bffbcff8852e7154e4f540878cc', 'Hash MUST NOT CHANGE');

    console.log('✅ PASS: Client-side backup sync automatically reconciled draw #53889 with actual cards [K, A, 7, A]!');
    console.log('✅ PASS: Hits calculated accurately (Top1: 0, Top2: 2) and SHA-256 seal remained 100% immutable.');

  } finally {
    await browser.close();
    server.close();
  }
});

