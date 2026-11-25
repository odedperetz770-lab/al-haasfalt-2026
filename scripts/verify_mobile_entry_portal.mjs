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

const PORT = 4176;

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

      const context = await browser.newContext();
      const page = await context.newPage();

      page.on('console', msg => {
        if (msg.type() === 'error') {
          console.warn(`[BROWSER ERROR] ${msg.text()}`);
          report.errors.push(`Console error: ${msg.text()}`);
        }
      });

      console.log('\n--- 1. בדיקת נחיתה ישירה במובייל (375x812) ---');
      await page.setViewportSize({ width: 375, height: 812 });

      // Navigate to root `/` on mobile
      await page.goto(`http://localhost:${PORT}/`, { waitUntil: 'domcontentloaded' });
      await page.waitForTimeout(300);

      const currentUrl = page.url();
      const isRootRoute = currentUrl.endsWith(`:${PORT}/`) || currentUrl.endsWith(`:${PORT}`);
      logTest('כניסה ל- / במובייל נשארת בנתיב הראשי (Root Route /)', isRootRoute, currentUrl);

      // Verify bottom nav active tab is "בית" (home)
      const isHomeTabActive = await page.$eval('[data-bottom-nav="home"]', el => el.getAttribute('aria-current') === 'page' || el.classList.contains('text-amber-400'));
      logTest('לשונית "בית" בסרגל התחתון מסומנת כפעילה (Active)', isHomeTabActive);

      // Verify Quick Actions bar (#agent-quick-actions)
      const quickActions = await page.$('#agent-quick-actions');
      logTest('סרגל גישה מהירה (#agent-quick-actions) קיים ומוצג תחת פורטל סוכני שטח', !!quickActions);
      const docsPill = await page.$('#agent-quick-actions a[href="/documents/"]');
      const contactPill = await page.$('#agent-quick-actions a[href="/contact/"]');
      logTest('כפתור "מסמכים וקונסול" וכפתור "פניות ולידים" קיימים בסרגל המהיר', !!docsPill && !!contactPill);

      // Verify bottom nav items: מסמכים and פניות
      const bottomDocs = await page.$('[data-bottom-nav="documents"]');
      const bottomContact = await page.$('[data-bottom-nav="contact"]');
      logTest('סרגל תחתון עודכן עם "מסמכים" ו-"פניות"', !!bottomDocs && !!bottomContact);

      // Verify portal tab bar is directly below Header
      const tabBar = await page.$('#portal-tab-bar');
      logTest('בורר הפורטלים (#portal-tab-bar) קיים', !!tabBar);

      const agentTab = await page.$('#page-tab-agent');
      const isAgentActive = await page.$eval('#page-tab-agent', el => el.getAttribute('aria-selected') === 'true' && el.className.includes('#0d9488'));
      logTest('פורטל סוכני שטח פעיל בירוק כברירת מחדל', isAgentActive);

      // Verify position of tab bar relative to viewport
      const tabBarBox = await tabBar.boundingBox();
      logTest('בורר הפורטלים ממוקם בראש המסך מתחת ל-Header', tabBarBox && tabBarBox.y < 160, `Y: ${tabBarBox?.y}`);

      // Verify Section 1: מסלולי קורות חיים לשטח
      const cvSectionHeading = await page.$('h2:has-text("מסלולי קורות חיים לשטח")');
      logTest('כותרת "מסלולי קורות חיים לשטח" קיימת', !!cvSectionHeading);

      const headingBox = await cvSectionHeading.boundingBox();
      logTest('כותרת "מסלולי קורות חיים לשטח" מוצגת במסך הראשון (Fold)', headingBox && headingBox.y < 450, `Y: ${headingBox?.y}`);

      // Verify tab "יש לי קו״ח (שדרוג וליטוש)"
      const tab1 = await page.$('#cv-tab-btn-1');
      const tab1Active = await page.$eval('#cv-tab-btn-1', el => el.getAttribute('aria-selected') === 'true');
      logTest('הטאב "יש לי קו״ח (שדרוג וליטוש)" קיים ופעיל', tab1Active);

      const tab1Box = await tab1.boundingBox();
      logTest('הטאב "יש לי קו״ח" מוצג במסך הראשון', tab1Box && tab1Box.y < 550, `Y: ${tab1Box?.y}`);

      // Verify active panel with 5 ₪ card
      const panel1 = await page.$('#cv-panel-1:not(.hidden)');
      logTest('כרטיס קורות חיים (5 ₪) מוצג פעיל', !!panel1);

      // Verify horizontal scroll
      const hasHorizontalScroll = await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth);
      logTest('אין חריגת רוחב במובייל (375px)', !hasHorizontalScroll);

      console.log('\n--- 2. בדיקת מיקום שירותי הדגל (WhatsApp Assistant & Digital Field Card) ---');
      // Verify flagship cards are placed AFTER Section 1 (CV paths)
      const relativeOrder = await page.evaluate(() => {
        const h2s = Array.from(document.querySelectorAll('h2'));
        const cvHeading = h2s.find(h => h.textContent.includes('מסלולי קורות חיים לשטח'));
        const cvSection = cvHeading?.closest('section');
        const flagshipCard = document.querySelector('.whatsapp-assistant-card');
        if (!cvSection || !flagshipCard) return false;
        return (cvSection.compareDocumentPosition(flagshipCard) & Node.DOCUMENT_POSITION_FOLLOWING) !== 0;
      });
      logTest('שירותי הדגל ממוקמים לאחר אזור מסלולי קורות החיים (לא דוחקים אותו)', relativeOrder);

      console.log('\n--- 3. בדיקת דסקטופ (1280x800) ללא שבירה ---');
      await page.setViewportSize({ width: 1280, height: 800 });
      await page.goto(`http://localhost:${PORT}/`, { waitUntil: 'domcontentloaded' });
      await page.waitForTimeout(200);

      const desktopUrl = page.url();
      logTest('בדסקטופ דף הבית נשאר ב- / ללא הפניה', desktopUrl.endsWith(`:${PORT}/`));

      await page.goto(`http://localhost:${PORT}/services/`, { waitUntil: 'domcontentloaded' });
      const desktopHeroVisible = await page.$eval('#services-hero-field', el => !el.classList.contains('hidden') && window.getComputedStyle(el).display !== 'none');
      logTest('בדסקטופ כותרת ה-Hero של סוכני שטח מוצגת', desktopHeroVisible);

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
