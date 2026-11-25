import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { chromium } from 'playwright-core';

// Create test server serving public/odeon/ and mock API
const server = http.createServer((req, res) => {
  let reqPath = req.url.split('?')[0];
  if (reqPath === '/' || reqPath === '/odeon' || reqPath === '/odeon/' || reqPath === '/odeon/index.html') {
    const file = path.join(process.cwd(), 'public', 'odeon', 'index.html');
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
    res.end(fs.readFileSync(file));
    return;
  }
  if (reqPath === '/odeon/api/dashboard-view') {
    const authHeader = req.headers['x-odeon-auth'];
    if (authHeader === '121213' || authHeader === 'Oded2027') {
      const viewPath = path.join(process.cwd(), 'public', 'odeon', 'dashboard-view.html');
      res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
      res.end(fs.readFileSync(viewPath));
      return;
    }
    res.writeHead(401, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ error: 'Unauthorized' }));
    return;
  }
  let filePath = path.join(process.cwd(), 'public', reqPath.replace(/^\/odeon\//, ''));
  if (fs.existsSync(filePath) && fs.statSync(filePath).isFile()) {
    res.writeHead(200);
    res.end(fs.readFileSync(filePath));
    return;
  }
  res.writeHead(404);
  res.end('Not found');
});

server.listen(4205, async () => {
  console.log('Test server listening on http://localhost:4205');
  let browser;
  try {
    browser = await chromium.launch({ channel: 'msedge', headless: true });
    const page = await browser.newPage();
    page.on('console', msg => console.log('PAGE LOG:', msg.text()));
    page.on('pageerror', err => console.log('PAGE ERROR:', err.message));
    await page.goto('http://localhost:4205/');
    await page.waitForTimeout(500);

    console.log('\n--- TEST 1: Eye Icon Visibility & Attributes ---');
    const eyeBtn = await page.$('#toggle-pass-visibility-btn');
    if (!eyeBtn) throw new Error('FAIL: #toggle-pass-visibility-btn not found');

    const openIconVisible = await page.$eval('#eye-open-icon', el => window.getComputedStyle(el).display !== 'none');
    const closedIconVisible = await page.$eval('#eye-closed-icon', el => window.getComputedStyle(el).display !== 'none');
    console.log('Eye open icon visible:', openIconVisible);
    console.log('Eye closed icon visible:', closedIconVisible);
    if (!openIconVisible || closedIconVisible) {
      throw new Error('FAIL: Initial icon state incorrect (expected open icon visible, closed icon hidden)');
    }
    console.log('✅ PASS: Eye icon is visible and rendered natively via SVG');

    console.log('\n--- TEST 2: Eye Toggle Interactivity ---');
    let inputType = await page.$eval('#odeon-password-input', el => el.type);
    console.log('Initial input type:', inputType);
    if (inputType !== 'password') throw new Error('FAIL: Expected initial input type "password"');

    // Click toggle to show password
    await eyeBtn.click();
    await page.waitForTimeout(100);

    inputType = await page.$eval('#odeon-password-input', el => el.type);
    const openAfterClick = await page.$eval('#eye-open-icon', el => window.getComputedStyle(el).display !== 'none');
    const closedAfterClick = await page.$eval('#eye-closed-icon', el => window.getComputedStyle(el).display !== 'none');
    console.log('Input type after 1st click:', inputType);
    console.log('Eye open visible:', openAfterClick, '| Eye closed visible:', closedAfterClick);

    if (inputType !== 'text' || openAfterClick || !closedAfterClick) {
      throw new Error('FAIL: Password visibility toggle failed to switch to text or swap SVGs');
    }
    console.log('✅ PASS: Password reveals as text and icon toggles to crossed-eye');

    // Click toggle again to hide password
    await eyeBtn.click();
    await page.waitForTimeout(100);
    inputType = await page.$eval('#odeon-password-input', el => el.type);
    console.log('Input type after 2nd click:', inputType);
    if (inputType !== 'password') throw new Error('FAIL: Expected input type to revert to "password"');
    console.log('✅ PASS: Password toggles back to password type cleanly');

    console.log('\n--- TEST 3: New Password "121213" Authentication ---');
    await page.fill('#odeon-password-input', '121213');
    await page.click('#odeon-auth-submit-btn');
    await page.waitForTimeout(800);

    const isUnlocked = await page.evaluate(() => {
      const gate = document.getElementById('odeon-auth-gate');
      const root = document.getElementById('odeon-app-root');
      return {
        gateHidden: gate?.style.display === 'none' || gate?.style.opacity === '0',
        rootChildren: root?.children.length,
        sessionToken: sessionStorage.getItem('odeon_auth_token'),
        sessionAuth: sessionStorage.getItem('odeon_auth')
      };
    });
    console.log('Unlock check with 121213:', isUnlocked);
    if (!isUnlocked.gateHidden || isUnlocked.rootChildren === 0 || isUnlocked.sessionToken !== '121213') {
      throw new Error('FAIL: Password 121213 failed to unlock dashboard!');
    }
    console.log('✅ PASS: Password 121213 successfully unlocked the ODEON system!');

    // TEST 4: Screenshot verification of the auth gate
    console.log('\n--- TEST 4: Screenshot lock screen with Eye button ---');
    const page2 = await browser.newPage();
    await page2.goto('http://localhost:4205/');
    await page2.waitForTimeout(400);
    await page2.fill('#odeon-password-input', '121213');
    // Toggle eye so password text is visible in screenshot
    await page2.click('#toggle-pass-visibility-btn');
    await page2.screenshot({ path: path.join(process.cwd(), 'scripts', 'odeon-eye-verified.png') });
    console.log('✅ PASS: Screenshot saved to scripts/odeon-eye-verified.png');

    console.log('\n🎉 ALL TESTS PASSED (100%)!');
  } catch (err) {
    console.error('TEST FAILED:', err);
    process.exitCode = 1;
  } finally {
    if (browser) await browser.close();
    server.close();
  }
});
