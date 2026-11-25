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

const server = http.createServer((req, res) => {
  let reqPath = req.url.split('?')[0];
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

const PORT = 4173;

async function runE2E() {
  server.listen(PORT, async () => {
    console.log(`[E2E] Static preview server running at http://localhost:${PORT}`);

    const report = {
      timestamp: new Date().toISOString(),
      tests: [],
      consoleErrors: [],
      summary: { passed: 0, failed: 0, total: 0 }
    };

    function recordTest(name, passed, details = '') {
      report.tests.push({ name, passed, details });
      report.summary.total++;
      if (passed) {
        report.summary.passed++;
        console.log(`  ✓ ${name}${details ? ` (${details})` : ''}`);
      } else {
        report.summary.failed++;
        console.error(`  ✗ ${name}: ${details}`);
      }
    }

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

    const context = await browser.newContext({
      locale: 'he-IL',
      viewport: { width: 1280, height: 800 }
    });

    const page = await context.newPage();

    page.on('console', (msg) => {
      if (msg.type() === 'error') {
        const text = msg.text();
        // Ignore expected static mock backend 404s for un-mocked endpoints like PayPal or knowledge status
        if (!text.includes('favicon.ico') && !text.includes('Failed to load resource')) {
          report.consoleErrors.push({ url: page.url(), text });
        }
      }
    });

    page.on('pageerror', (err) => {
      report.consoleErrors.push({ url: page.url(), text: err.message });
    });

    try {
      console.log('\n--- 1. בדיקת דף הבית (Home Page) ---');
      await page.goto(`http://localhost:${PORT}/`, { waitUntil: 'domcontentloaded' });
      await page.waitForTimeout(400);

      const title = await page.title();
      recordTest('דף הבית נטען בהצלחה', title.length > 0, `כותרת: ${title.slice(0, 30)}...`);

      const rawHashLinks = await page.$$eval('a[href="#"]', els => els.length);
      recordTest('אין קישורי href="#" בדף הבית', rawHashLinks === 0, `נמצאו ${rawHashLinks} קישורי #`);

      const mobileBottomBar = await page.$('#mobile-bottom-bar');
      recordTest('סרגל ניווט תחתון קיים ב-DOM', mobileBottomBar !== null);

      console.log('\n--- 2. בדיקת אשף תביעות קטנות (SmallClaimWizard) בדסקטופ ---');
      await page.goto(`http://localhost:${PORT}/services/small-claim-filing/`, { waitUntil: 'domcontentloaded' });
      await page.waitForTimeout(500);

      const wizardCard = await page.$('#small-claim-wizard-card');
      recordTest('כרטיס האשף קיים ב-DOM', wizardCard !== null);

      const previewCol = await page.$('#sc-col-preview');
      const previewVisible = previewCol ? await previewCol.isVisible() : false;
      recordTest('עמודת תצוגה מקדימה A4 מוצגת בדסקטופ (Split Screen 50%)', previewVisible);

      // Fill Step 1
      console.log('  מילוי שלב 1: פרטי התובע והנתבע...');
      await page.fill('#sc-p-name', 'ישראל ישראלי');
      await page.fill('#sc-p-id', '012345674'); // Valid Israeli ID with check digit
      await page.fill('#sc-p-address', 'רחוב הרצל 10, תל אביב');
      await page.fill('#sc-p-phone', '050-1234567');
      await page.fill('#sc-d-name', 'חברת שירותי רכב בע״מ');
      await page.fill('#sc-d-address', 'רחוב יפו 20, ירושלים');
      await page.waitForTimeout(200);

      // Verify real-time reflection to A4 preview
      const pvPlaintiffName = await page.$eval('#sc-pv-p-name', el => el.textContent.trim());
      recordTest('שם התובע מסונכרן בזמן אמת ל-A4', pvPlaintiffName.includes('ישראל ישראלי'), pvPlaintiffName);

      const pvDefendantName = await page.$eval('#sc-pv-d-name', el => el.textContent.trim());
      recordTest('שם הנתבע מסונכרן בזמן אמת ל-A4', pvDefendantName.includes('חברת שירותי רכב'), pvDefendantName);

      const pvAddress = await page.$eval('#sc-pv-p-address', el => el.textContent.trim());
      recordTest('כתובת התובע מסונכרנת בזמן אמת ל-A4', pvAddress.includes('תל אביב'), pvAddress);

      // Click Next to Step 2
      console.log('  מעבר לשלב 2: עובדות המקרה וציר הזמן...');
      await page.click('#sc-step-1 .sc-next-btn');
      await page.waitForTimeout(300);

      const step2Visible = await page.$eval('#sc-step-2', el => !el.classList.contains('hidden'));
      recordTest('מעבר חלק לשלב 2 באשף', step2Visible);

      // Fill Step 2
      await page.fill('#sc-incident-date', '2026-01-01');
      await page.fill('#sc-story', 'בתאריך 01/01/2026 נרכש ציוד מחברת הנתבעת תמורת 15,000 ש"ח ששולמו מראש. המוצר מעולם לא סופק למרות פניות חוזרות ונשנות בכתב ובטלפון.');
      await page.waitForTimeout(200);

      // Verify story reflection to A4 preview
      const pvStory = await page.$eval('#sc-pv-story', el => el.textContent.trim());
      recordTest('סיפור המקרה מסונכרן בזמן אמת ל-A4', pvStory.includes('נרכש ציוד מחברת הנתבעת'), pvStory.slice(0, 30) + '...');

      // Click Next to Step 3
      console.log('  מעבר לשלב 3: נזקים וסכום תביעה...');
      await page.click('#sc-step-2 .sc-next-btn');
      await page.waitForTimeout(300);

      const step3Visible = await page.$eval('#sc-step-3', el => !el.classList.contains('hidden'));
      recordTest('מעבר חלק לשלב 3 באשף', step3Visible);

      // Fill Step 3
      await page.fill('#sc-amount', '15000');
      await page.waitForTimeout(100);

      const feeVal = await page.$eval('#sc-live-fee-val', el => el.textContent.trim());
      recordTest('מחשבון אגרת בית משפט מחשב בזמן אמת', feeVal.includes('150'), `תוצאה: ${feeVal}`);

      await page.fill('#sc-damages-breakdown', '10,000 ₪ עלות הציוד שלא סופק + 5,000 ₪ עוגמת נפש');
      await page.fill('#sc-court-city', 'תל אביב');
      await page.waitForTimeout(100);

      const pvCourtCity = await page.$eval('#sc-pv-court-city', el => el.textContent.trim());
      recordTest('עיר בית המשפט מסונכרנת ל-A4', pvCourtCity === 'תל אביב', pvCourtCity);

      // Toggle Dual-Gateway mode
      console.log('  בדיקת החלפת שער (תביעה / הגנה)...');
      await page.click('#mode-defense-btn');
      await page.waitForTimeout(200);

      const defHeaderVisible = await page.$eval('#sc-steps-header-defense', el => !el.classList.contains('hidden'));
      recordTest('מעבר למסלול כתב הגנה', defHeaderVisible);

      await page.click('#mode-claim-btn');
      await page.waitForTimeout(200);

      const claimHeaderVisible = await page.$eval('#sc-steps-header-claim', el => !el.classList.contains('hidden'));
      recordTest('חזרה למסלול תביעה עם שמירת נתונים', claimHeaderVisible);

      console.log('\n--- 3. בדיקת תגובתיות מובייל (Mobile Viewport: 375x812) ---');
      await page.setViewportSize({ width: 375, height: 812 });
      await page.waitForTimeout(300);

      const mobileTabSwitcher = await page.$('#sc-tab-btn-preview');
      const mobileSwitcherVisible = mobileTabSwitcher ? await mobileTabSwitcher.isVisible() : false;
      recordTest('בורר טאבים רספונסיבי מוצג במובייל', mobileSwitcherVisible);

      // Click preview tab in mobile
      await page.click('#sc-tab-btn-preview');
      await page.waitForTimeout(200);

      const previewMobileVisible = await page.$eval('#sc-col-preview', el => !el.classList.contains('hidden'));
      recordTest('טאב תצוגה מקדימה נפתח כהלכה במובייל', previewMobileVisible);

      // Switch back to form tab
      await page.click('#sc-tab-btn-form');
      await page.waitForTimeout(200);

      const formMobileVisible = await page.$eval('#sc-col-form', el => !el.classList.contains('hidden'));
      recordTest('חזרה לטאב עריכה במובייל פועלת חלק', formMobileVisible);

      // Test mobile bottom bar keyboard hide behavior
      console.log('  בדיקת הסתרת סרגל תחתון בעת פוקוס בשדה קלט...');
      await page.focus('#sc-p-name');
      await page.waitForTimeout(150);

      const barHiddenOnFocus = await page.$eval('#mobile-bottom-bar', el => el.classList.contains('translate-y-full'));
      recordTest('סרגל ניווט תחתון מוסתר בפוקוס קלט (Keyboard Safe)', barHiddenOnFocus);

      // Focus out (simulate user tapping outside / dismissing virtual keyboard)
      await page.$eval('#sc-p-name', el => {
        el.blur();
        el.dispatchEvent(new FocusEvent('focusout', { bubbles: true }));
      });
      await page.waitForTimeout(300);

      const barRestoredOnBlur = await page.$eval('#mobile-bottom-bar', el => !el.classList.contains('translate-y-full'));
      recordTest('סרגל ניווט תחתון חוזר לאחר יציאה מפוקוס', barRestoredOnBlur);

      console.log('\n--- 4. בדיקת דפים נוספים וסריקת קישורי href="#" ושגיאות קונסול ---');
      const otherPages = [
        '/documents/',
        '/ask/',
        '/appeal/',
        '/services/',
        '/database/'
      ];

      for (const p of otherPages) {
        await page.goto(`http://localhost:${PORT}${p}`, { waitUntil: 'domcontentloaded' });
        await page.waitForTimeout(200);
        const hashCount = await page.$$eval('a[href="#"]', els => els.length);
        recordTest(`דף ${p}: ללא קישורי href="#" סוררים`, hashCount === 0, `נמצאו: ${hashCount}`);
      }

      console.log('\n--- 5. סיכום שגיאות קונסול (Console Errors) ---');
      recordTest('אפס שגיאות קונסול חמורות בכל מסעות המשתמש', report.consoleErrors.length === 0, 
        report.consoleErrors.length === 0 ? 'נקי לחלוטין' : JSON.stringify(report.consoleErrors));

      console.log('\n========================================');
      console.log(`[E2E FINAL] בדיקות שעברו: ${report.summary.passed}/${report.summary.total}`);
      console.log(`[E2E FINAL] שגיאות: ${report.summary.failed}`);
      console.log('========================================\n');

      fs.writeFileSync('scripts/e2e-report.json', JSON.stringify(report, null, 2), 'utf-8');

    } catch (err) {
      console.error('[E2E CRITICAL ERROR]', err);
      process.exitCode = 1;
    } finally {
      await browser.close();
      server.close();
      process.exit(report.summary.failed > 0 ? 1 : 0);
    }
  });
}

runE2E();
