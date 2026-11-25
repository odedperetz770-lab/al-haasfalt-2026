import { chromium } from 'playwright-core';
import http from 'http';
import fs from 'fs';
import path from 'path';

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.csv': 'text/csv; charset=utf-8'
};

const server = http.createServer((req, res) => {
  let reqPath = req.url.split('?')[0];
  if (reqPath === '/' || reqPath === '/odeon' || reqPath === '/odeon/') reqPath = '/odeon/index.html';
  if (reqPath.startsWith('/odeon/api/dashboard-view')) {
    const dbHtml = fs.readFileSync('public/odeon/dashboard-view.html', 'utf8');
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
    return res.end(dbHtml);
  }
  const filePath = path.join(process.cwd(), 'public', reqPath.replace(/^\//, ''));
  if (fs.existsSync(filePath) && fs.statSync(filePath).isFile()) {
    const ext = path.extname(filePath);
    res.writeHead(200, { 'Content-Type': MIME_TYPES[ext] || 'text/plain' });
    return res.end(fs.readFileSync(filePath));
  }
  res.writeHead(404);
  res.end('Not found: ' + reqPath);
});

server.listen(4198, async () => {
  console.log('Test server listening on http://127.0.0.1:4198');
  const browser = await chromium.launch({ executablePath: 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe', headless: true });
  const page = await browser.newPage({ viewport: { width: 1440, height: 1100 } });

  const consoleErrors = [];
  page.on('console', msg => {
    if (msg.type() === 'error') consoleErrors.push(msg.text());
  });

  await page.goto('http://127.0.0.1:4198/odeon/?pass=121213', { waitUntil: 'networkidle' });
  await page.waitForTimeout(1000);

  const evaluation = await page.evaluate(() => {
    // 1. Check data.json loaded
    const v9Data = window.ODEON_V9_DATA;
    const v9GoldBox = v9Data ? v9Data.target_draw_7_gold_box : null;

    // 2. Check 4 Hero Cards
    const heroCards = Array.from(document.querySelectorAll('.hero-prediction-card .predicted-card')).map(el => el.innerText.trim());

    // 3. Check Target Draw 7 Gold Box in Timeline
    const timelineBox = document.querySelector('.draw-box-target[data-bind="target_draw_7_gold_box"]');
    const timelineCards = timelineBox ? Array.from(timelineBox.querySelectorAll('.card-pill')).map(el => el.innerText.trim()) : [];

    // 4. Check 5 NIS Ticket in Aside / Summary
    const ticket5Text = document.querySelector('.ticket-card .ticket-numbers')?.innerText || '';

    // 5. Check Live Prediction Audit Panel
    const auditMount = document.getElementById('live-prediction-audit-mount');
    const auditTitle = auditMount ? auditMount.querySelector('h3')?.innerText : null;
    const auditText = auditMount ? auditMount.innerText : '';

    return {
      v9DataExists: !!v9Data,
      v9GoldBox,
      heroCards,
      timelineCards,
      auditTitle,
      auditTextSnippet: auditText.substring(0, 200),
      hasAuditPanel: !!auditMount && auditMount.children.length > 0
    };
  });

  console.log('Evaluation Results:', JSON.stringify(evaluation, null, 2));

  // Take screenshot of the top section including timeline and audit panel
  const shotPath = 'scripts/v9_stage2_live_audit_verified.png';
  await page.screenshot({ path: shotPath, fullPage: false });
  console.log(`Screenshot saved to ${shotPath}`);

  // Copy to artifact directory
  const artifactDir = 'C:\\Users\\USER\\.gemini\\antigravity\\brain\\6a345e33-229b-4ab2-9f66-291ff478d3f4';
  if (fs.existsSync(artifactDir)) {
    fs.copyFileSync(shotPath, path.join(artifactDir, 'v9_stage2_live_audit_verified.png'));
    console.log(`Copied screenshot to artifact directory: ${path.join(artifactDir, 'v9_stage2_live_audit_verified.png')}`);
  }

  await browser.close();
  server.close();

  if (consoleErrors.length > 0) {
    console.error('Console Errors detected:', consoleErrors);
    process.exit(1);
  } else {
    console.log('✅ ZERO CONSOLE ERRORS! Test passed successfully.');
    process.exit(0);
  }
});

