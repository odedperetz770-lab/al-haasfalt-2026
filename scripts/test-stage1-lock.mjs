import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { chromium } from 'playwright-core';

// 1. Create a local static server serving public/odeon/
const server = http.createServer((req, res) => {
  let reqPath = req.url.split('?')[0];
  if (reqPath === '/' || reqPath === '/odeon/' || reqPath === '/odeon/index.html') {
    const file = path.join(process.cwd(), 'public', 'odeon', 'index.html');
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
    res.end(fs.readFileSync(file));
    return;
  }
  // Try to serve other static files from public/odeon or public/
  let filePath = path.join(process.cwd(), 'public', reqPath.replace(/^\/odeon\//, ''));
  if (fs.existsSync(filePath) && fs.statSync(filePath).isFile()) {
    res.writeHead(200);
    res.end(fs.readFileSync(filePath));
    return;
  }
  res.writeHead(404);
  res.end('Not found');
});

server.listen(4199, async () => {
  console.log('Test server listening on http://localhost:4199');
  let browser;
  try {
    browser = await chromium.launch({ channel: 'msedge', headless: true });

    // TEST 1: Initial state before entering password
    console.log('\n--- TEST 1: Initial state (No Auth) ---');
    const page = await browser.newPage();
    await page.goto('http://localhost:4199/');
    await page.waitForTimeout(500);

    const initialCheck = await page.evaluate(() => {
      return {
        rootChildren: document.getElementById('odeon-app-root')?.children.length,
        appContainerInDOM: !!document.querySelector('.app-container'),
        terminalHeaderInDOM: !!document.querySelector('.terminal-header'),
        timelineInDOM: !!document.querySelector('#timeline-slots-grid'),
        predictorInDOM: !!document.querySelector('#draw8-predictor-mount'),
        gateVisible: document.getElementById('odeon-auth-gate')?.style.display !== 'none'
      };
    });
    console.log('Initial Check:', initialCheck);
    if (initialCheck.rootChildren !== 0 || initialCheck.appContainerInDOM || initialCheck.timelineInDOM) {
      throw new Error('FAIL: Dashboard content leaked into DOM before authentication!');
    }
    if (!initialCheck.gateVisible) {
      throw new Error('FAIL: Auth gate is not visible initially!');
    }
    console.log('✅ PASS: Dashboard is 100% NOT in DOM before authentication');

    // TEST 2: Wrong password attempt
    console.log('\n--- TEST 2: Wrong password attempt ---');
    await page.fill('#odeon-password-input', 'WrongPassword123');
    await page.click('#odeon-auth-submit-btn');
    await page.waitForTimeout(500);

    const wrongPassCheck = await page.evaluate(() => {
      const err = document.getElementById('odeon-auth-error');
      return {
        rootChildren: document.getElementById('odeon-app-root')?.children.length,
        appContainerInDOM: !!document.querySelector('.app-container'),
        gateVisible: document.getElementById('odeon-auth-gate')?.style.display !== 'none',
        errorVisible: err?.style.display !== 'none',
        errorText: err?.textContent.trim()
      };
    });
    console.log('Wrong Password Check:', wrongPassCheck);
    if (wrongPassCheck.rootChildren !== 0 || wrongPassCheck.appContainerInDOM) {
      throw new Error('FAIL: Dashboard mounted on wrong password!');
    }
    if (!wrongPassCheck.errorVisible || !wrongPassCheck.gateVisible) {
      throw new Error('FAIL: Error message not displayed or gate hidden on wrong password!');
    }
    console.log('✅ PASS: Wrong password strictly rejected and dashboard NEVER mounted');

    // TEST 3: Correct password (Op2026!!) opens dashboard
    console.log('\n--- TEST 3: Correct password (Op2026!!) opens dashboard ---');
    await page.fill('#odeon-password-input', 'Op2026!!');
    await page.click('#odeon-auth-submit-btn');
    await page.waitForTimeout(600);

    const authedCheck = await page.evaluate(() => {
      return {
        rootChildren: document.getElementById('odeon-app-root')?.children.length,
        appContainerInDOM: !!document.querySelector('.app-container'),
        timelineInDOM: !!document.querySelector('#timeline-slots-grid'),
        predictorInDOM: !!document.querySelector('#draw8-predictor-mount'),
        gateVisible: document.getElementById('odeon-auth-gate')?.style.display !== 'none',
        targetSlotCards: Array.from(document.querySelectorAll('.draw-box-target .card-slot-target')).map(e => e.innerText.replace(/\s+/g, ' ').trim()),
        activeBadge: document.getElementById('active-day-header-badge')?.innerText?.trim()
      };
    });
    console.log('Authed Check:', authedCheck);
    if (authedCheck.rootChildren === 0 || !authedCheck.appContainerInDOM || !authedCheck.timelineInDOM) {
      throw new Error('FAIL: Dashboard failed to mount with correct password!');
    }
    if (authedCheck.gateVisible) {
      throw new Error('FAIL: Auth gate is still visible after entering correct password!');
    }
    console.log('✅ PASS: Correct password successfully unlocks and mounts the full dashboard');

    // TEST 4: Locking system wipes DOM again
    console.log('\n--- TEST 4: Locking system wipes DOM ---');
    await page.evaluate(() => window.lockOdeonSystem());
    await page.waitForTimeout(500);

    const lockedCheck = await page.evaluate(() => {
      return {
        rootChildren: document.getElementById('odeon-app-root')?.children.length,
        appContainerInDOM: !!document.querySelector('.app-container'),
        timelineInDOM: !!document.querySelector('#timeline-slots-grid'),
        gateVisible: document.getElementById('odeon-auth-gate')?.style.display !== 'none'
      };
    });
    console.log('Locked Check:', lockedCheck);
    if (lockedCheck.rootChildren !== 0 || lockedCheck.appContainerInDOM) {
      throw new Error('FAIL: Locking did not wipe dashboard from DOM!');
    }
    if (!lockedCheck.gateVisible) {
      throw new Error('FAIL: Gate not restored upon lock!');
    }
    console.log('✅ PASS: Locking system completely purges dashboard from DOM');

    // TEST 5: Transliterated Hebrew layout password (םפ2026!!) opens dashboard
    console.log('\n--- TEST 5: Hebrew layout password (םפ2026!!) opens dashboard ---');
    await page.fill('#odeon-password-input', 'םפ2026!!');
    await page.click('#odeon-auth-submit-btn');
    await page.waitForTimeout(600);

    const hebrewPassCheck = await page.evaluate(() => {
      return {
        rootChildren: document.getElementById('odeon-app-root')?.children.length,
        appContainerInDOM: !!document.querySelector('.app-container'),
        gateVisible: document.getElementById('odeon-auth-gate')?.style.display !== 'none'
      };
    });
    console.log('Hebrew Pass Check:', hebrewPassCheck);
    if (hebrewPassCheck.rootChildren === 0 || !hebrewPassCheck.appContainerInDOM || hebrewPassCheck.gateVisible) {
      throw new Error('FAIL: Hebrew layout password failed to open dashboard!');
    }
    console.log('✅ PASS: Hebrew keyboard transliteration (םפ2026!!) is accepted');

    console.log('\n🌟 ALL STAGE 1 AUTOMATED TESTS PASSED SUCCESSFULLY! 🌟');
  } finally {
    if (browser) await browser.close();
    server.close();
  }
});

