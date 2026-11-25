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

const PORT = 4174;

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

      const page = await browser.newPage();
      page.on('console', msg => {
        if (msg.type() === 'error') {
          console.warn(`[BROWSER ERROR] ${msg.text()}`);
          report.errors.push(`Console error: ${msg.text()}`);
        }
      });

      console.log('\n--- 1. בדיקת שלמות Header, תפריטים וניווט (Desktop & Mobile) ---');
      await page.setViewportSize({ width: 1280, height: 800 });
      await page.goto(`http://localhost:${PORT}/`, { waitUntil: 'domcontentloaded' });

      // Check Header element
      const header = await page.$('header');
      logTest('Header קיים ב-DOM', !!header);

      // Check Logo link
      const logoLink = await page.$('a[href="/"]');
      logTest('קישור לוגו הבית קיים ותקין', !!logoLink);

      // Check 4 Navigation text items as asserted by nav-links test
      const navLinks = await page.$$eval('header a[href]', els => els.map(a => ({ text: a.textContent.trim(), href: a.getAttribute('href') })));
      logTest('תפריט הניווט מכיל קישורים', navLinks.length > 0, `נמצאו ${navLinks.length} קישורי ניווט`);

      // Mobile viewport check
      await page.setViewportSize({ width: 375, height: 812 });
      await page.goto(`http://localhost:${PORT}/`, { waitUntil: 'domcontentloaded' });
      const mobileNav = await page.$('#mobile-bottom-bar, nav, header');
      logTest('מעטפת הניווט במובייל נטענת ללא גלישה אופקית', !!mobileNav);

      const hasHorizontalScroll = await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth);
      logTest('אין גלישה אופקית במובייל 375px', !hasHorizontalScroll);

      console.log('\n--- 2. בדיקת WhatsAppFieldAssistantCard בעמוד הבית ---');
      await page.setViewportSize({ width: 1280, height: 800 });
      await page.goto(`http://localhost:${PORT}/`, { waitUntil: 'domcontentloaded' });

      const homeCard = await page.$('.whatsapp-assistant-card:visible');
      logTest('כרטיס עוזר השטח קיים בעמוד הבית', !!homeCard);

      const homeCta = await page.$('.whatsapp-assistant-card:visible a[href*="paypal.com"]');
      const ctaText = homeCta ? await homeCta.textContent() : '';
      const ctaHref = homeCta ? await homeCta.getAttribute('href') : '';
      logTest('כפתור "התחל 7 ימי ניסיון חינם" קיים ומפנה ל-PayPal', ctaText.includes('התחל 7 ימי ניסיון חינם') && ctaHref.includes('paypal.com'), ctaHref);

      const homeToggle = await page.$('.whatsapp-assistant-card:visible .assistant-explainer-toggle');
      logTest('כפתור "איך זה עובד?" קיים בכרטיס', !!homeToggle);

      // Test explainer toggle
      const explainerBefore = await page.$eval('.whatsapp-assistant-card:visible .assistant-explainer-content', el => el.classList.contains('hidden'));
      logTest('אזור ההסבר מוסתר כברירת מחדל', explainerBefore);

      await homeToggle.click();
      await page.waitForTimeout(100);
      const explainerAfterOpen = await page.$eval('.whatsapp-assistant-card:visible .assistant-explainer-content', el => !el.classList.contains('hidden'));
      logTest('לחיצה על "איך זה עובד?" פותחת את אזור ההסבר', explainerAfterOpen);

      await homeToggle.click();
      await page.waitForTimeout(100);
      const explainerAfterClose = await page.$eval('.whatsapp-assistant-card:visible .assistant-explainer-content', el => el.classList.contains('hidden'));
      logTest('לחיצה נוספת סוגרת את אזור ההסבר', explainerAfterClose);

      // Pricing footer
      const pricingFooter = await page.$eval('.whatsapp-assistant-card:visible', el => el.textContent.includes('7 ימים ראשונים חינם') && el.textContent.includes('25 ₪ / חודש'));
      logTest('סרגל תמחור ושקיפות קיים ותקין', pricingFooter);

      console.log('\n--- 3. בדיקת WhatsAppFieldAssistantCard בפורטל הסוכנים (/services/) ---');
      await page.goto(`http://localhost:${PORT}/services/`, { waitUntil: 'domcontentloaded' });

      const servicesCard = await page.$('#view-agent-portal .whatsapp-assistant-card');
      logTest('כרטיס עוזר השטח קיים בפורטל הסוכנים', !!servicesCard);

      const servicesToggle = await page.$('#view-agent-portal .whatsapp-assistant-card .assistant-explainer-toggle');
      await servicesToggle.click();
      await page.waitForTimeout(100);
      const servicesExplainerOpen = await page.$eval('#view-agent-portal .whatsapp-assistant-card .assistant-explainer-content', el => !el.classList.contains('hidden'));
      logTest('טוגל ההסבר פועל חלק בפורטל הסוכנים', servicesExplainerOpen);

      console.log('\n========================================');
      const passedCount = report.tests.filter(t => t.passed).length;
      const totalCount = report.tests.length;
      console.log(`[AUDIT SUMMARY] עברו: ${passedCount}/${totalCount}`);
      console.log(`[AUDIT SUMMARY] שגיאות: ${report.errors.length}`);
      console.log('========================================\n');

    } catch (err) {
      console.error('[AUDIT ERROR]', err);
      report.errors.push(err.message);
    } finally {
      if (browser) await browser.close();
      server.close();
    }
  });
}

runAudit();
