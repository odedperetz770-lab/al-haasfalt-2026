import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { chromium } from 'playwright-core';

// Usage: node scripts/take-focused-screenshots.mjs <dist-path> <prefix: before|after> <port>
const distArg = process.argv[2] || 'dist';
const prefix = process.argv[3] || 'after';
const port = parseInt(process.argv[4] || '43217', 10);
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

await new Promise((resolve) => server.listen(port, resolve));
console.log(`Serving ${dist} on http://localhost:${port}`);

try {
  const browser = await chromium.launch({ channel: 'chrome', headless: true });

  // 1. Desktop context
  const desktop = await browser.newPage({
    viewport: { width: 1280, height: 900 },
    deviceScaleFactor: 1.5,
  });

  // 2. Mobile context
  const mobile = await browser.newPage({
    viewport: { width: 390, height: 844 },
    deviceScaleFactor: 2,
    isMobile: true,
    hasTouch: true,
  });

  // --- 1. HOMEPAGE & FEATURED CARDS ---
  console.log(`[${prefix}] Home desktop...`);
  await desktop.goto(`http://localhost:${port}/`, { waitUntil: 'domcontentloaded' });
  await desktop.waitForTimeout(500);
  await desktop.screenshot({ path: path.join(artifactDir, `${prefix}_homepage_desktop.png`) });

  // Scroll so the featured cards (CV Polish & Driver Shield) are prominently shown
  await desktop.evaluate(() => {
    const el = document.querySelector('.fs-panel');
    if (el) {
      const top = el.getBoundingClientRect().top + window.scrollY;
      window.scrollTo(0, top - 80);
    }
  });
  await desktop.waitForTimeout(400);
  await desktop.screenshot({ path: path.join(artifactDir, `${prefix}_cards_featured_desktop.png`) });

  console.log(`[${prefix}] Home mobile...`);
  await mobile.goto(`http://localhost:${port}/`, { waitUntil: 'domcontentloaded' });
  await mobile.waitForTimeout(500);
  await mobile.screenshot({ path: path.join(artifactDir, `${prefix}_homepage_mobile.png`) });

  await mobile.evaluate(() => {
    const el = document.querySelector('.fs-panel');
    if (el) {
      const top = el.getBoundingClientRect().top + window.scrollY;
      window.scrollTo(0, top - 60);
    }
  });
  await mobile.waitForTimeout(400);
  await mobile.screenshot({ path: path.join(artifactDir, `${prefix}_cards_featured_mobile.png`) });

  // --- 2. CV SERVICE PAGE & CARD ---
  console.log(`[${prefix}] CV desktop & mobile...`);
  await desktop.goto(`http://localhost:${port}/services/cv/`, { waitUntil: 'domcontentloaded' });
  await desktop.waitForTimeout(500);
  await desktop.screenshot({ path: path.join(artifactDir, `${prefix}_cv_page_desktop.png`) });

  await desktop.evaluate(() => {
    const el = document.querySelector('.cv-style-btn') || document.querySelector('#cv-submit');
    if (el) {
      const top = el.getBoundingClientRect().top + window.scrollY;
      window.scrollTo(0, top - 120);
    }
  });
  await desktop.waitForTimeout(400);
  await desktop.screenshot({ path: path.join(artifactDir, `${prefix}_cv_card_desktop.png`) });

  await mobile.goto(`http://localhost:${port}/services/cv/`, { waitUntil: 'domcontentloaded' });
  await mobile.waitForTimeout(500);
  await mobile.screenshot({ path: path.join(artifactDir, `${prefix}_cv_page_mobile.png`) });

  await mobile.evaluate(() => {
    const el = document.querySelector('.cv-style-btn') || document.querySelector('#cv-submit');
    if (el) {
      const top = el.getBoundingClientRect().top + window.scrollY;
      window.scrollTo(0, top - 100);
    }
  });
  await mobile.waitForTimeout(400);
  await mobile.screenshot({ path: path.join(artifactDir, `${prefix}_cv_card_mobile.png`) });

  // --- 3. DRIVER SHIELD PAGE & TRACK CARDS ---
  console.log(`[${prefix}] Driver Shield desktop & mobile...`);
  await desktop.goto(`http://localhost:${port}/services/driver-shield/`, { waitUntil: 'domcontentloaded' });
  await desktop.waitForTimeout(500);
  await desktop.screenshot({ path: path.join(artifactDir, `${prefix}_driver_shield_page_desktop.png`) });

  await desktop.evaluate(() => {
    const el = document.querySelector('.track-card');
    if (el) {
      const top = el.getBoundingClientRect().top + window.scrollY;
      window.scrollTo(0, top - 100);
    }
  });
  await desktop.waitForTimeout(400);
  await desktop.screenshot({ path: path.join(artifactDir, `${prefix}_driver_shield_card_desktop.png`) });

  await mobile.goto(`http://localhost:${port}/services/driver-shield/`, { waitUntil: 'domcontentloaded' });
  await mobile.waitForTimeout(500);
  await mobile.screenshot({ path: path.join(artifactDir, `${prefix}_driver_shield_page_mobile.png`) });

  await mobile.evaluate(() => {
    const el = document.querySelector('.track-card');
    if (el) {
      const top = el.getBoundingClientRect().top + window.scrollY;
      window.scrollTo(0, top - 80);
    }
  });
  await mobile.waitForTimeout(400);
  await mobile.screenshot({ path: path.join(artifactDir, `${prefix}_driver_shield_card_mobile.png`) });

  await browser.close();
  console.log(`Focused screenshots for [${prefix}] complete!`);
} catch (e) {
  console.error('Error during focused screenshot capture:', e);
} finally {
  server.close();
}
