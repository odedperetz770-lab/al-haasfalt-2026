import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { chromium } from 'playwright-core';

const dist = path.resolve('dist');
const artifactDir = 'C:\\Users\\USER\\.gemini\\antigravity-ide\\brain\\e8fa5b8f-fbca-4fb3-b121-7582abbba5b0';

const mimeTypes = {
  '.html': 'text/html',
  '.js': 'text/javascript',
  '.css': 'text/css',
  '.json': 'application/json',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.svg': 'image/svg+xml',
  '.woff2': 'font/woff2',
};

const server = http.createServer((req, res) => {
  let urlPath = decodeURIComponent(req.url.split('?')[0]);
  if (urlPath.endsWith('/')) urlPath += 'index.html';
  else if (!path.extname(urlPath)) urlPath += '/index.html';

  let filePath = path.join(dist, urlPath);
  if (!fs.existsSync(filePath)) {
    filePath = path.join(dist, 'index.html');
  }

  const ext = path.extname(filePath);
  const contentType = mimeTypes[ext] || 'application/octet-stream';

  fs.readFile(filePath, (err, content) => {
    if (err) {
      res.writeHead(404);
      res.end('Not found');
    } else {
      res.writeHead(200, { 'Content-Type': contentType });
      res.end(content);
    }
  });
});

await new Promise((resolve) => server.listen(43219, resolve));
console.log('Serving dist on http://localhost:43219');

try {
  const browser = await chromium.launch({ channel: 'chrome', headless: true });
  const context = await browser.newContext({
    viewport: { width: 390, height: 844 },
    deviceScaleFactor: 2,
    isMobile: true,
    hasTouch: true,
  });

  const page = await context.newPage();

  // 1. Mobile Home
  console.log('Capturing Mobile Home 390px...');
  await page.goto('http://localhost:43219/', { waitUntil: 'networkidle' });
  await page.screenshot({
    path: path.join(artifactDir, 'mobile_390_home.png'),
    fullPage: false,
  });

  // 2. Mobile CV Page (Closed dialog, verify no white box)
  console.log('Capturing Mobile CV Page (closed dialog)...');
  await page.goto('http://localhost:43219/services/cv/', { waitUntil: 'networkidle' });
  await page.screenshot({
    path: path.join(artifactDir, 'mobile_390_cv_closed.png'),
    fullPage: false,
  });

  // 3. Mobile CV Page (Open Full Preview, verify sample data and readable name)
  console.log('Opening full preview...');
  await page.evaluate(() => {
    const btn = document.querySelector('[data-cfp-open]');
    if (btn) btn.click();
  });
  await page.waitForTimeout(1000);
  await page.screenshot({
    path: path.join(artifactDir, 'mobile_390_cv_opened.png'),
    fullPage: false,
  });

  await browser.close();
  console.log('All 390px screenshots taken successfully.');
} catch (err) {
  console.error('Error capturing screenshots:', err);
} finally {
  server.close();
}
