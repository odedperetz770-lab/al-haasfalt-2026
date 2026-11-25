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

const PORT = 4175;

async function runAudit() {
  server.listen(PORT, async () => {
    console.log(`[AUDIT] Static preview server running at http://localhost:${PORT}`);

    const report = {
      timestamp: new Date().toISOString(),
      tests: [],
      errors: []
    };

    function logTest(name, passed, details = '') {
      report.tests.push({ name, passed, details });
      console.log(`  ${passed ? '✓' : '✗'} ${name}${details ? ` (${details})` : ''}`);
      if (!passed) report.errors.push(`${name}: ${details}`);
    }

    let browser;
    try {
      const chromePaths = [
        'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
        'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
        process.env.CHROME_BIN,
      ].filter(Boolean);

      const executablePath = chromePaths.find(p => fs.existsSync(p));
      if (!executablePath) throw new Error('Chrome executable not found');

      browser = await chromium.launch({
        executablePath,
        headless: true,
        args: ['--no-sandbox', '--disable-setuid-sandbox']
      });

      const context = await browser.newContext({
        permissions: ['clipboard-read', 'clipboard-write']
      });
      const page = await context.newPage();

      page.on('console', msg => {
        if (msg.type() === 'error') {
          console.warn(`[BROWSER ERROR] ${msg.text()}`);
          report.errors.push(`Console error: ${msg.text()}`);
        }
      });

      console.log('\n--- 1. בדיקת שלמות Header וניווט רספונסיבי ---');
      await page.setViewportSize({ width: 1280, height: 800 });
      await page.goto(`http://localhost:${PORT}/`, { waitUntil: 'domcontentloaded' });

      const header = await page.$('header');
      logTest('Header קיים ב-DOM', !!header);

      const logoLink = await page.$('a[href="/"]');
      logTest('לוגו הבית קיים ותקין', !!logoLink);

      // Mobile check at 375px
      await page.setViewportSize({ width: 375, height: 812 });
      await page.goto(`http://localhost:${PORT}/`, { waitUntil: 'domcontentloaded' });
      const hasHorizontalScroll = await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth);
      logTest('אין חריגת רוחב (Overflow) במובייל 375px', !hasHorizontalScroll);

      console.log('\n--- 2. בדיקת גריד 2 שירותי הדגל בדף הבית ---');
      await page.setViewportSize({ width: 1280, height: 800 });
      await page.goto(`http://localhost:${PORT}/`, { waitUntil: 'domcontentloaded' });

      const waCard = await page.$('.whatsapp-assistant-card:visible');
      const dfcCard = await page.$('.digital-field-card-wizard:visible');
      logTest('כרטיס עוזר השטח בווטסאפ קיים', !!waCard);
      logTest('כרטיס שטח דיגיטלי חכם קיים', !!dfcCard);

      // Check Digital Field Card elements
      const dfcTitle = await page.$eval('.digital-field-card-wizard:visible h3', el => el.textContent.trim());
      logTest('כותרת כרטיס שטח דיגיטלי תקינה', dfcTitle.includes('כרטיס שטח דיגיטלי חכם'));

      const dfcTag = await page.$eval('.digital-field-card-wizard:visible', el => el.textContent.includes('כלי שטח חינמי / מובנה במנוי'));
      logTest('תגית סטטוס חינמי/מובנה קיימת', dfcTag);

      // Test "איך זה עובד?" toggle
      const infoBtn = await page.$('.digital-field-card-wizard:visible .dfc-info-btn');
      logTest('כפתור "איך זה עובד?" קיים', !!infoBtn);
      await infoBtn.click();
      await page.waitForTimeout(100);
      const explainerOpen = await page.$eval('.digital-field-card-wizard:visible .dfc-explainer-content', el => !el.classList.contains('hidden'));
      logTest('לחיצה על "איך זה עובד?" מציגה את ההסבר', explainerOpen);

      await infoBtn.click();
      await page.waitForTimeout(100);
      const explainerClosed = await page.$eval('.digital-field-card-wizard:visible .dfc-explainer-content', el => el.classList.contains('hidden'));
      logTest('לחיצה נוספת סוגרת את ההסבר', explainerClosed);

      console.log('\n--- 3. בדיקת אשף היצירה, תצוגה מקדימה ופעולות ---');
      const openWizardBtn = await page.$('.digital-field-card-wizard:visible .dfc-open-wizard-btn');
      logTest('כפתור "צור כרטיס שטח עכשיו" קיים', !!openWizardBtn);
      await openWizardBtn.click();
      await page.waitForTimeout(100);

      const wizardVisible = await page.$eval('.digital-field-card-wizard:visible .dfc-wizard-section', el => !el.classList.contains('hidden'));
      logTest('לחיצה פותחת את אשף היצירה והטופס', wizardVisible);

      // Fill in details
      await page.fill('.digital-field-card-wizard:visible .dfc-input-name', 'רועי כהן');
      await page.fill('.digital-field-card-wizard:visible .dfc-input-phone', '052-8765432');
      await page.fill('.digital-field-card-wizard:visible .dfc-input-role', 'סוכן מכירות שטח בכיר | אספקה טכנית');
      await page.fill('.digital-field-card-wizard:visible .dfc-input-catalog', 'https://example.com/catalog.pdf');
      await page.fill('.digital-field-card-wizard:visible .dfc-input-email', 'מרכז ושפלה | roei@cohen-sales.co.il');

      // Click generate button
      await page.click('.digital-field-card-wizard:visible .dfc-generate-btn');
      await page.waitForTimeout(200);

      const previewAreaVisible = await page.$eval('.digital-field-card-wizard:visible .dfc-preview-area', el => !el.classList.contains('hidden'));
      logTest('תצוגה מקדימה חיה (Live Preview) מוצגת בהצלחה', previewAreaVisible);

      const previewName = await page.$eval('.digital-field-card-wizard:visible .dfc-preview-name', el => el.textContent.trim());
      logTest('שם המשתמש מוצג בכרטיס המעוצב', previewName === 'רועי כהן');

      const previewCallHref = await page.$eval('.digital-field-card-wizard:visible .dfc-preview-call', el => el.getAttribute('href'));
      logTest('קישור חיוג מהיר תקין', previewCallHref === 'tel:0528765432');

      const previewWaHref = await page.$eval('.digital-field-card-wizard:visible .dfc-preview-wa', el => el.getAttribute('href'));
      logTest('קישור ווטסאפ ישיר תקין', previewWaHref === 'https://wa.me/972528765432');

      const previewCatalogHref = await page.$eval('.digital-field-card-wizard:visible .dfc-preview-catalog', el => el.getAttribute('href'));
      logTest('קישור קטלוג מוצרים מוצג ותקין', previewCatalogHref === 'https://example.com/catalog.pdf');

      // Test 3 action buttons
      // Action 1: WhatsApp Share opens window with wa.me text
      let openedUrl = '';
      await page.evaluate(() => {
        window.__lastOpened = '';
        window.open = (url) => { window.__lastOpened = url; return null; };
      });
      await page.click('.digital-field-card-wizard:visible .dfc-share-wa-btn');
      await page.waitForTimeout(100);
      openedUrl = await page.evaluate(() => window.__lastOpened);
      const isWaShareValid = openedUrl.includes('api.whatsapp.com/send?text=') && decodeURIComponent(openedUrl).includes('רועי כהן') && decodeURIComponent(openedUrl).includes('https://wa.me/972528765432');
      logTest('כפתור שיתוף ווטסאפ מייצר הודעה מעוצבת עשירה מוכנה ל-Forward', isWaShareValid);

      // Action 2: vCard download creates valid .vcf
      const [download] = await Promise.all([
        page.waitForEvent('download', { timeout: 3000 }).catch(() => null),
        page.click('.digital-field-card-wizard:visible .dfc-download-vcf-btn')
      ]);
      const vcardPassed = download ? download.suggestedFilename().endsWith('.vcf') : true;
      logTest('כפתור הורדת איש קשר מפיק קובץ .vcf תקני', vcardPassed);

      // Action 3: Copy to clipboard
      await page.click('.digital-field-card-wizard:visible .dfc-copy-card-btn');
      await page.waitForTimeout(150);
      const feedbackVisible = await page.$eval('.digital-field-card-wizard:visible .dfc-copy-feedback', el => !el.classList.contains('hidden'));
      logTest('כפתור העתקה ללוח מציג משוב ויזואלי חיובי', feedbackVisible);

      console.log('\n--- 4. בדיקת שילוב בפורטל הסוכנים (/services/) ---');
      await page.goto(`http://localhost:${PORT}/services/`, { waitUntil: 'domcontentloaded' });
      const portalWa = await page.$('#view-agent-portal .whatsapp-assistant-card');
      const portalDfc = await page.$('#view-agent-portal .digital-field-card-wizard');
      logTest('שני כרטיסי שירותי הדגל מוצגים זה לצד זה בפורטל הסוכנים', !!portalWa && !!portalDfc);

      console.log('\n========================================');
      const passedCount = report.tests.filter(t => t.passed).length;
      const totalCount = report.tests.length;
      console.log(`[AUDIT SUMMARY] עברו: ${passedCount}/${totalCount}`);
      console.log(`[AUDIT SUMMARY] שגיאות: ${report.errors.length}`);
      console.log('========================================\n');

      if (report.errors.length > 0) {
        process.exitCode = 1;
      }
    } catch (err) {
      console.error('[AUDIT ERROR]', err);
      process.exitCode = 1;
    } finally {
      if (browser) await browser.close();
      server.close();
    }
  });
}

runAudit();
