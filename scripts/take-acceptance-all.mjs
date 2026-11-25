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

await new Promise((resolve) => server.listen(43228, resolve));
console.log('Serving dist on http://localhost:43228');

try {
  const browser = await chromium.launch({ channel: 'chrome', headless: true });

  // 1. Desktop Context (1280x800)
  const desktopContext = await browser.newContext({
    viewport: { width: 1280, height: 800 },
    deviceScaleFactor: 1,
  });
  const desktopPage = await desktopContext.newPage();

  console.log('Capturing Desktop Home...');
  await desktopPage.goto('http://localhost:43228/', { waitUntil: 'networkidle' });
  await desktopPage.screenshot({
    path: path.join(artifactDir, 'desktop_1280_home.png'),
    fullPage: false,
  });

  console.log('Capturing Desktop CV...');
  await desktopPage.goto('http://localhost:43228/services/cv/', { waitUntil: 'networkidle' });
  await desktopPage.screenshot({
    path: path.join(artifactDir, 'desktop_1280_cv.png'),
    fullPage: false,
  });

  await desktopContext.close();

  // 2. Mobile Context (390x844)
  const mobileContext = await browser.newContext({
    viewport: { width: 390, height: 844 },
    deviceScaleFactor: 2,
    isMobile: true,
    hasTouch: true,
  });
  const mobilePage = await mobileContext.newPage();

  console.log('Capturing Mobile Home 390px...');
  await mobilePage.goto('http://localhost:43228/', { waitUntil: 'networkidle' });
  await mobilePage.screenshot({
    path: path.join(artifactDir, 'mobile_390_home.png'),
    fullPage: false,
  });

  console.log('Capturing Mobile CV 390px...');
  await mobilePage.goto('http://localhost:43228/services/cv/', { waitUntil: 'networkidle' });
  await mobilePage.screenshot({
    path: path.join(artifactDir, 'mobile_390_cv.png'),
    fullPage: false,
  });

  console.log('Capturing Mobile CV Full Preview Open...');
  await mobilePage.evaluate(() => {
    const btn = document.querySelector('[data-cfp-open]');
    if (btn) btn.click();
  });
  await mobilePage.waitForTimeout(1200);
  await mobilePage.screenshot({
    path: path.join(artifactDir, 'mobile_390_cv_preview.png'),
    fullPage: false,
  });

  await mobileContext.close();
  await browser.close();
  console.log('All screenshots captured successfully.');
} catch (err) {
  console.error('Screenshot capture error:', err);
} finally {
  server.close();
}
