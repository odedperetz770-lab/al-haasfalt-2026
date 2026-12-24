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

const PORT = 4174;
server.listen(PORT, async () => {
  console.log(`[Hallmark Guard] Server listening on http://localhost:${PORT}`);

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

  const viewports = [
    { name: 'Desktop (1280px)', width: 1280, height: 800 },
    { name: 'Mobile (390px - iPhone 12/13/14)', width: 390, height: 844 },
    { name: 'Mobile (360px - Small Android)', width: 360, height: 800 },
  ];

  const pagesToAudit = [
    '/',
    '/services/',
    '/database/',
    '/goready/',
    '/services/small-claim-filing/',
    '/services/driver-shield/',
    '/services/cv/',
    '/services/flight-compensation/',
    '/services/lectures/',
    '/about/'
  ];

  let hasOverflowFailure = false;

  for (const vp of viewports) {
    console.log(`\n--- Testing Viewport: ${vp.name} ---`);
    const page = await browser.newPage({ viewport: { width: vp.width, height: vp.height } });

    for (const urlPath of pagesToAudit) {
      await page.goto(`http://localhost:${PORT}${urlPath}`, { waitUntil: 'domcontentloaded' });
      await page.waitForTimeout(300);

      // Audit buttons and links that look like action buttons or have button roles / classes
      const overflows = await page.evaluate(() => {
        const issues = [];
        const selector = 'button, a.fs-btn, a[class*="btn"], .btn, [role="button"]';
        const elements = document.querySelectorAll(selector);

        elements.forEach((el, index) => {
          // Check visibility
          const rect = el.getBoundingClientRect();
          if (rect.width === 0 || rect.height === 0) return;
          const style = window.getComputedStyle(el);
          if (style.display === 'none' || style.visibility === 'hidden' || style.opacity === '0') return;

          // Overflow check: scrollWidth > clientWidth + 1.5 allows for subpixel rounding
          if (el.scrollWidth > el.clientWidth + 1.5) {
            issues.push({
              tag: el.tagName.toLowerCase(),
              text: (el.innerText || el.textContent || '').trim().substring(0, 50),
              className: el.className,
              clientWidth: el.clientWidth,
              scrollWidth: el.scrollWidth,
            });
          }
        });

        return issues;
      });

      if (overflows.length > 0) {
        console.error(`❌ Overflow detected on ${urlPath} (${vp.name}):`);
        for (const iss of overflows) {
          console.error(`   - <${iss.tag}> "${iss.text}" [${iss.clientWidth}px vs scroll ${iss.scrollWidth}px]`);
        }
        hasOverflowFailure = true;
      } else {
        console.log(`✓ ${urlPath} clean (no button overflows)`);
      }
    }

    await page.close();
  }

  await browser.close();
  server.close();

  if (hasOverflowFailure) {
    console.error('\n🚨 Hallmark Guard check FAILED: Text clipping / button overflow detected!');
    process.exit(1);
  } else {
    console.log('\n✅ Hallmark Guard check PASSED: All action buttons have 100% visible text across mobile and desktop.');
    process.exit(0);
  }
});

