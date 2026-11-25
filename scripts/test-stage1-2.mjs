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

server.listen(3355, async () => {
  console.log('Test server listening on http://127.0.0.1:3355');
  const browser = await chromium.launch({ executablePath: 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe', headless: true });
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });

  page.on('console', msg => {
    if (msg.type() === 'error') console.log('[BROWSER ERROR]', msg.text());
  });

  await page.goto('http://127.0.0.1:3355/odeon/?pass=121213', { waitUntil: 'networkidle' });

  // 1. Stage 1 Check: 2 card rows per draw in timeline
  const timelineHtml = await page.evaluate(() => document.getElementById('timeline-slots-grid').innerHTML);
  console.log('Has prediction row:', timelineHtml.includes('חיזוי:'));
  console.log('Has no-frozen-prediction tag:', timelineHtml.includes('אין חיזוי מוקפא'));
  console.log('Has actual result row:', timelineHtml.includes('תוצאה אמיתית:'));

  // 2. Stage 2 Check: Cutoff time & blocked button
  const btnText = await page.evaluate(() => document.getElementById('btn-lock-forward-test').innerText);
  const btnDisabled = await page.evaluate(() => document.getElementById('btn-lock-forward-test').disabled);
  console.log('Main freeze button text:', btnText.trim(), '| Disabled:', btnDisabled);

  const headerBtnText = await page.evaluate(() => {
    const el = document.getElementById('btn-lock-forward-test-header');
    return el ? el.innerText : '';
  });
  const headerBtnDisabled = await page.evaluate(() => {
    const el = document.getElementById('btn-lock-forward-test-header');
    return el ? el.disabled : false;
  });
  console.log('Header freeze button text:', headerBtnText.trim(), '| Disabled:', headerBtnDisabled);

  // Take screenshot for Stage 1 & Stage 2
  await page.screenshot({ path: 'C:/Users/USER/.gemini/antigravity/brain/6a345e33-229b-4ab2-9f66-291ff478d3f4/stage1_and_stage2_live_cutoff_blocked.png' });
  console.log('Stage 1 and Stage 2 screenshot captured.');

  await browser.close();
  server.close();
});

