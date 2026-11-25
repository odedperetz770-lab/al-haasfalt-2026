import http from 'http';
import fs from 'fs';
import path from 'path';
import assert from 'assert';
import { chromium } from 'playwright-core';
import { runAutoFreeze } from './auto_freeze_draws.mjs';

console.log('🧪 Starting Stage 4: Stability Verification Suite...');

// --- 1. Unit Test: auto_freeze_draws.mjs sets freeze_source = AUTOMATED_CRON ---
console.log('\n--- 1. Testing Server Auto-Freeze Source Attribution ---');
import { generateFrozenRecord, getIsraelTime, loadData } from './auto_freeze_draws.mjs';
const { feed, historyData } = loadData();
const ilTime = getIsraelTime('10/11/2026', '18:50');
const fakeSlot = {
  draw_id: 99999,
  draw_num: '#99999',
  date: '10/11/2026',
  time: '21:00',
  cutoff_time: '19:00',
  status: 'FUTURE'
};
const cronRec = generateFrozenRecord(fakeSlot, feed, historyData, ilTime, true);
assert(cronRec, 'Should generate a frozen record');
assert.strictEqual(cronRec.freeze_source, 'AUTOMATED_CRON', 'Server auto-freeze must set freeze_source = AUTOMATED_CRON');
assert.strictEqual(cronRec.frozen_by, 'אוטומט (GitHub Actions)', 'frozen_by must be GitHub Actions');
console.log('✅ PASS: Server auto-freeze correctly attributes freeze_source to AUTOMATED_CRON.');

// --- 2. Headless Browser Tests for System Health Bar & Client Auto-Freeze ---
console.log('\n--- 2. Browser Tests: System Health Bar & Client Auto-Freeze ---');
const publicDir = path.resolve('public');
const chromePath = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';

const mimeTypes = {
  '.html': 'text/html',
  '.js': 'application/javascript',
  '.json': 'application/json',
  '.css': 'text/css',
  '.png': 'image/png'
};

const server = http.createServer((req, res) => {
  const urlObj = new URL(req.url, 'http://localhost:8093');
  const reqPath = urlObj.pathname;
  if (reqPath === '/odeon/api/dashboard-view' || reqPath === '/odeon/dashboard-view.html') {
    const dashPath = path.join(publicDir, 'odeon', 'dashboard-view.html');
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
    res.end(fs.readFileSync(dashPath));
    return;
  }

  let cleanPath = urlObj.pathname.replace(/^\//, '');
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
    res.end('Not found');
  }
});

server.listen(8093, async () => {
  console.log('Test server listening on http://localhost:8093');
  const browser = await chromium.launch({ executablePath: chromePath, headless: true });
  const page = await browser.newPage({ viewport: { width: 1400, height: 1000 } });

  try {
    await page.goto('http://localhost:8093/odeon/index.html?pass=121213', { waitUntil: 'networkidle' });
    await page.waitForTimeout(2500);

    // Audit System Health Bar
    const healthAudit = await page.evaluate(() => {
      const bar = document.getElementById('odeon-system-health-bar');
      const statusText = document.getElementById('health-status-text')?.textContent?.trim();
      const lastUpdated = document.getElementById('health-last-updated')?.textContent?.trim();
      const activeSource = document.getElementById('health-active-source')?.textContent?.trim();
      const warningBadgeVisible = document.getElementById('health-warning-badge')?.style?.display !== 'none';
      return {
        exists: !!bar,
        statusText,
        lastUpdated,
        activeSource,
        warningBadgeVisible
      };
    });

    console.log('Health Bar Audit:', healthAudit);
    assert.strictEqual(healthAudit.exists, true, 'System health bar MUST exist in DOM');
    assert(healthAudit.statusText.length > 0, 'Status text must be present');
    assert(healthAudit.lastUpdated.length > 0, 'Last updated must be present');
    assert(healthAudit.activeSource.includes('מפעל הפיס') || healthAudit.activeSource.includes('הצלבה') || healthAudit.activeSource.includes('ארכיון'), 'Active source must be present');
    console.log('✅ PASS: System Health Bar rendered with status, timestamp, and active source.');

    // Test Stale Warning simulation
    const staleAudit = await page.evaluate(() => {
      // Set last_updated to 45 minutes ago
      const staleTime = new Date(Date.now() - 45 * 60 * 1000).toISOString();
      window.LIVE_FEED_PAYLOAD.last_updated = staleTime;
      window.updateSystemHealthBar();
      const warningEl = document.getElementById('health-warning-badge');
      return {
        warningVisible: warningEl && warningEl.style.display !== 'none',
        warningText: warningEl?.textContent?.trim()
      };
    });
    console.log('Stale Feed Simulation:', staleAudit);
    assert.strictEqual(staleAudit.warningVisible, true, 'Warning badge must be visible when feed is >30m stale');
    assert(staleAudit.warningText.includes('מעל 30 דק'), 'Warning text must mention >30 mins');
    console.log('✅ PASS: Stale feed alert (>30 mins) triggered correctly.');

    // Test Client Auto-Freeze attribution
    const clientFreezeAudit = await page.evaluate(async () => {
      // Simulate client auto freeze for draw #88888
      const rec = {
        drawId: '#88888',
        date: '10/11/2026',
        targetTime: '21:00',
        frozenAt: new Date().toISOString(),
        cutoffTime: '19:00',
        freeze_source: 'CLIENT_AUTO',
        frozen_by: 'אוטומט (דפדפן לקוח)',
        suits: [
          { suit: 'תלתן', symbol: '♣', top1: '7', top2: '9' },
          { suit: 'יהלום', symbol: '♦', top1: 'Q', top2: '10' },
          { suit: 'לב', symbol: '♥', top1: '8', top2: '7' },
          { suit: 'עלה', symbol: '♠', top1: 'J', top2: 'A' }
        ],
        sha256Hash: 'a'.repeat(64),
        result: null,
        status: 'FROZEN_PENDING_DRAW'
      };
      const local = [rec];
      localStorage.setItem('odeon_frozen_predictions', JSON.stringify(local));
      await window.fetchAndRenderFrozenTable();

      const tbody = document.getElementById('frozen-predictions-table-body');
      const rowText = tbody?.innerText || '';
      return {
        hasClientAutoBadge: rowText.includes('⚡ אוטומט (לקוח)') || rowText.includes('לקוח'),
        rowText
      };
    });

    console.log('Client Auto-Freeze Table Audit:', clientFreezeAudit);
    assert.strictEqual(clientFreezeAudit.hasClientAutoBadge, true, 'Table must display Client Auto badge');
    console.log('✅ PASS: Table renders Client Auto freeze attribution badge.');

    await page.screenshot({ path: 'scripts/stage4_stability_verified.png' });
    console.log('Screenshot saved to scripts/stage4_stability_verified.png');

    console.log('\n🎉 ALL STAGE 4 STABILITY TESTS PASSED LOCALLY!');
  } finally {
    await browser.close();
    server.close();
  }
});
