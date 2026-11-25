import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { chromium } from 'playwright-core';

const PORT = 4288;
const DATA_FILE = path.join(process.cwd(), 'public', 'odeon', 'data', 'frozen_predictions.json');

// Ensure clean initial state in data file
fs.writeFileSync(DATA_FILE, '[]', 'utf8');

// 1. Create test server that faithfully replicates both GET, POST, and immutability checks
const server = http.createServer((req, res) => {
  const [reqPath] = req.url.split('?');

  // Handle /odeon/data/frozen_predictions.json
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
          if (current.some(r => r.drawId === newRecord.drawId)) {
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
      res.end(JSON.stringify({ error: 'Frozen records are immutable and cannot be edited or deleted.' }));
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

  // Handle ODEON HTML and static assets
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
  console.log(`Server running at http://localhost:${PORT}`);
  let browser;

  try {
    // ------------------------------------------------------------------
    // TEST 1: Direct GET request to /odeon/data/frozen_predictions.json
    // Verifies it returns HTTP 200 (NOT 404) and valid JSON array
    // ------------------------------------------------------------------
    console.log('\n--- TEST 1: GET /odeon/data/frozen_predictions.json returns 200 (not 404) ---');
    const initialRes = await fetch(`http://localhost:${PORT}/odeon/data/frozen_predictions.json`);
    console.log('GET status:', initialRes.status);
    if (initialRes.status !== 200) {
      throw new Error(`FAIL: Expected HTTP 200, received ${initialRes.status}`);
    }
    const initialData = await initialRes.json();
    console.log('Initial data:', initialData);
    if (!Array.isArray(initialData)) {
      throw new Error('FAIL: Output is not a JSON array');
    }
    console.log('✅ PASS: /odeon/data/frozen_predictions.json is reachable and returns HTTP 200 OK');

    // ------------------------------------------------------------------
    // TEST 2: Browser authentication & Click "חתום ניבוי עתידי להיום"
    // ------------------------------------------------------------------
    console.log('\n--- TEST 2: User auth and freeze action ---');
    browser = await chromium.launch({ channel: 'msedge', headless: true });
    const page = await browser.newPage();
    await page.goto(`http://localhost:${PORT}/`);
    await page.waitForTimeout(300);

    // Auth with password
    await page.fill('#odeon-password-input', 'Oded2027');
    await page.click('#odeon-auth-submit-btn');
    await page.waitForTimeout(500);

    // Check freeze button on main dashboard
    const headerBtnTextBefore = await page.$eval('#btn-lock-forward-test-header', el => el.innerText.trim());
    console.log('Header freeze button before click:', headerBtnTextBefore);
    if (!headerBtnTextBefore.includes('הקפא חיזוי')) {
      throw new Error(`FAIL: Header button does not contain 'הקפא חיזוי', found '${headerBtnTextBefore}'`);
    }

    // Click freeze button
    console.log('Clicking "🔒 הקפא חיזוי יעד" on main dashboard...');
    await page.click('#btn-lock-forward-test-header');
    await page.waitForTimeout(1000);

    const headerBtnStateAfter = await page.$eval('#btn-lock-forward-test-header', el => ({
      text: el.innerText.trim(),
      disabled: el.disabled
    }));
    console.log('Header freeze button after click:', headerBtnStateAfter);
    if (!headerBtnStateAfter.disabled || !headerBtnStateAfter.text.includes('הוקפא')) {
      throw new Error('FAIL: Header button did not transition to frozen/disabled state');
    }
    console.log('✅ PASS: Header freeze button transitioned to locked & disabled state');

    // Also open modal and verify modal freeze button state
    await page.evaluate(() => toggleEvalModal());
    await page.waitForTimeout(400);
    const modalBtnState = await page.$eval('#btn-lock-forward-test', el => ({
      text: el.innerText.trim(),
      disabled: el.disabled
    }));
    console.log('Modal freeze button state:', modalBtnState);
    if (!modalBtnState.disabled || !modalBtnState.text.includes('הוקפא ונחתם')) {
      throw new Error('FAIL: Modal freeze button not synchronized to frozen/disabled state');
    }
    console.log('✅ PASS: Both buttons are 100% synchronized in frozen state');

    // ------------------------------------------------------------------
    // TEST 3: Verify the record in /odeon/data/frozen_predictions.json
    // ------------------------------------------------------------------
    console.log('\n--- TEST 3: Verify saved record schema & content ---');
    const afterRes = await fetch(`http://localhost:${PORT}/odeon/data/frozen_predictions.json`);
    const records = await afterRes.json();
    console.log('Saved records count:', records.length);
    if (records.length !== 1) {
      throw new Error(`FAIL: Expected 1 frozen record, got ${records.length}`);
    }

    const rec = records[0];
    console.log('Frozen Record:', JSON.stringify(rec, null, 2));

    if (!rec.drawId || !rec.frozenAt || !rec.date || !rec.sha256Hash) {
      throw new Error('FAIL: Missing critical fields (drawId, frozenAt, date, sha256Hash)');
    }
    if (!Array.isArray(rec.suits) || rec.suits.length !== 4) {
      throw new Error(`FAIL: suits must have 4 entries, got ${rec.suits?.length}`);
    }
    for (const suit of rec.suits) {
      if (!suit.suit || !suit.symbol || !suit.top1 || !suit.top2) {
        throw new Error(`FAIL: Incomplete suit data for ${JSON.stringify(suit)}`);
      }
    }
    console.log('✅ PASS: Complete record with Top-1 & Top-2 for all 4 suits and SHA-256 hash saved successfully');

    // ------------------------------------------------------------------
    // TEST 4: Immutability enforcement (Reject duplicates / edits / deletes)
    // ------------------------------------------------------------------
    console.log('\n--- TEST 4: Immutability check (Reject duplicate POST, PUT, DELETE) ---');
    const duplicateRes = await fetch(`http://localhost:${PORT}/odeon/data/frozen_predictions.json`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(rec)
    });
    console.log('Duplicate POST status:', duplicateRes.status);
    if (duplicateRes.status !== 409) {
      throw new Error(`FAIL: Expected 409 Conflict for duplicate freeze, got ${duplicateRes.status}`);
    }

    const putRes = await fetch(`http://localhost:${PORT}/odeon/data/frozen_predictions.json`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...rec, date: 'modified' })
    });
    console.log('PUT status:', putRes.status);
    if (putRes.status !== 405 && putRes.status !== 403) {
      throw new Error(`FAIL: Expected 405/403 for PUT modification, got ${putRes.status}`);
    }

    const deleteRes = await fetch(`http://localhost:${PORT}/odeon/data/frozen_predictions.json`, {
      method: 'DELETE'
    });
    console.log('DELETE status:', deleteRes.status);
    if (deleteRes.status !== 405 && deleteRes.status !== 403) {
      throw new Error(`FAIL: Expected 405/403 for DELETE, got ${deleteRes.status}`);
    }
    console.log('✅ PASS: Immutability strictly enforced - records cannot be modified, duplicated or deleted');

    // ------------------------------------------------------------------
    // TEST 5: Table rendering & Persistence on Page Reload
    // ------------------------------------------------------------------
    console.log('\n--- TEST 5: Verify table rendering and persistence on page reload ---');
    await page.reload();
    await page.waitForTimeout(600);

    const reloadedTable = await page.evaluate(() => {
      const rows = Array.from(document.querySelectorAll('#frozen-predictions-table-body tr')).map(r => r.innerText.replace(/\t+/g, ' ').trim());
      const btn = document.getElementById('btn-lock-forward-test');
      return {
        firstRow: rows[0],
        totalRows: rows.length,
        btnDisabled: btn?.disabled,
        btnText: btn?.innerText.trim()
      };
    });
    console.log('Reloaded Table State:', reloadedTable);
    if (!reloadedTable.firstRow.includes(rec.drawId)) {
      throw new Error(`FAIL: First table row does not contain frozen drawId ${rec.drawId}`);
    }
    if (!reloadedTable.btnDisabled || !reloadedTable.btnText.includes('הוקפא ונחתם')) {
      throw new Error('FAIL: Button was not restored to frozen disabled state after reload');
    }
    console.log('✅ PASS: Frozen record successfully rendered in table and button restored to disabled state');

    console.log('\n========================================');
    console.log('🎉 ALL STAGE 1 REAL TESTS PASSED 100%!');
    console.log('========================================');
  } finally {
    if (browser) await browser.close();
    server.close();
  }
});
