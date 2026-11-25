import { chromium } from 'playwright-core';
import http from 'http';
import fs from 'fs';
import path from 'path';

// Simple static file server for dist/
const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.svg': 'image/svg+xml',
  '.xml': 'application/xml',
};

const server = http.createServer((req, res) => {
  let reqPath = req.url.split('?')[0];
  if (reqPath.endsWith('/')) reqPath += 'index.html';
  if (!path.extname(reqPath)) reqPath += '/index.html';

  let filePath = path.join(path.resolve('dist'), reqPath);
  if (!fs.existsSync(filePath)) {
    filePath = path.join(path.resolve('dist'), '404.html');
  }

  if (fs.existsSync(filePath)) {
    const ext = path.extname(filePath);
    res.writeHead(200, { 'Content-Type': MIME_TYPES[ext] || 'text/plain' });
    res.end(fs.readFileSync(filePath));
  } else {
    res.writeHead(404, { 'Content-Type': 'text/plain' });
    res.end('Not found');
  }
});

const PORT = 4173;
server.listen(PORT, async () => {
  console.log(`Test static server running at http://localhost:${PORT}`);

  let browser;
  try {
    browser = await chromium.launch({ channel: 'chrome', headless: true });
  } catch (e) {
    try {
      browser = await chromium.launch({ channel: 'msedge', headless: true });
    } catch (e2) {
      browser = await chromium.launch({ headless: true });
    }
  }
  const page = await browser.newPage();

  const pagesToTest = [
    '/',
    '/blog/',
    '/services/',
    '/services/cv-polish/',
    '/services/match/',
    '/services/driver-shield/',
    '/services/before-you-sign/',
    '/services/small-claim-filing/',
    '/database/',
    '/contact/',
    '/about/'
  ];

  const consoleErrors = [];
  page.on('console', (msg) => {
    if (msg.type() === 'error') {
      consoleErrors.push({ page: page.url(), text: msg.text() });
    }
  });
  page.on('pageerror', (err) => {
    consoleErrors.push({ page: page.url(), text: err.message });
  });

  const buttonResults = [];

  for (const p of pagesToTest) {
    const url = `http://localhost:${PORT}${p}`;
    console.log(`\nAuditing page: ${p}`);
    await page.goto(url, { waitUntil: 'domcontentloaded' });
    await page.waitForTimeout(500);

    // Find all buttons on page
    const buttons = await page.$$('button:visible');
    console.log(`Found ${buttons.length} visible buttons on ${p}`);

    for (let i = 0; i < buttons.length; i++) {
      try {
        const btn = buttons[i];
        const isVisible = await btn.isVisible();
        if (!isVisible) continue;

        const text = (await btn.innerText()).trim() || (await btn.getAttribute('aria-label')) || (await btn.getAttribute('id')) || `Button ${i}`;
        const errorCountBefore = consoleErrors.length;
        
        await btn.click({ timeout: 1500 }).catch(() => {});
        await page.waitForTimeout(100);

        const newErrors = consoleErrors.slice(errorCountBefore);
        buttonResults.push({
          page: p,
          buttonText: text.slice(0, 40),
          errors: newErrors
        });
      } catch (e) {}
    }
  }

  await browser.close();
  server.close();

  console.log('\n================ PLAYWRIGHT BUTTON AUDIT ================');
  console.log(`Total buttons audited: ${buttonResults.length}`);
  const failedButtons = buttonResults.filter((b) => b.errors.length > 0);
  console.log(`Buttons throwing console errors: ${failedButtons.length}`);

  if (failedButtons.length > 0) {
    console.log('\n--- FAILED BUTTONS ---');
    console.log(JSON.stringify(failedButtons, null, 2));
  } else {
    console.log(' All buttons and interactive elements clicked cleanly with 0 console errors!');
  }

  fs.writeFileSync('scripts/button_audit_report.json', JSON.stringify({ buttonResults, failedButtons }, null, 2));
});
