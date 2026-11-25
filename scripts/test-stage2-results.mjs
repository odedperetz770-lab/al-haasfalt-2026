import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { chromium } from 'playwright-core';

const PORT = 4289;
const DATA_FILE = path.join(process.cwd(), 'public', 'odeon', 'data', 'frozen_predictions.json');

// Reset to empty array before test
fs.writeFileSync(DATA_FILE, '[]', 'utf8');

const server = http.createServer((req, res) => {
  const [reqPath] = req.url.split('?');

  if (reqPath === '/odeon/data/frozen_predictions.json') {
    if (req.method === 'GET') {
      res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' });
      res.end(fs.readFileSync(DATA_FILE, 'utf8'));
      return;
    }

    if (req.method === 'POST') {
      let body = '';
      req.on('data', chunk => { body += chunk; });
      req.on('end', () => {
        try {
          const newRecord = JSON.parse(body);
          if (!newRecord.drawId || !newRecord.frozenAt || !newRecord.suits) {
            res.writeHead(400, { 'Content-Type': 'application/json' });
            res.end(JSON.stringify({ error: 'Missing required fields' }));
            return;
          }
          let current = JSON.parse(fs.readFileSync(DATA_FILE, 'utf8') || '[]');
          const existingIdx = current.findIndex(r => r.drawId === newRecord.drawId);
          if (existingIdx !== -1) {
            const existing = current[existingIdx];
            // Reconciliation update of results
            if (existing.sha256Hash === newRecord.sha256Hash && newRecord.result && !existing.result) {
              existing.result = newRecord.result;
              existing.hitsTop1 = newRecord.hitsTop1;
              existing.hitsTop2 = newRecord.hitsTop2;
              existing.status = 'RESOLVED';
              fs.writeFileSync(DATA_FILE, JSON.stringify(current, null, 2), 'utf8');
              res.writeHead(200, { 'Content-Type': 'application/json' });
              res.end(JSON.stringify({ ok: true, reconciled: true, record: existing }));
              return;
            }
            res.writeHead(409, { 'Content-Type': 'application/json' });
            res.end(JSON.stringify({ error: 'Draw already frozen. Record is immutable.' }));
            return;
          }
          current.push(newRecord);
          fs.writeFileSync(DATA_FILE, JSON.stringify(current, null, 2), 'utf8');
          res.writeHead(201, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify({ ok: true, record: newRecord }));
        } catch (e) {
          res.writeHead(400, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify({ error: String(e) }));
        }
      });
      return;
    }

    if (req.method === 'PUT' || req.method === 'PATCH' || req.method === 'DELETE') {
      res.writeHead(405, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ error: 'Frozen records are immutable.' }));
      return;
    }
  }

  // Handle authenticated dashboard content view
  if (reqPath === '/odeon/api/dashboard-view' || reqPath === '/odeon/dashboard-view.html') {
    if (req.headers['x-odeon-auth'] !== 'Oded2027') {
      res.writeHead(401, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ error: 'Unauthorized' }));
      return;
    }
    const viewFile = path.join(process.cwd(), 'public', 'odeon', 'dashboard-view.html');
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
    res.end(fs.readFileSync(viewFile));
    return;
  }

  if (reqPath === '/' || reqPath === '/odeon/' || reqPath === '/odeon/index.html') {
    const file = path.join(process.cwd(), 'public', 'odeon', 'index.html');
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
    res.end(fs.readFileSync(file));
    return;
  }

  const staticPath = path.join(process.cwd(), 'public', reqPath.replace(/^\/odeon\//, ''));
  if (fs.existsSync(staticPath) && fs.statSync(staticPath).isFile()) {
    res.writeHead(200);
    res.end(fs.readFileSync(staticPath));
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
    await page.goto(`http://localhost:${PORT}/`);
    await page.waitForTimeout(300);

    // Auth
    await page.fill('#odeon-password-input', 'Oded2027');
    await page.click('#odeon-auth-submit-btn');
    await page.waitForTimeout(600);

    // -------------------------------------------------------------------------
    // TEST 1: Select a verified past day with known results (04/11/2026, #53857)
    // -------------------------------------------------------------------------
    console.log('\n--- TEST 1: Select past day 04/11/2026 (Target draw #53857) ---');
    await page.selectOption('#real-day-select', '04/11/2026');
    await page.waitForTimeout(500);

    const selectedDayTitle = await page.$eval('#active-day-header-badge', el => el.innerText.trim());
    console.log('Active Day Title:', selectedDayTitle);
    if (!selectedDayTitle.includes('04/11/2026')) {
      throw new Error('FAIL: Active day did not switch to 04/11/2026');
    }

    // -------------------------------------------------------------------------
    // TEST 2: Freeze past day prediction and verify result & hit calculation
    // -------------------------------------------------------------------------
    console.log('\n--- TEST 2: Freeze past day prediction (04/11/2026) ---');
    const headerBtnBefore = await page.$eval('#btn-lock-forward-test-header', el => el.innerText.trim());
    console.log('Header freeze button before click:', headerBtnBefore);

    await page.click('#btn-lock-forward-test-header');
    await page.waitForTimeout(1000);

    const headerBtnAfter = await page.$eval('#btn-lock-forward-test-header', el => ({
      text: el.innerText.trim(),
      disabled: el.disabled
    }));
    console.log('Header freeze button after click:', headerBtnAfter);
    if (!headerBtnAfter.disabled || !headerBtnAfter.text.includes('#53857')) {
      throw new Error('FAIL: Button did not transition to locked state for #53857');
    }
    console.log('✅ PASS: Header button locked for past draw #53857');

    // -------------------------------------------------------------------------
    // TEST 3: Check saved record in /odeon/data/frozen_predictions.json
    // -------------------------------------------------------------------------
    console.log('\n--- TEST 3: Verify record content in frozen_predictions.json ---');
    const fileRes = await fetch(`http://localhost:${PORT}/odeon/data/frozen_predictions.json`);
    const records = await fileRes.json();
    console.log('Records count:', records.length);
    if (records.length !== 1) {
      throw new Error(`FAIL: Expected 1 record, found ${records.length}`);
    }

    const rec = records[0];
    console.log('Frozen Record:', JSON.stringify(rec, null, 2));

    // Verify Draw and Date
    if (rec.drawId !== '#53857' || rec.date !== '04/11/2026') {
      throw new Error(`FAIL: drawId or date mismatch: ${rec.drawId}, ${rec.date}`);
    }

    // Verify Result was automatically attached
    if (!Array.isArray(rec.result) || rec.result.length !== 4) {
      throw new Error('FAIL: Actual result was not attached to past frozen day');
    }
    const expectedActual = ['7', '9', '7', '8'];
    if (JSON.stringify(rec.result) !== JSON.stringify(expectedActual)) {
      throw new Error(`FAIL: Result mismatch: got ${JSON.stringify(rec.result)}, expected ${JSON.stringify(expectedActual)}`);
    }

    // Verify Top-1 and Top-2 Hits Calculation
    if (typeof rec.hitsTop1 !== 'number' || typeof rec.hitsTop2 !== 'number') {
      throw new Error(`FAIL: hitsTop1 or hitsTop2 is not a number: ${rec.hitsTop1}, ${rec.hitsTop2}`);
    }
    if (rec.hitsTop1 < 0 || rec.hitsTop1 > 4 || rec.hitsTop2 < 0 || rec.hitsTop2 > 4) {
      throw new Error(`FAIL: Hits count out of range 0-4: ${rec.hitsTop1}, ${rec.hitsTop2}`);
    }
    if (rec.hitsTop2 < rec.hitsTop1) {
      throw new Error(`FAIL: hitsTop2 (${rec.hitsTop2}) cannot be less than hitsTop1 (${rec.hitsTop1})`);
    }
    if (rec.status !== 'RESOLVED') {
      throw new Error(`FAIL: Status is not RESOLVED: ${rec.status}`);
    }
    console.log(`✅ PASS: Hits calculated: Top-1 = ${rec.hitsTop1}/4, Top-2 = ${rec.hitsTop2}/4, Status = ${rec.status}`);

    // -------------------------------------------------------------------------
    // TEST 4: Verify UI table rendering of prediction, result, and hits
    // -------------------------------------------------------------------------
    console.log('\n--- TEST 4: Verify journal table row in panel DOM ---');
    const tableRowData = await page.evaluate(() => {
      const row = document.querySelector('#frozen-predictions-table-body tr');
      if (!row) return null;
      const cells = Array.from(row.querySelectorAll('td')).map(td => td.innerText.replace(/\s+/g, ' ').trim());
      return {
        block: cells[0],
        drawId: cells[1],
        dateTime: cells[2],
        weeklySample: cells[3],
        prediction: cells[4],
        actual: cells[5],
        hits: cells[6],
        hash: cells[7]
      };
    });
    console.log('Rendered Table Row:', tableRowData);

    if (!tableRowData) {
      throw new Error('FAIL: No rows in frozen predictions table');
    }
    if (!tableRowData.drawId.includes('#53857')) {
      throw new Error(`FAIL: Table drawId mismatch: ${tableRowData.drawId}`);
    }
    if (!tableRowData.actual.includes('♣7, ♦9, ♥7, ♠8')) {
      throw new Error(`FAIL: Table actual result mismatch: ${tableRowData.actual}`);
    }
    if (!tableRowData.hits.includes(`Top-1: ${rec.hitsTop1}/4`) || !tableRowData.hits.includes(`Top-2: ${rec.hitsTop2}/4`)) {
      throw new Error(`FAIL: Table hits display mismatch: ${tableRowData.hits}`);
    }
    console.log('✅ PASS: Panel displays prediction, actual result, and computed Top-1 / Top-2 hits correctly');

    // -------------------------------------------------------------------------
    // TEST 5: Automatic reconciliation of a pending record
    // -------------------------------------------------------------------------
    console.log('\n--- TEST 5: Test automatic reconciliation of a pending record ---');
    // Inject a pending record without result for 03/11/2026 (#53850)
    const pendingRecord = {
      drawId: '#53850',
      date: '03/11/2026',
      targetTime: '21:00',
      frozenAt: '2026-11-03T18:59:00.000Z',
      cutoffTime: '19:00',
      dayType: 'WEEKDAY',
      'weekly-sample': true,
      weekly_sample: true,
      suits: [
        { suit: 'תלתן', symbol: '♣', top1: '7', top2: '8', confidence: 75 },
        { suit: 'יהלום', symbol: '♦', top1: 'A', top2: 'K', confidence: 75 },
        { suit: 'לב', symbol: '♥', top1: 'A', top2: '9', confidence: 75 },
        { suit: 'עלה', symbol: '♠', top1: '7', top2: '10', confidence: 75 }
      ],
      result: null,
      hitsTop1: null,
      hitsTop2: null,
      status: 'FROZEN_PENDING_DRAW',
      sha256Hash: 'pendinghash03112026abcdef1234567890abcdef1234567890abcdef1234567890'
    };
    records.push(pendingRecord);
    fs.writeFileSync(DATA_FILE, JSON.stringify(records, null, 2), 'utf8');

    // Reload page to trigger fetchAndRenderFrozenTable reconciliation
    await page.reload();
    await page.waitForTimeout(800);

    // Check reconciled record in file
    const reconciledList = JSON.parse(fs.readFileSync(DATA_FILE, 'utf8'));
    const reconciledItem = reconciledList.find(r => r.drawId === '#53850');
    console.log('Reconciled Item in file:', reconciledItem);

    if (!reconciledItem.result || reconciledItem.result.length !== 4) {
      throw new Error('FAIL: Pending record was not reconciled with published result');
    }
    if (reconciledItem.hitsTop1 !== 4 || reconciledItem.hitsTop2 !== 4) {
      throw new Error(`FAIL: 03/11/2026 pending prediction should have 4/4 hits! Got Top-1: ${reconciledItem.hitsTop1}, Top-2: ${reconciledItem.hitsTop2}`);
    }
    if (reconciledItem.status !== 'RESOLVED') {
      throw new Error(`FAIL: Status not updated to RESOLVED: ${reconciledItem.status}`);
    }
    console.log('✅ PASS: Automatic reconciliation successfully recorded published result and computed 4/4 hits');

    console.log('\n========================================');
    console.log('🎉 ALL STAGE 2 REAL TESTS PASSED 100%!');
    console.log('========================================');
  } finally {
    if (browser) await browser.close();
    server.close();
  }
});

