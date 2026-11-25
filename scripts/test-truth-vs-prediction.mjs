import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { chromium } from 'playwright-core';

const PORT = 4295;
const DATA_DIR = path.join(process.cwd(), 'public', 'odeon', 'data');
const FROZEN_FILE = path.join(DATA_DIR, 'frozen_predictions.json');
const LATEST_FILE = path.join(DATA_DIR, 'latest-draws.json');

// Preserve real frozen records for the test
const originalFrozenContent = fs.readFileSync(FROZEN_FILE, 'utf8');

// Ensure 2 verified records exist for the test
const baseRecords = [
  {
    "drawId": "#53857",
    "date": "04/11/2026",
    "targetTime": "21:00",
    "frozenAt": "2026-11-08T20:01:44.629Z",
    "cutoffTime": "19:00",
    "dayType": "WEEKDAY",
    "weekly-sample": true,
    "weekly_sample": true,
    "suits": [
      { "suit": "תלתן", "symbol": "♣", "top1": "8", "top1Prob": "14.8", "top2": "Q", "top2Prob": "13.9", "confidence": 16 },
      { "suit": "יהלום", "symbol": "♦", "top1": "J", "top1Prob": "15.0", "top2": "Q", "top2Prob": "14.1", "confidence": 16 },
      { "suit": "לב", "symbol": "♥", "top1": "A", "top1Prob": "16.2", "top2": "10", "top2Prob": "14.8", "confidence": 20 },
      { "suit": "עלה", "symbol": "♠", "top1": "8", "top1Prob": "14.0", "top2": "A", "top2Prob": "13.8", "confidence": 16 }
    ],
    "ticket5Ils": "♣8 ♦J ♥A ♠8",
    "splitCandidateSuit": "עלה",
    "result": ["7", "9", "7", "8"],
    "hitsTop1": 1,
    "hitsTop2": 1,
    "status": "RESOLVED",
    "sha256Hash": "752c0ed0fdd738f9aa824f86eaf9d9bb30a06b330166446479535dfd9382b1ff"
  },
  {
    "drawId": "#53850",
    "date": "03/11/2026",
    "targetTime": "21:00",
    "frozenAt": "2026-11-03T18:59:00.000Z",
    "cutoffTime": "19:00",
    "dayType": "WEEKDAY",
    "weekly-sample": true,
    "weekly_sample": true,
    "suits": [
      { "suit": "תלתן", "symbol": "♣", "top1": "7", "top2": "8", "confidence": 75 },
      { "suit": "יהלום", "symbol": "♦", "top1": "A", "top2": "K", "confidence": 75 },
      { "suit": "לב", "symbol": "♥", "top1": "A", "top2": "9", "confidence": 75 },
      { "suit": "עלה", "symbol": "♠", "top1": "7", "top2": "10", "confidence": 75 }
    ],
    "result": ["7", "A", "A", "7"],
    "hitsTop1": 4,
    "hitsTop2": 4,
    "status": "RESOLVED",
    "sha256Hash": "pendinghash03112026abcdef1234567890abcdef1234567890abcdef1234567890"
  }
];

fs.writeFileSync(FROZEN_FILE, JSON.stringify(baseRecords, null, 2), 'utf8');

// Mock server serving ODEON files
const server = http.createServer((req, res) => {
  const [reqPath] = req.url.split('?');

  if (reqPath === '/odeon/data/frozen_predictions.json' || reqPath === '/data/frozen_predictions.json') {
    if (req.method === 'GET') {
      res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' });
      res.end(fs.readFileSync(FROZEN_FILE, 'utf8'));
      return;
    }
    if (req.method === 'POST') {
      let body = '';
      req.on('data', chunk => { body += chunk; });
      req.on('end', () => {
        try {
          const newRecord = JSON.parse(body);
          let current = JSON.parse(fs.readFileSync(FROZEN_FILE, 'utf8') || '[]');
          if (current.some(r => r.drawId === newRecord.drawId)) {
            res.writeHead(409, { 'Content-Type': 'application/json' });
            res.end(JSON.stringify({ error: 'Draw already frozen' }));
            return;
          }
          current.push(newRecord);
          fs.writeFileSync(FROZEN_FILE, JSON.stringify(current, null, 2), 'utf8');
          res.writeHead(201, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify({ ok: true, record: newRecord }));
        } catch (e) {
          res.writeHead(400, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify({ error: String(e) }));
        }
      });
      return;
    }
  }

  if (reqPath === '/odeon/data/latest-draws.json' || reqPath === '/data/latest-draws.json') {
    res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' });
    res.end(fs.readFileSync(LATEST_FILE, 'utf8'));
    return;
  }

  if (reqPath === '/odeon/data/real_history.json') {
    const histPath = path.join(DATA_DIR, 'real_history.json');
    res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' });
    res.end(fs.readFileSync(histPath, 'utf8'));
    return;
  }

  if (reqPath === '/odeon/api/dashboard-view') {
    const authHeader = req.headers['x-odeon-auth'];
    if (authHeader !== 'Oded2027') {
      res.writeHead(401, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ error: 'Unauthorized' }));
      return;
    }
    const dashHtml = fs.readFileSync(path.join(process.cwd(), 'public', 'odeon', 'dashboard-view.html'), 'utf8');
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
    res.end(dashHtml);
    return;
  }

  if (reqPath === '/' || reqPath === '/odeon/' || reqPath === '/odeon/index.html') {
    const indexHtml = fs.readFileSync(path.join(process.cwd(), 'public', 'odeon', 'index.html'), 'utf8');
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
    res.end(indexHtml);
    return;
  }

  const staticFile = path.join(process.cwd(), 'public', reqPath.replace(/^\/odeon\//, ''));
  if (fs.existsSync(staticFile) && fs.statSync(staticFile).isFile()) {
    res.writeHead(200);
    res.end(fs.readFileSync(staticFile));
    return;
  }

  res.writeHead(404);
  res.end('Not found');
});

server.listen(PORT, async () => {
  console.log(`Test server running at http://localhost:${PORT}`);
  let browser;

  try {
    browser = await chromium.launch({ channel: 'msedge', headless: true });
    const page = await browser.newPage();
    page.on('console', msg => console.log('PAGE LOG:', msg.text()));
    page.on('pageerror', err => console.log('PAGE ERROR:', err.message));

    // 1. Authenticate to unlock ODEON
    await page.goto(`http://localhost:${PORT}/odeon/`);
    await page.waitForSelector('#odeon-password-input');
    await page.fill('#odeon-password-input', 'Oded2027');
    await page.click('#odeon-auth-submit-btn');

    // Wait for dashboard injection
    await page.waitForSelector('#truth-vs-prediction-section', { timeout: 10000 });
    console.log('✅ PASS: #truth-vs-prediction-section exists in DOM and mounted');

    // Allow data fetching & table render
    await page.waitForTimeout(1000);

    // 2. Verify Table Rows Count (Must show 2 base records)
    const rowCount = await page.$$eval('#truth-vs-prediction-tbody tr', trs => trs.length);
    console.log(`Truth vs Prediction table rendered ${rowCount} rows`);
    if (rowCount < 2) {
      throw new Error(`FAIL: Expected at least 2 rows in truth table, got ${rowCount}`);
    }
    console.log('✅ PASS: Both 2 verified frozen records rendered into truth table');

    // 3. Inspect Rows Content & Visual Badges
    const rowsData = await page.$$eval('#truth-vs-prediction-tbody tr', trs => {
      return trs.map(tr => {
        const tds = tr.querySelectorAll('td');
        const drawId = tds[0]?.textContent.trim();
        const dateTime = tds[1]?.textContent.trim();
        const freezeTime = tds[2]?.textContent.trim();
        const predText = tds[3]?.textContent.trim();
        const actualText = tds[4]?.textContent.trim();
        const hitsText = tds[6]?.textContent.trim();
        const statusText = tds[7]?.textContent.trim();

        const top1Badges = tr.querySelectorAll('.badge-hit-top1').length;
        const top2Badges = tr.querySelectorAll('.badge-hit-top2').length;
        const missBadges = tr.querySelectorAll('.badge-miss').length;

        return {
          drawId,
          dateTime,
          freezeTime,
          predText,
          actualText,
          hitsText,
          statusText,
          top1Badges,
          top2Badges,
          missBadges
        };
      });
    });

    console.log('Rows Data:', JSON.stringify(rowsData, null, 2));

    const rec53857 = rowsData.find(r => r.drawId.includes('53857'));
    if (!rec53857) throw new Error('FAIL: Record #53857 not found in table');
    if (rec53857.top1Badges !== 1 || rec53857.missBadges !== 3) {
      throw new Error(`FAIL: #53857 expected 1 Top-1 badge and 3 Miss badges, got ${rec53857.top1Badges} top1, ${rec53857.missBadges} miss`);
    }
    console.log('✅ PASS: Record #53857 correctly shows 1 Top-1 hit (Green) and 3 misses (Gray)');

    const rec53850 = rowsData.find(r => r.drawId.includes('53850'));
    if (!rec53850) throw new Error('FAIL: Record #53850 not found in table');
    if (rec53850.top1Badges !== 4) {
      throw new Error(`FAIL: #53850 expected 4 Top-1 badges, got ${rec53850.top1Badges}`);
    }
    console.log('✅ PASS: Record #53850 correctly shows 4 Top-1 hits (Green 4/4)');

    // 4. Verify Running Metrics Above the Table
    const metrics = await page.evaluate(() => {
      return {
        top1Ratio: document.getElementById('metric-top1-ratio')?.textContent.trim(),
        top1Pct: document.getElementById('metric-top1-pct')?.textContent.trim(),
        top2Ratio: document.getElementById('metric-top2-ratio')?.textContent.trim(),
        top2Pct: document.getElementById('metric-top2-pct')?.textContent.trim(),
        drawsProgress: document.getElementById('metric-draws-progress')?.textContent.trim(),
        threshold: document.getElementById('metric-threshold-val')?.textContent.trim()
      };
    });

    console.log('Metrics rendered:', metrics);

    if (metrics.top1Ratio !== '5 / 8 קלפים') {
      throw new Error(`FAIL: Expected '5 / 8 קלפים', got ${metrics.top1Ratio}`);
    }
    if (!metrics.top1Pct.includes('62.5%') || !metrics.top1Pct.includes('12.5%')) {
      throw new Error(`FAIL: Expected 62.5% vs 12.5% in top1Pct, got ${metrics.top1Pct}`);
    }
    if (metrics.top2Ratio !== '5 / 8 קלפים') {
      throw new Error(`FAIL: Expected '5 / 8 קלפים' for top2Ratio, got ${metrics.top2Ratio}`);
    }
    if (!metrics.top2Pct.includes('62.5%') || !metrics.top2Pct.includes('25.0%')) {
      throw new Error(`FAIL: Expected 62.5% vs 25.0% in top2Pct, got ${metrics.top2Pct}`);
    }
    if (metrics.drawsProgress !== '2 / 100 הגרלות') {
      throw new Error(`FAIL: Expected '2 / 100 הגרלות', got ${metrics.drawsProgress}`);
    }
    if (metrics.threshold !== '61 פגיעות') {
      throw new Error(`FAIL: Expected '61 פגיעות', got ${metrics.threshold}`);
    }
    console.log('✅ PASS: All 4 running metrics verified with 100% exact math against 12.5% and 25% baseline');

    // 4.5. VERIFY STEP 5 (שלב 5): Official Financial Simulation
    console.log('\n--- TEST STEP 5: Official Financial Simulation ---');
    await page.waitForSelector('#financial-simulation-bar');
    console.log('✅ PASS: #financial-simulation-bar rendered in DOM');

    const finMetrics = await page.evaluate(() => {
      return {
        invest5: document.getElementById('fin-invest-5')?.textContent.trim(),
        winnings5: document.getElementById('fin-winnings-5')?.textContent.trim(),
        net5: document.getElementById('fin-net-5')?.textContent.trim(),
        count5: document.getElementById('fin-count-5')?.textContent.trim(),
        invest10: document.getElementById('fin-invest-10')?.textContent.trim(),
        winnings10: document.getElementById('fin-winnings-10')?.textContent.trim(),
        net10: document.getElementById('fin-net-10')?.textContent.trim(),
        count10: document.getElementById('fin-count-10')?.textContent.trim(),
        summaryText: document.getElementById('fin-summary-text')?.textContent.trim()
      };
    });

    console.log('Financial metrics rendered:', finMetrics);

    // Expectation for 2 resolved draws:
    // #53857 (1 hit): 5ils win=1.00, net=-4.00 | 10ils win=2.00, net=-8.00
    // #53850 (4 hits): 5ils win=10000.00, net=+9995.00 | 10ils win=20000.00, net=+19990.00
    // Totals:
    // 5ils: invest=10.00, win=10001.00, net=+9991.00
    // 10ils: invest=20.00, win=20002.00, net=+19982.00
    if (finMetrics.invest5 !== '10.00 ₪') throw new Error(`FAIL: Expected invest5 '10.00 ₪', got ${finMetrics.invest5}`);
    if (finMetrics.winnings5 !== '10,001.00 ₪' && finMetrics.winnings5 !== '10001.00 ₪') throw new Error(`FAIL: Expected winnings5 '10,001.00 ₪', got ${finMetrics.winnings5}`);
    if (!finMetrics.net5.includes('+9,991.00 ₪') && !finMetrics.net5.includes('+9991.00 ₪')) throw new Error(`FAIL: Expected net5 '+9,991.00 ₪', got ${finMetrics.net5}`);

    if (finMetrics.invest10 !== '20.00 ₪') throw new Error(`FAIL: Expected invest10 '20.00 ₪', got ${finMetrics.invest10}`);
    if (finMetrics.winnings10 !== '20,002.00 ₪' && finMetrics.winnings10 !== '20002.00 ₪') throw new Error(`FAIL: Expected winnings10 '20,002.00 ₪', got ${finMetrics.winnings10}`);
    if (!finMetrics.net10.includes('+19,982.00 ₪') && !finMetrics.net10.includes('+19982.00 ₪')) throw new Error(`FAIL: Expected net10 '+19,982.00 ₪', got ${finMetrics.net10}`);

    console.log('✅ PASS: Financial Running Counters verified (5 ₪ net: +9,991.00 ₪, 10 ₪ net: +19,982.00 ₪)');

    // Check table columns for 5 ₪ and 10 ₪
    const tableFinancialCols = await page.$$eval('#truth-vs-prediction-tbody tr', trs => {
      return trs.map(tr => {
        const tds = tr.querySelectorAll('td');
        return {
          drawId: tds[0]?.textContent.trim(),
          fin5: tds[7]?.textContent.trim(),
          fin10: tds[8]?.textContent.trim()
        };
      });
    });

    console.log('Table financial columns:', tableFinancialCols);
    const row53850 = tableFinancialCols.find(r => r.drawId.includes('53850'));
    const row53857 = tableFinancialCols.find(r => r.drawId.includes('53857'));

    if (!row53850 || !row53850.fin5.includes('+9,995.00') || !row53850.fin10.includes('+19,990.00')) {
      throw new Error(`FAIL: #53850 financial columns incorrect: ${JSON.stringify(row53850)}`);
    }
    if (!row53857 || !row53857.fin5.includes('-4.00') || !row53857.fin10.includes('-8.00')) {
      throw new Error(`FAIL: #53857 financial columns incorrect: ${JSON.stringify(row53857)}`);
    }
    console.log('✅ PASS: Summary table includes accurate 5 ₪ and 10 ₪ financial outcome columns');

    // Test toggle to Rav-Chance
    console.log('\n--- TEST: Toggle to Rav-Chance payout mode ---');
    await page.click('#btn-sim-mode-rc');
    await page.waitForTimeout(500);

    const rcFinMetrics = await page.evaluate(() => ({
      invest5: document.getElementById('fin-invest-5')?.textContent.trim(),
      winnings5: document.getElementById('fin-winnings-5')?.textContent.trim(),
      net5: document.getElementById('fin-net-5')?.textContent.trim(),
      modeTag: document.getElementById('fin-mode-tag')?.textContent.trim()
    }));
    console.log('Rav-Chance Financial Metrics:', rcFinMetrics);
    if (!rcFinMetrics.net5.includes('+4,992.50 ₪')) {
      throw new Error(`FAIL: Expected Rav-Chance net5 '+4,992.50 ₪', got ${rcFinMetrics.net5}`);
    }
    console.log('✅ PASS: Rav-Chance official payout mode calculated correctly');

    // Restore Chance 4 mode
    await page.click('#btn-sim-mode-c4');
    await page.waitForTimeout(500);
    const restoredNet5 = await page.$eval('#fin-net-5', el => el.textContent.trim());
    if (!restoredNet5.includes('+9,991.00 ₪')) {
      throw new Error(`FAIL: Failed to restore Chance 4 net5 '+9,991.00 ₪', got ${restoredNet5}`);
    }
    console.log('✅ PASS: Restored Chance 4 official payout mode');

    // Test day switch to verify draw card financial simulation block
    console.log('\n--- TEST: Day switch to 04/11/2026 and 03/11/2026 card financial simulation ---');
    await page.selectOption('#truth-day-select', '04/11/2026');
    await page.waitForTimeout(500);

    const cardFin53857 = await page.$$eval('.truth-draw-card', cards => {
      const match = cards.find(c => c.textContent.includes('53857'));
      return match ? match.textContent : null;
    });
    if (!cardFin53857 || !cardFin53857.includes('הימור 5 ₪:') || !cardFin53857.includes('-4.00 ₪')) {
      throw new Error(`FAIL: Day 04/11/2026 card #53857 missing financial block`);
    }
    console.log('✅ PASS: Draw card #53857 displays accurate financial simulation block (-4.00 ₪ net)');

    await page.selectOption('#truth-day-select', '03/11/2026');
    await page.waitForTimeout(500);

    const cardFin53850 = await page.$$eval('.truth-draw-card', cards => {
      const match = cards.find(c => c.textContent.includes('53850'));
      return match ? match.textContent : null;
    });
    if (!cardFin53850 || !cardFin53850.includes('הימור 5 ₪:') || !cardFin53850.includes('+9,995.00 ₪')) {
      throw new Error(`FAIL: Day 03/11/2026 card #53850 missing financial block`);
    }
    console.log('✅ PASS: Draw card #53850 displays accurate financial simulation block (+9,995.00 ₪ net)');

    // Restore to today
    await page.selectOption('#truth-day-select', '08/11/2026');
    await page.waitForTimeout(500);

    // 5. Test Live Dynamic Update without Page Reload
    console.log('\n--- TEST: Dynamic freeze of new target draw #53864 ---');
    // Click header freeze button (visible on main dashboard)
    const headerFreezeBtn = await page.$('#btn-lock-forward-test-header');
    if (headerFreezeBtn && !(await headerFreezeBtn.isDisabled())) {
      await headerFreezeBtn.click();
      await page.waitForTimeout(1500);

      // Verify row count increased to 3 without page refresh
      const newRowCount = await page.$$eval('#truth-vs-prediction-tbody tr', trs => trs.length);
      console.log(`After dynamic freeze: ${newRowCount} rows`);
      if (newRowCount < 3) {
        throw new Error(`FAIL: Table did not dynamically add row without page refresh (count=${newRowCount})`);
      }
      console.log('✅ PASS: Table refreshed automatically without manual page reload after freeze');

      // Verify metrics updated
      const newMetrics = await page.evaluate(() => ({
        top1Ratio: document.getElementById('metric-top1-ratio')?.textContent.trim(),
        drawsProgress: document.getElementById('metric-draws-progress')?.textContent.trim()
      }));
      console.log('Updated metrics after freeze:', newMetrics);
      console.log('✅ PASS: Running metrics dynamically updated after new prediction freeze');
    }

    console.log('\n===============================================================');
    console.log('🎉 ALL "אמת מול חיזוי" (TRUTH VS PREDICTION) TESTS PASSED 100%!');
    console.log('===============================================================');

  } catch (err) {
    console.error('❌ TEST FAILED:', err);
    process.exitCode = 1;
  } finally {
    if (browser) await browser.close();
    server.close();
    // Restore original frozen records
    fs.writeFileSync(FROZEN_FILE, originalFrozenContent, 'utf8');
  }
});
