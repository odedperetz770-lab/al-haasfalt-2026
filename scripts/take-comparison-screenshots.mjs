import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { chromium } from 'playwright-core';

// Usage: node scripts/take-comparison-screenshots.mjs <dist-path> <prefix: before|after>
const distArg = process.argv[2] || 'dist';
const prefix = process.argv[3] || 'after';
const dist = path.resolve(distArg);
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

const port = 43211;
await new Promise((resolve) => server.listen(port, resolve));
console.log(`Serving ${dist} on http://localhost:${port}`);

try {
  const browser = await chromium.launch({ channel: 'chrome', headless: true });

  // 1. Desktop context
  const desktopContext = await browser.newContext({
    viewport: { width: 1280, height: 900 },
    deviceScaleFactor: 1.5,
  });
  const desktopPage = await desktopContext.newPage();

  // 2. Mobile context
  const mobileContext = await browser.newContext({
    viewport: { width: 390, height: 844 },
    deviceScaleFactor: 2,
    isMobile: true,
    hasTouch: true,
  });
  const mobilePage = await mobileContext.newPage();

  // --- HOME PAGE ---
  console.log('Capturing Home Desktop...');
  await desktopPage.goto(`http://localhost:${port}/`, { waitUntil: 'networkidle' });
  await desktopPage.screenshot({ path: path.join(artifactDir, `${prefix}_home_desktop.png`) });

  console.log('Capturing Home Mobile...');
  await mobilePage.goto(`http://localhost:${port}/`, { waitUntil: 'networkidle' });
  await mobilePage.screenshot({ path: path.join(artifactDir, `${prefix}_home_mobile.png`) });

  // --- CV PAGE (focusing on the CV upgrade / template selection card) ---
  console.log('Capturing CV Desktop...');
  await desktopPage.goto(`http://localhost:${port}/services/cv/`, { waitUntil: 'networkidle' });
  await desktopPage.screenshot({ path: path.join(artifactDir, `${prefix}_cv_desktop.png`) });

  console.log('Capturing CV Mobile...');
  await mobilePage.goto(`http://localhost:${port}/services/cv/`, { waitUntil: 'networkidle' });
  await mobilePage.screenshot({ path: path.join(artifactDir, `${prefix}_cv_mobile.png`) });

  // --- DRIVER SHIELD PAGE (focusing on the track selection cards) ---
  console.log('Capturing Driver Shield Desktop...');
  await desktopPage.goto(`http://localhost:${port}/services/driver-shield/`, { waitUntil: 'networkidle' });
  await desktopPage.screenshot({ path: path.join(artifactDir, `${prefix}_driver_shield_desktop.png`) });

  console.log('Capturing Driver Shield Mobile...');
  await mobilePage.goto(`http://localhost:${port}/services/driver-shield/`, { waitUntil: 'networkidle' });
  await mobilePage.screenshot({ path: path.join(artifactDir, `${prefix}_driver_shield_mobile.png`) });

  await browser.close();
  console.log(`All ${prefix} screenshots captured successfully.`);
} catch (e) {
  console.error('Error capturing screenshots:', e);
} finally {
  server.close();
}
