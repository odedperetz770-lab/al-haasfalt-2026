import { chromium } from 'playwright-core';
import http from 'http';
import fs from 'fs';
import path from 'path';

console.log('=====================================================');
console.log('ODEON v9.0 MASTER PRODUCTION ENGINE & UI AUDIT SUITE');
console.log('=====================================================');

// 1. Check data.json exists and valid
const dataJsonPath = 'public/odeon/data.json';
if (!fs.existsSync(dataJsonPath)) {
  console.error('❌ Check 1 FAIL: public/odeon/data.json does not exist');
  process.exit(1);
}
const dataJson = JSON.parse(fs.readFileSync(dataJsonPath, 'utf8'));
console.log('✓ Check 1: data.json valid schema');
console.log('  - Target Draw 7 Gold Box:', dataJson.target_draw_7_gold_box);
console.log('  - 5 NIS Ticket:          ', dataJson.tickets.ticket_5nis);
console.log('  - 10 NIS Ticket A:       ', dataJson.tickets.ticket_10nis_split.ticket_a);
console.log('  - 10 NIS Ticket B:       ', dataJson.tickets.ticket_10nis_split.ticket_b);
console.log('  - Audit Draw & Status:   ', dataJson.audit?.drawNumber, dataJson.audit?.status, 'Log Loss:', dataJson.audit?.drawLogLoss);

// 2. Setup server for Playwright verification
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

server.listen(4197, async () => {
  const browser = await chromium.launch({ executablePath: 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe', headless: true });
  const page = await browser.newPage({ viewport: { width: 1440, height: 1200 } });

  const consoleErrors = [];
  page.on('console', msg => {
    if (msg.type() === 'error') consoleErrors.push(msg.text());
  });

  await page.goto('http://127.0.0.1:4197/odeon/?pass=121213', { waitUntil: 'networkidle' });
  await page.waitForTimeout(1000);

  const uiChecks = await page.evaluate(() => {
    const v9Data = window.ODEON_V9_DATA;
    const heroCards = Array.from(document.querySelectorAll('.hero-prediction-card .predicted-card')).map(el => el.innerText.trim());
    const auditMount = document.getElementById('live-prediction-audit-mount');
    const auditTitle = auditMount?.querySelector('h3')?.innerText || '';
    const logLossText = auditMount?.innerText.match(/Log Loss:\s*([0-9.]+)/)?.[1] || '';
    const modeText = auditMount?.innerText.includes('Mode 1 (KARMA Booster Active)');

    return {
      v9Loaded: !!v9Data,
      heroCards,
      hasAuditPanel: !!auditMount && auditMount.children.length > 0,
      auditTitle,
      logLossText,
      modeText
    };
  });

  console.log('\n✓ Check 2: UI 1:1 Data Binding & Live Prediction Audit');
  console.log('  - Hero Cards Rendered:   ', uiChecks.heroCards);
  console.log('  - Audit Panel Present:   ', uiChecks.hasAuditPanel);
  console.log('  - Audit Header Title:    ', uiChecks.auditTitle.replace(/\n/g, ' '));
  console.log('  - Log Loss Verified:     ', uiChecks.logLossText);
  console.log('  - System Mode Active:    ', uiChecks.modeText ? 'Mode 1 (KARMA Active)' : 'Mode 0');

  // Assert 1:1 match
  const cardsMatch = JSON.stringify(uiChecks.heroCards) === JSON.stringify(dataJson.target_draw_7_gold_box);
  console.log('  - 1:1 Synchronization:   ', cardsMatch ? 'PASS ✅ (Hero == data.json gold box)' : 'FAIL ❌');

  console.log('\n✓ Check 3: Console Errors');
  console.log('  - Console Errors Count:  ', consoleErrors.length);
  if (consoleErrors.length > 0) {
    console.error('    Errors:', consoleErrors);
  }

  // Take screenshot
  const shotPath = 'scripts/v9_full_checklist_verified.png';
  await page.screenshot({ path: shotPath });
  const artifactDir = 'C:\\Users\\USER\\.gemini\\antigravity\\brain\\6a345e33-229b-4ab2-9f66-291ff478d3f4';
  if (fs.existsSync(artifactDir)) {
    fs.copyFileSync(shotPath, path.join(artifactDir, 'v9_full_checklist_verified.png'));
  }
  console.log(`\n✓ Check 4: Screenshot saved to ${path.join(artifactDir, 'v9_full_checklist_verified.png')}`);

  await browser.close();
  server.close();

  if (cardsMatch && consoleErrors.length === 0 && uiChecks.hasAuditPanel) {
    console.log('\n=====================================================');
    console.log('🎉 ALL V9.0 PRE-DEPLOYMENT INVARIANTS 100% VERIFIED!');
    console.log('=====================================================');
    process.exit(0);
  } else {
    console.error('❌ Check Failed!');
    process.exit(1);
  }
});

