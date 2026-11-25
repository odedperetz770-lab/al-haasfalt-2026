import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { chromium } from 'playwright-core';

const PORT = 4292;
const LATEST_DRAWS_FILE = path.join(process.cwd(), 'public', 'odeon', 'data', 'latest-draws.json');
const FROZEN_FILE = path.join(process.cwd(), 'public', 'odeon', 'data', 'frozen_predictions.json');
const VIEW_FILE = path.join(process.cwd(), 'public', 'odeon', 'dashboard-view.html');

const server = http.createServer((req, res) => {
  const [reqPath] = req.url.split('?');

  // Authenticated Dashboard View endpoint
  if (reqPath === '/odeon/api/dashboard-view' || reqPath === '/odeon/dashboard-view.html') {
    const authHeader = req.headers['x-odeon-auth'];
    if (authHeader !== 'Oded2027') {
      res.writeHead(401, { 'Content-Type': 'application/json; charset=utf-8' });
      res.end(JSON.stringify({ error: 'Unauthorized. Valid password required.' }));
      return;
    }
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
    res.end(fs.readFileSync(VIEW_FILE, 'utf8'));
    return;
  }

  if (reqPath === '/odeon/data/latest-draws.json' || reqPath === '/data/latest-draws.json') {
    res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' });
    res.end(fs.readFileSync(LATEST_DRAWS_FILE, 'utf8'));
    return;
  }

  if (reqPath === '/odeon/data/frozen_predictions.json') {
    res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' });
    res.end(fs.existsSync(FROZEN_FILE) ? fs.readFileSync(FROZEN_FILE, 'utf8') : '[]');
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
    console.log('\n===============================================================');
    console.log('STAGE 5 REAL TEST: TRUE DOM LOCK & ACCESS CONTROL VERIFICATION');
    console.log('===============================================================\n');

    // -------------------------------------------------------------------------
    // TEST 1: Direct Network Security Scan
    // Unauthenticated requests MUST return 401 Unauthorized
    // -------------------------------------------------------------------------
    console.log('--- TEST 1: Direct Network Access Gate Check ---');
    const unauthRes = await fetch(`http://localhost:${PORT}/odeon/api/dashboard-view`);
    console.log('Unauthenticated GET status:', unauthRes.status);
    if (unauthRes.status !== 401) {
      throw new Error(`FAIL: Expected HTTP 401 without auth, got ${unauthRes.status}`);
    }

    const wrongPassRes = await fetch(`http://localhost:${PORT}/odeon/api/dashboard-view`, {
      headers: { 'X-Odeon-Auth': 'WrongPassword123' }
    });
    console.log('Wrong Password GET status:', wrongPassRes.status);
    if (wrongPassRes.status !== 401) {
      throw new Error(`FAIL: Expected HTTP 401 with wrong password, got ${wrongPassRes.status}`);
    }

    const correctRes = await fetch(`http://localhost:${PORT}/odeon/api/dashboard-view`, {
      headers: { 'X-Odeon-Auth': 'Oded2027' }
    });
    console.log('Valid Password GET status:', correctRes.status);
    if (correctRes.status !== 200) {
      throw new Error(`FAIL: Expected HTTP 200 with Oded2027, got ${correctRes.status}`);
    }
    const htmlText = await correctRes.text();
    if (!htmlText.includes('THE ODEON') || !htmlText.includes('eval-modal')) {
      throw new Error('FAIL: Returned HTML does not contain complete dashboard markup');
    }
    console.log('✅ PASS: API endpoint strictly guarded: 401 on unauthorized, 200 on Oded2027');

    // -------------------------------------------------------------------------
    // TEST 2: Pre-Authentication DOM & Accessibility Tree Scan
    // PROVE that dashboard content is 100% NON-EXISTENT in the DOM
    // -------------------------------------------------------------------------
    console.log('\n--- TEST 2: Pre-Authentication DOM & Accessibility Tree Scan ---');
    browser = await chromium.launch({ channel: 'msedge', headless: true });
    const context = await browser.newContext();
    const page = await context.newPage();
    await page.goto(`http://localhost:${PORT}/`);
    await page.waitForTimeout(400);

    const preAuthDOM = await page.evaluate(() => {
      return {
        rootInnerHtml: document.getElementById('odeon-app-root')?.innerHTML.trim(),
        rootChildrenCount: document.getElementById('odeon-app-root')?.children.length,
        hasTerminalHeader: !!document.querySelector('.terminal-header'),
        hasTimeline: !!document.querySelector('.timeline-card'),
        timelineSlotsCount: document.querySelectorAll('.draw-box').length,
        hasPredictorMount: !!document.querySelector('#draw8-predictor-mount'),
        compactCardsCount: document.querySelectorAll('.compact-prediction-card').length,
        hasMatrix: !!document.querySelector('.matrix-container'),
        hasEvalModal: !!document.querySelector('#eval-modal'),
        hasBtnLock: !!document.querySelector('#btn-lock-forward-test'),
        hasSelectDay: !!document.querySelector('#real-day-select'),
        hasTemplateTag: !!document.querySelector('#odeon-dashboard-template'),
        gateVisible: document.getElementById('odeon-auth-gate')?.style.display !== 'none'
      };
    });

    console.log('Pre-Authentication DOM State:', preAuthDOM);

    if (preAuthDOM.rootInnerHtml !== '') {
      throw new Error(`FAIL: #odeon-app-root should be completely empty, got length ${preAuthDOM.rootInnerHtml.length}`);
    }
    if (preAuthDOM.rootChildrenCount !== 0) {
      throw new Error(`FAIL: #odeon-app-root has ${preAuthDOM.rootChildrenCount} children before auth`);
    }
    if (preAuthDOM.hasTerminalHeader) throw new Error('FAIL: .terminal-header leaked into DOM before auth');
    if (preAuthDOM.hasTimeline) throw new Error('FAIL: .timeline-container leaked into DOM before auth');
    if (preAuthDOM.timelineSlotsCount !== 0) throw new Error('FAIL: .draw-box slots exist in DOM before auth');
    if (preAuthDOM.hasPredictorMount) throw new Error('FAIL: #draw8-predictor-mount exists in DOM before auth');
    if (preAuthDOM.compactCardsCount !== 0) throw new Error('FAIL: .compact-prediction-card exists in DOM before auth');
    if (preAuthDOM.hasMatrix) throw new Error('FAIL: .matrix-container exists in DOM before auth');
    if (preAuthDOM.hasEvalModal) throw new Error('FAIL: #eval-modal exists in DOM before auth');
    if (preAuthDOM.hasBtnLock) throw new Error('FAIL: #btn-lock-forward-test exists in DOM before auth');
    if (preAuthDOM.hasSelectDay) throw new Error('FAIL: #real-day-select exists in DOM before auth');
    if (preAuthDOM.hasTemplateTag) throw new Error('FAIL: #odeon-dashboard-template tag exists in DOM before auth');
    if (!preAuthDOM.gateVisible) throw new Error('FAIL: Password gate is not visible before auth');

    console.log('✅ PASS: Prior to authentication, ZERO dashboard content exists in the DOM or accessibility tree');

    // -------------------------------------------------------------------------
    // TEST 3: Wrong Password Attempt - Strict Denial
    // -------------------------------------------------------------------------
    console.log('\n--- TEST 3: Wrong Password Attempt - Strict Denial ---');
    await page.fill('#odeon-password-input', 'WrongPass2026!');
    await page.click('#odeon-auth-submit-btn');
    await page.waitForTimeout(600);

    const wrongPassState = await page.evaluate(() => {
      const err = document.getElementById('odeon-auth-error');
      const root = document.getElementById('odeon-app-root');
      return {
        errVisible: err && err.style.display !== 'none',
        errText: err ? err.innerText.trim() : '',
        rootChildren: root ? root.children.length : -1,
        hasTerminalHeader: !!document.querySelector('.terminal-header'),
        hasTimeline: !!document.querySelector('.timeline-card'),
        hasMatrix: !!document.querySelector('.matrix-container'),
        sessionAuth: sessionStorage.getItem('odeon_auth')
      };
    });

    console.log('Wrong Password State:', wrongPassState);
    if (!wrongPassState.errVisible || !wrongPassState.errText.includes('שגויה')) {
      throw new Error(`FAIL: Error message not displayed properly: ${wrongPassState.errText}`);
    }
    if (wrongPassState.rootChildren !== 0) {
      throw new Error('FAIL: Content was injected on wrong password!');
    }
    if (wrongPassState.hasTerminalHeader || wrongPassState.hasTimeline || wrongPassState.hasMatrix) {
      throw new Error('FAIL: Dashboard components leaked on wrong password!');
    }
    if (wrongPassState.sessionAuth) {
      throw new Error('FAIL: sessionAuth was set on wrong password!');
    }
    console.log('✅ PASS: Wrong password rejected cleanly with error; DOM remains 100% empty');

    // -------------------------------------------------------------------------
    // TEST 4: Correct Password Attempt (Oded2027) - Verified Injection & Mount
    // -------------------------------------------------------------------------
    console.log('\n--- TEST 4: Correct Password Attempt (Oded2027) - Verified Injection & Mount ---');
    await page.fill('#odeon-password-input', 'Oded2027');
    await page.click('#odeon-auth-submit-btn');
    await page.waitForTimeout(800);

    const postAuthDOM = await page.evaluate(() => {
      const gate = document.getElementById('odeon-auth-gate');
      const root = document.getElementById('odeon-app-root');
      return {
        rootChildrenCount: root ? root.children.length : 0,
        hasTerminalHeader: !!document.querySelector('.terminal-header'),
        brandTitle: document.querySelector('.brand-title')?.innerText.replace(/\s+/g, ' ').trim(),
        hasTimeline: !!document.querySelector('.timeline-card'),
        timelineSlotsCount: document.querySelectorAll('.draw-box').length,
        hasPredictorMount: !!document.querySelector('#draw8-predictor-mount'),
        compactCardsCount: document.querySelectorAll('.compact-prediction-card').length,
        hasMatrix: !!document.querySelector('.matrix-container'),
        hasEvalModal: !!document.querySelector('#eval-modal'),
        hasBtnLock: !!document.querySelector('#btn-lock-forward-test'),
        hasSelectDay: !!document.querySelector('#real-day-select'),
        gateDisplay: gate ? gate.style.display : '',
        sessionAuth: sessionStorage.getItem('odeon_auth')
      };
    });

    console.log('Post-Authentication DOM State:', postAuthDOM);

    if (postAuthDOM.rootChildrenCount === 0) {
      throw new Error('FAIL: Dashboard failed to mount into #odeon-app-root');
    }
    if (!postAuthDOM.hasTerminalHeader || !postAuthDOM.brandTitle.includes('THE ODEON')) {
      throw new Error('FAIL: Terminal header not mounted properly');
    }
    if (!postAuthDOM.hasTimeline || postAuthDOM.timelineSlotsCount !== 7) {
      throw new Error(`FAIL: Timeline slots count expected 7, got ${postAuthDOM.timelineSlotsCount}`);
    }
    if (!postAuthDOM.hasPredictorMount || postAuthDOM.compactCardsCount !== 4) {
      throw new Error(`FAIL: Compact prediction cards count expected 4, got ${postAuthDOM.compactCardsCount}`);
    }
    if (!postAuthDOM.hasMatrix) throw new Error('FAIL: Matrix container not mounted');
    if (!postAuthDOM.hasEvalModal) throw new Error('FAIL: Eval modal not mounted');
    if (!postAuthDOM.hasBtnLock) throw new Error('FAIL: btn-lock-forward-test not mounted');
    if (postAuthDOM.gateDisplay !== 'none') throw new Error('FAIL: Auth gate not hidden after auth');
    if (postAuthDOM.sessionAuth !== 'true') throw new Error('FAIL: sessionStorage auth token not set');

    console.log('✅ PASS: Correct password Oded2027 unlocks the dashboard; all components successfully injected and live');

    // -------------------------------------------------------------------------
    // TEST 5: Relock System Verification (lockOdeonSystem)
    // -------------------------------------------------------------------------
    console.log('\n--- TEST 5: System Relock & Memory Erase Verification ---');
    await page.evaluate(() => {
      lockOdeonSystem();
    });
    await page.waitForTimeout(400);

    const relockedDOM = await page.evaluate(() => {
      const gate = document.getElementById('odeon-auth-gate');
      const root = document.getElementById('odeon-app-root');
      return {
        rootInnerHtml: root ? root.innerHTML.trim() : 'MISSING',
        hasTerminalHeader: !!document.querySelector('.terminal-header'),
        hasTimeline: !!document.querySelector('.timeline-card'),
        hasMatrix: !!document.querySelector('.matrix-container'),
        gateDisplay: gate ? gate.style.display : '',
        sessionAuth: sessionStorage.getItem('odeon_auth')
      };
    });

    console.log('Relocked DOM State:', relockedDOM);
    if (relockedDOM.rootInnerHtml !== '') {
      throw new Error('FAIL: DOM content was not destroyed upon locking');
    }
    if (relockedDOM.hasTerminalHeader || relockedDOM.hasTimeline || relockedDOM.hasMatrix) {
      throw new Error('FAIL: Residual elements found in DOM after relock');
    }
    if (relockedDOM.gateDisplay === 'none') {
      throw new Error('FAIL: Auth gate is not displayed after relock');
    }
    if (relockedDOM.sessionAuth) {
      throw new Error('FAIL: sessionAuth was not cleared upon relock');
    }
    console.log('✅ PASS: lockOdeonSystem wipes the DOM completely and restores the lock gate');

    console.log('\n===============================================================');
    console.log('🎉 ALL STAGE 5 REAL TESTS (TRUE DOM LOCK) PASSED 100%!');
    console.log('===============================================================\n');

  } finally {
    if (browser) await browser.close();
    server.close();
  }
});
