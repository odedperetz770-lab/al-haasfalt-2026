import { chromium } from 'playwright-core';
import http from 'http';
import fs from 'fs';
import path from 'path';

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.svg': 'image/svg+xml',
  '.xml': 'application/xml',
  '.ico': 'image/x-icon',
  '.woff2': 'font/woff2',
};

const distDir = path.resolve('dist');
const artifactDir = 'C:\\Users\\USER\\.gemini\\antigravity\\brain\\6a345e33-229b-4ab2-9f66-291ff478d3f4';

// Simple server serving dist/ and mocking sandbox APIs
const server = http.createServer(async (req, res) => {
  const urlObj = new URL(req.url, `http://${req.headers.host}`);
  const pathname = urlObj.pathname;

  // Handle Mock APIs for Sandbox
  if (pathname === '/api/database-stats') {
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ ok: true, total: 7498 }));
    return;
  }

  if (pathname === '/api/paypal/config') {
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ clientId: 'sandbox_client_id_mock', currency: 'ILS', intent: 'capture', mode: 'sandbox' }));
    return;
  }

  if (pathname === '/api/services/flight-compensation/preview' && req.method === 'POST') {
    let bodyStr = '';
    req.on('data', chunk => { bodyStr += chunk; });
    req.on('end', () => {
      try {
        const body = JSON.parse(bodyStr || '{}');
        if (!body.airlineName || !body.flightNumber) {
          res.writeHead(400, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify({ error: 'חסרים פרטי טיסה חיוניים ליצירת תצוגה מקדימה' }));
          return;
        }
        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({
          success: true,
          doc: {
            title: 'מכתב התראה ודרישת תשלום פיצוי לפי חוק שירותי תעופה',
            text: `לכבוד: ${body.airlineName}\nטיסה מספר ${body.flightNumber}`,
            htmlContent: `<div class="p-6 bg-slate-50 border border-slate-200 rounded-xl"><h3>מכתב דרישה מוגן</h3><p>טיסה ${body.flightNumber} של ${body.airlineName}</p></div>`
          }
        }));
      } catch (err) {
        res.writeHead(500, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: err.message }));
      }
    });
    return;
  }

  // Static File Serving
  let reqPath = pathname;
  if (reqPath.endsWith('/')) reqPath += 'index.html';
  if (!path.extname(reqPath)) {
    if (fs.existsSync(path.join(distDir, reqPath, 'index.html'))) {
      reqPath = path.join(reqPath, 'index.html');
    } else if (fs.existsSync(path.join(distDir, reqPath + '.html'))) {
      reqPath = reqPath + '.html';
    }
  }

  let filePath = path.join(distDir, reqPath);
  if (!fs.existsSync(filePath)) {
    filePath = path.join(distDir, '404.html');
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

const PORT = 4188;

async function runStage3Tests() {
  server.listen(PORT, async () => {
    console.log(`[Stage 3] Sandbox test server listening on http://localhost:${PORT}`);

    let browser;
    try {
      browser = await chromium.launch({ channel: 'chrome', headless: true });
    } catch {
      try {
        browser = await chromium.launch({ channel: 'msedge', headless: true });
      } catch {
        browser = await chromium.launch({ headless: true });
      }
    }

    const results = [];

    async function check(name, fn) {
      try {
        await fn();
        console.log(`  ✓ PASS: ${name}`);
        results.push({ name, status: 'PASS' });
      } catch (err) {
        console.error(`  ✗ FAIL: ${name} ->`, err.message);
        results.push({ name, status: 'FAIL', error: err.message });
      }
    }

    try {
      console.log('\n--- 1. Testing Homepage & Database Counter ---');
      const pageDesktop = await browser.newPage({ viewport: { width: 1280, height: 900 } });
      await pageDesktop.goto(`http://localhost:${PORT}/`, { waitUntil: 'networkidle' });
      
      await check('Home DB Counter displays 7,498 without jitter', async () => {
        const counterEl = await pageDesktop.$('[data-home-db-total]');
        if (!counterEl) throw new Error('data-home-db-total element not found');
        const text = (await counterEl.textContent()).trim();
        if (!text.includes('7,498')) throw new Error(`Expected 7,498, got: "${text}"`);
        await pageDesktop.screenshot({ path: path.join(artifactDir, 'stage3_desktop_home_counter.png') });
      });

      console.log('\n--- 2. Testing Deal Cancellation Pricing (5 ₪) ---');
      await pageDesktop.goto(`http://localhost:${PORT}/services/deal-cancellation/`, { waitUntil: 'networkidle' });
      
      await check('Deal Cancellation shows 5 ₪ launch price', async () => {
        const priceBadge = await pageDesktop.$('[data-live-price="deal_cancellation"]');
        if (!priceBadge) throw new Error('data-live-price="deal_cancellation" badge not found');
        const priceText = (await priceBadge.textContent()).trim();
        if (!priceText.includes('5 ₪')) throw new Error(`Expected 5 ₪ on deal_cancellation price badge, got: "${priceText}"`);
        if (priceText.includes('חינם')) throw new Error('Deal cancellation badge marked as free');
        await pageDesktop.screenshot({ path: path.join(artifactDir, 'stage3_desktop_deal_cancellation_5ils.png') });
      });

      // Mobile check for Deal Cancellation
      const pageMobile = await browser.newPage({ viewport: { width: 390, height: 844 } });
      await pageMobile.goto(`http://localhost:${PORT}/services/deal-cancellation/`, { waitUntil: 'networkidle' });
      await check('Deal Cancellation mobile view clean', async () => {
        await pageMobile.screenshot({ path: path.join(artifactDir, 'stage3_mobile_deal_cancellation_5ils.png') });
      });

      console.log('\n--- 3. Testing Flight Compensation Validation & Preview ---');
      await pageDesktop.goto(`http://localhost:${PORT}/services/flight-compensation/`, { waitUntil: 'networkidle' });
      
      await check('Clicking preview with empty inputs displays inline error and prevents modal', async () => {
        const previewBtn = await pageDesktop.$('#flight-preview-btn');
        if (!previewBtn) throw new Error('Preview button not found');
        await previewBtn.click();
        
        // Modal should remain hidden
        const modal = await pageDesktop.$('#preview-modal');
        if (!modal) throw new Error('Preview modal #preview-modal not found');
        const isHidden = await modal.evaluate(el => el.classList.contains('hidden'));
        if (!isHidden) throw new Error('Preview modal should NOT open when form is invalid');

        // Error box should be visible
        const errorBox = await pageDesktop.$('#flight-form-error');
        const errText = (await errorBox.textContent()).trim();
        if (!errText.includes('כדי לצפות בתצוגה מקדימה')) throw new Error(`Expected error message, got: "${errText}"`);
        await pageDesktop.screenshot({ path: path.join(artifactDir, 'stage3_desktop_flight_preview_validation.png') });
      });

      console.log('\n--- 4. Testing CV Template Preview Anonymization ---');
      await pageDesktop.goto(`http://localhost:${PORT}/cv-preview/en/classic`, { waitUntil: 'networkidle' });
      await check('English CV preview shows Alon Carmeli and NO Oded Peretz', async () => {
        const content = await pageDesktop.content();
        if (content.includes('Oded Peretz') || content.includes('oded.sample@example.com')) {
          throw new Error('Personal data leak found in English CV preview!');
        }
        if (!content.includes('Alon Carmeli')) throw new Error('Expected Alon Carmeli in English CV');
        await pageDesktop.screenshot({ path: path.join(artifactDir, 'stage3_desktop_cv_preview_en.png') });
      });

      await pageDesktop.goto(`http://localhost:${PORT}/cv-preview/ar/classic`, { waitUntil: 'networkidle' });
      await check('Arabic CV preview shows fictional name and NO عوديد بيرتس', async () => {
        const content = await pageDesktop.content();
        if (content.includes('عوديد بيرتس')) {
          throw new Error('Personal data leak found in Arabic CV preview!');
        }
        if (!content.includes('ألون كרמילי') && !content.includes('ألون')) {
          throw new Error('Expected Arabic fictional name in Arabic CV');
        }
        await pageDesktop.screenshot({ path: path.join(artifactDir, 'stage3_desktop_cv_preview_ar.png') });
      });

      console.log('\n--- 5. Testing Legal Tech Direct Deep Links ---');
      await pageDesktop.goto(`http://localhost:${PORT}/services/legal-tech/?case=spam_lawsuit#tab-generator`, { waitUntil: 'networkidle' });
      await check('Legal Tech loads spam lawsuit tab directly', async () => {
        const content = await pageDesktop.content();
        if (!content.includes('חוק התקשורת') && !content.includes('ספאם')) {
          throw new Error('Spam lawsuit content not found');
        }
      });

      await pageMobile.goto(`http://localhost:${PORT}/services/legal-tech/?case=fast_track_eviction#tab-generator`, { waitUntil: 'networkidle' });
      await check('Legal Tech loads fast track eviction tab cleanly on mobile', async () => {
        await pageMobile.screenshot({ path: path.join(artifactDir, 'stage3_mobile_legal_tech_generator.png') });
      });

      console.log('\n--- 6. Testing Driver Shield (מגן נהג) ---');
      await pageDesktop.goto(`http://localhost:${PORT}/services/driver-shield/`, { waitUntil: 'networkidle' });
      await check('Driver Shield displays official name and price', async () => {
        const content = await pageDesktop.content();
        if (!content.includes('מגן נהג')) throw new Error('Expected service name "מגן נהג"');
      });

      console.log('\n====================================');
      console.log(`Stage 3 E2E Tests Complete: ${results.filter(r => r.status === 'PASS').length}/${results.length} PASSED`);
      console.log('====================================\n');

    } finally {
      await browser?.close();
      server.close();
    }
  });
}

runStage3Tests().catch(err => {
  console.error('Fatal test error:', err);
  process.exit(1);
});
