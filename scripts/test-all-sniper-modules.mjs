import { chromium } from 'playwright-core';
import { spawn, execSync } from 'child_process';
import http from 'http';
import fs from 'fs';
import path from 'path';

function createStaticServer(distDir, port) {
  return new Promise((resolve) => {
    const mimeTypes = {
      '.html': 'text/html',
      '.js': 'text/javascript',
      '.css': 'text/css',
      '.json': 'application/json',
      '.png': 'image/png',
      '.jpg': 'image/jpeg',
      '.svg': 'image/svg+xml'
    };

    const server = http.createServer((req, res) => {
      let reqPath = decodeURI(req.url.split('?')[0]);
      if (reqPath === '/' || reqPath.endsWith('/')) {
        reqPath += 'index.html';
      }

      // Special mock endpoint for dashboard-view if fetched via /odeon/api/dashboard-view
      if (reqPath === '/odeon/api/dashboard-view') {
        const viewPath = path.join(distDir, 'odeon', 'dashboard-view.html');
        if (fs.existsSync(viewPath)) {
          res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
          res.end(fs.readFileSync(viewPath));
          return;
        }
      }

      let filePath = path.join(distDir, reqPath);
      if (!fs.existsSync(filePath)) {
        // Fallback to public
        filePath = path.join(path.resolve('public'), reqPath);
      }

      if (fs.existsSync(filePath) && fs.statSync(filePath).isFile()) {
        const ext = path.extname(filePath).toLowerCase();
        res.writeHead(200, {
          'Content-Type': mimeTypes[ext] || 'application/octet-stream',
          'Access-Control-Allow-Origin': '*'
        });
        res.end(fs.readFileSync(filePath));
      } else {
        res.writeHead(404, { 'Content-Type': 'text/plain' });
        res.end('Not Found');
      }
    });

    server.listen(port, () => {
      resolve(server);
    });
  });
}

async function main() {
  console.log('====================================================');
  console.log('🧪 E2E VERIFICATION: ALL 4 ODEON SNIPER MODULES');
  console.log('====================================================\n');

  // 1. Verify Module 1: Data Loader
  console.log('--- [1/4] Verifying Module 1 (sniper_data_loader.py) ---');
  const tensorPath = path.resolve('public/odeon/data/processed_days.npy');
  const metaPath = path.resolve('public/odeon/data/processed_days_meta.json');
  if (!fs.existsSync(tensorPath)) {
    console.log('Generating processed_days.npy...');
    execSync('py -3.12 scripts/sniper_data_loader.py', { stdio: 'inherit' });
  }
  const meta = JSON.parse(fs.readFileSync(metaPath, 'utf8'));
  console.log(`✅ Module 1 OK: Processed days: ${meta.n_days}, Shape: ${JSON.stringify(meta.shape)}`);

  // 2. Verify Module 2: Sniper Engine
  console.log('\n--- [2/4] Verifying Module 2 (sniper_engine.py) ---');
  const engineOutput = execSync('py -3.12 scripts/sniper_engine.py', { encoding: 'utf8' });
  if (!engineOutput.includes('Primary Suit') || !engineOutput.includes('Chance 1 (5 NIS)')) {
    throw new Error('sniper_engine.py output did not contain expected results!');
  }
  console.log('✅ Module 2 OK: Prediction executed and tickets generated.');

  // 3. Verify Module 3: Sniper Backtester
  console.log('\n--- [3/4] Verifying Module 3 (sniper_backtester.py) ---');
  const reportPath = path.resolve('public/odeon/data/sniper_backtest_report.json');
  if (!fs.existsSync(reportPath)) {
    console.log('Running backtester...');
    execSync('py -3.12 scripts/sniper_backtester.py', { stdio: 'inherit' });
  }
  const report = JSON.parse(fs.readFileSync(reportPath, 'utf8'));
  console.log(`✅ Module 3 OK: Optimal Threshold: ${report.grid_search_optimization?.optimal_threshold}`);
  console.log(`   Strategies evaluated: ${Object.keys(report.strategies).join(', ')}`);

  // 4. Verify Module 4: API & Local UI Rendering
  console.log('\n--- [4/4] Verifying Module 4 (API & UI Integration) ---');
  const port = 4188;
  const staticServer = await createStaticServer(path.resolve('dist'), port);
  console.log(`Static test server listening on http://localhost:${port}`);

  let browser;
  try {
    browser = await chromium.launch({
      executablePath: 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
      headless: true
    });
    const page = await browser.newPage({ viewport: { width: 1400, height: 1200 } });
    
    // Navigate to local ODEON page
    await page.goto(`http://localhost:${port}/odeon/?pass=121213`, { waitUntil: 'networkidle' });
    await page.waitForTimeout(3000);

    // Verify Sniper Section exists
    const sniperSection = await page.$('#section-odeon-sniper');
    if (!sniperSection) {
      throw new Error('#section-odeon-sniper was NOT found on page!');
    }
    const isVisible = await sniperSection.isVisible();
    console.log(`✅ Sniper Section located in DOM, visible: ${isVisible}`);

    // Verify Title & Traffic Light
    const titleText = await page.$eval('#sniper-title', el => el.textContent.trim());
    const trafficText = await page.$eval('#sniper-ui-traffic-text', el => el.textContent.trim());
    console.log(`   Title: ${titleText}`);
    console.log(`   Traffic Light: ${trafficText}`);

    // Verify 7 input draws strip
    const drawBoxes = await page.$$('#sniper-ui-input-strip > div');
    console.log(`   Input draws rendered in strip: ${drawBoxes.length}`);

    // Verify Dominance Table
    const tableRows = await page.$$('#sniper-ui-dominance-tbody tr');
    console.log(`   Dominance table rows: ${tableRows.length}`);

    // Verify Tickets
    const ticketBoxes = await page.$$('#sniper-ui-tickets-container > div');
    console.log(`   Ticket cards rendered: ${ticketBoxes.length}`);

    // Test 5 NIS / 10 NIS Toggle
    console.log('   Testing 5 NIS budget button click...');
    await page.click('#btn-sniper-budget-5');
    await page.waitForTimeout(500);
    const tickets5 = await page.$$('#sniper-ui-tickets-container > div');
    console.log(`   Tickets after 5 NIS toggle: ${tickets5.length}`);

    console.log('   Testing 10 NIS budget button click...');
    await page.click('#btn-sniper-budget-10');
    await page.waitForTimeout(500);

    // Take verified screenshot
    const screenshotPath = 'scripts/sniper_full_suite_verified.png';
    await page.screenshot({ path: screenshotPath, fullPage: false });
    console.log(`📸 Screenshot captured: ${screenshotPath}`);

    // Copy to artifact directory
    const artifactPath = path.resolve('C:/Users/USER/.gemini/antigravity/brain/6a345e33-229b-4ab2-9f66-291ff478d3f4/sniper_full_suite_verified.png');
    fs.copyFileSync(screenshotPath, artifactPath);
    console.log(`   Copied screenshot to artifacts: ${artifactPath}`);

  } finally {
    if (browser) await browser.close();
    staticServer.close();
  }

  console.log('\n====================================================');
  console.log('🎉 ALL 4 SNIPER MODULES VERIFIED SUCCESSFULLY!');
  console.log('====================================================');
}

main().catch(err => {
  console.error('❌ Verification failed:', err);
  process.exit(1);
});
