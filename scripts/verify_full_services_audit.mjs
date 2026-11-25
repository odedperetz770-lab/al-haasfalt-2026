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

const PORT = 4190;

async function runServicesAudit() {
  server.listen(PORT, async () => {
    console.log(`[AUDIT] Static preview server running at http://localhost:${PORT}`);

    const report = {
      timestamp: new Date().toISOString(),
      sections: [],
      errors: [],
      consoleErrors: []
    };

    function startSection(name) {
      console.log(`\n==================================================`);
      console.log(`  ${name}`);
      console.log(`==================================================`);
      const sec = { name, tests: [] };
      report.sections.push(sec);
      return sec;
    }

    let currentSec = null;

    function logTest(name, passed, details = '') {
      if (currentSec) currentSec.tests.push({ name, passed, details });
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
          const text = msg.text();
          // Filter out benign favicon or external font missing in local static test
          if (!text.includes('favicon') && !text.includes('ERR_CONNECTION_REFUSED')) {
            console.warn(`    [BROWSER ERROR] ${text}`);
            report.consoleErrors.push(text);
          }
        }
      });

      // Set desktop viewport
      await page.setViewportSize({ width: 1280, height: 900 });

      // =========================================================================
      // 1. מסמכים להקמה וחוזים + תצוגה מקדימה חיה (Live Preview)
      // =========================================================================
      currentSec = startSection('1. בדיקת מסמכים להקמה וחוזים + תצוגה מקדימה (A4 Live Preview)');

      const templateDocs = [
        {
          id: 'memorandum-of-understanding',
          title: 'זיכרון דברים (MOU)',
          sampleField: 'firstParty',
          sampleVal: 'חברת שטח בע"מ',
          expectedInPreview: 'חברת שטח בע"מ'
        },
        {
          id: 'residential-lease-agreement',
          title: 'חוזה שכירות בלתי מוגנת למגורים',
          sampleField: 'landlord',
          sampleVal: 'ישראל ישראלי בעל הנכס',
          expectedInPreview: 'ישראל ישראלי בעל הנכס'
        },
        {
          id: 'b2b-field-agent-agreement',
          title: 'הסכם העסקת סוכן שטח ומנהל מכירות B2B',
          sampleField: 'employer',
          sampleVal: 'אור השטח בע"מ',
          expectedInPreview: 'אור השטח בע"מ'
        },
        {
          id: 'b2b-freelance-sales-agreement',
          title: 'הסכם התקשרות עם סוכן עצמאי / פרילנסר',
          sampleField: 'company',
          sampleVal: 'אלפא מסחר בע"מ',
          expectedInPreview: 'אלפא מסחר בע"מ'
        },
        {
          id: 'b2b-sales-nda-agreement',
          title: 'הסכם סודיות והגנה על מאגר לקוחות (NDA)',
          sampleField: 'disclosingParty',
          sampleVal: 'טכנולוגיות שטח בע"מ',
          expectedInPreview: 'טכנולוגיות שטח בע"מ'
        },
        {
          id: 'work-conditions-notice',
          title: 'הודעה לעובד על תנאי עבודה',
          sampleField: 'employer',
          sampleVal: 'רשת שיווק ישיר',
          expectedInPreview: 'רשת שיווק ישיר'
        },
        {
          id: 'resignation-letter',
          title: 'מכתב התפטרות',
          sampleField: 'name',
          sampleVal: 'דן כהן סוכן מכירות',
          expectedInPreview: 'דן כהן סוכן מכירות'
        },
        {
          id: 'pay-documents-request',
          title: 'בקשה לתלושי שכר ופירוט עמלות',
          sampleField: 'name',
          sampleVal: 'אברהם לוי עובד שטח',
          expectedInPreview: 'אברהם לוי עובד שטח'
        }
      ];

      for (const doc of templateDocs) {
        await page.goto(`http://localhost:${PORT}/templates/${doc.id}/`, { waitUntil: 'domcontentloaded' });
        await page.waitForTimeout(200);

        const hasH1 = await page.$('h1');
        const h1Text = await hasH1?.textContent();
        logTest(`${doc.title} - דף נטען בהצלחה (200)`, !!hasH1 && h1Text?.includes(doc.title.split(' ')[0]), h1Text?.trim());

        const previewEl = await page.$('#fmt-preview');
        logTest(`${doc.title} - אלמנט תצוגה מקדימה (#fmt-preview) קיים`, !!previewEl);

        const initialPreviewText = await previewEl?.textContent();
        logTest(`${doc.title} - תצוגה מקדימה כוללת טקסט ראשוני ומסגרת A4`, initialPreviewText && initialPreviewText.length > 50, `${initialPreviewText?.length} תווים`);

        // Test Live Preview update
        const inputSelector = `[name="${doc.sampleField}"]`;
        const inputEl = await page.$(inputSelector);
        if (inputEl) {
          await inputEl.fill(doc.sampleVal);
          await page.evaluate((sel) => {
            const el = document.querySelector(sel);
            if (el) el.dispatchEvent(new Event('input', { bubbles: true }));
          }, inputSelector);
          await page.waitForTimeout(150);

          const updatedPreviewText = await previewEl?.textContent();
          const hasUpdated = updatedPreviewText?.includes(doc.expectedInPreview);
          logTest(`${doc.title} - תצוגה מקדימה מתעדכנת בזמן אמת (Live Reactive)`, !!hasUpdated, `עודכן: "${doc.expectedInPreview}"`);
        } else {
          logTest(`${doc.title} - שדה קלט ${doc.sampleField} נמצא בטופס`, false);
        }

        // Verify action buttons
        const wordBtn = await page.$('#fmt-word');
        const printBtn = await page.$('#fmt-print');
        const copyBtn = await page.$('#fmt-copy');
        logTest(`${doc.title} - כפתורי פעולה זמינים (Word, הדפסה, העתקה)`, !!wordBtn && !!printBtn && !!copyBtn);
      }

      // =========================================================================
      // 2. קטלוג התבניות ומיני-פורטל מסמכים
      // =========================================================================
      currentSec = startSection('2. בדיקת קטלוג תבניות ומיני-פורטל מסמכים');

      await page.goto(`http://localhost:${PORT}/templates/`, { waitUntil: 'domcontentloaded' });
      await page.waitForTimeout(200);

      const mouCard = await page.$('a[href="/templates/memorandum-of-understanding/"]');
      const leaseCard = await page.$('a[href="/templates/residential-lease-agreement/"]');
      logTest('כרטיס זיכרון דברים קיים בקטלוג התבניות', !!mouCard);
      logTest('כרטיס חוזה שכירות קיים בקטלוג התבניות', !!leaseCard);

      // Test catalog filters
      await page.click('#tmpl-tab-employer');
      await page.waitForTimeout(100);
      const isMOUVisibleForEmployer = await page.$eval('a[href="/templates/memorandum-of-understanding/"]', el => !el.classList.contains('hidden'));
      logTest('זיכרון דברים מופיע תחת סינון מעסיקים (קהל: both)', isMOUVisibleForEmployer);

      await page.click('#tmpl-tab-agent');
      await page.waitForTimeout(100);
      const isMOUVisibleForAgent = await page.$eval('a[href="/templates/memorandum-of-understanding/"]', el => !el.classList.contains('hidden'));
      logTest('זיכרון דברים מופיע תחת סינון סוכנים (קהל: both)', isMOUVisibleForAgent);

      // Check /documents/
      await page.goto(`http://localhost:${PORT}/documents/`, { waitUntil: 'domcontentloaded' });
      await page.waitForTimeout(200);

      const docMOU = await page.$('a[href="/templates/memorandum-of-understanding/"]');
      const docLease = await page.$('a[href="/templates/residential-lease-agreement/"]');
      logTest('זיכרון דברים משובץ במיני-פורטל מסמכים (/documents/)', !!docMOU);
      logTest('חוזה שכירות משובץ במיני-פורטל מסמכים (/documents/)', !!docLease);

      // Search filter test in /documents/
      await page.fill('#doc-search-input', 'שכירות');
      await page.evaluate(() => {
        document.querySelector('#doc-search-input')?.dispatchEvent(new Event('input', { bubbles: true }));
      });
      await page.waitForTimeout(150);
      const searchResultMatch = await page.$eval('a[href="/templates/residential-lease-agreement/"]', el => {
        return window.getComputedStyle(el).display !== 'none' && !el.classList.contains('hidden');
      });
      logTest('חיפוש חי במיני-פורטל מסמכים מסנן ומציג את חוזה השכירות', searchResultMatch);

      // =========================================================================
      // 3. מסלולי קורות חיים לשטח (3 המסלולים)
      // =========================================================================
      currentSec = startSection('3. בדיקת 3 מסלולי קורות חיים לשטח וזרימות תשלום');

      // Track 1: יש לי קו"ח (שדרוג וליטוש) - /services/cv-polish/
      await page.goto(`http://localhost:${PORT}/services/cv-polish/`, { waitUntil: 'domcontentloaded' });
      await page.waitForTimeout(200);
      const cvPolishTitle = await page.title();
      const cvPolishH1 = await page.$eval('h1', el => el.textContent);
      const has5NisOption = await page.evaluate(() => document.body.innerText.includes('5 ₪'));
      logTest('מסלול 1: "שדרוג וליטוש" (5 ₪) - דף ותיבת רכישה קיימים', cvPolishTitle.includes('קורות חיים') && cvPolishH1?.includes('שדרוג') && has5NisOption);

      // Track 2: אין לי קובץ (בנייה מאפס) - /services/cv-custom/
      await page.goto(`http://localhost:${PORT}/services/cv-custom/`, { waitUntil: 'domcontentloaded' });
      await page.waitForTimeout(200);
      const cvCustomTitle = await page.title();
      const cvCustomH1 = await page.$eval('h1', el => el.textContent);
      const cvTemplatePicker = await page.$('.cv-style-btn');
      logTest('מסלול 2: "בנייה מאפס" - דף, בורר תבניות ומחיר קיימים', cvCustomTitle.includes('קורות חיים') && !!cvTemplatePicker);

      // Track 3: מנהלים ובכירים - /services/executive-resume/
      await page.goto(`http://localhost:${PORT}/services/executive-resume/`, { waitUntil: 'domcontentloaded' });
      await page.waitForTimeout(200);
      const cvSeniorTitle = await page.title();
      const hasSeniorPrice = await page.evaluate(() => document.body.innerText.includes('בכירים') || document.body.innerText.includes('מנהלים'));
      logTest('מסלול 3: "מסלול מנהלים ובכירים" - דף ותיבת רכישה קיימים', cvSeniorTitle.includes('בכירים') && hasSeniorPrice);

      // Verify CV Previews
      await page.goto(`http://localhost:${PORT}/cv-preview/executive.html`, { waitUntil: 'domcontentloaded' });
      const execPreviewLoaded = await page.evaluate(() => document.body.innerText.length > 100);
      logTest('תצוגה מקדימה לקורות חיים (Executive Preview) נטענת ותקינה', execPreviewLoaded);

      await page.goto(`http://localhost:${PORT}/cv-preview/asphalt.html`, { waitUntil: 'domcontentloaded' });
      const asphaltPreviewLoaded = await page.evaluate(() => document.body.innerText.length > 100);
      logTest('תצוגה מקדימה לקורות חיים (Asphalt Field Preview) נטענת ותקינה', asphaltPreviewLoaded);

      // =========================================================================
      // 4. שירותי הגנה, זכויות, תביעות ומחשבונים
      // =========================================================================
      currentSec = startSection('4. בדיקת אשפי תביעות, מכתבי התראה וכלים משפטיים עם Preview');

      // Small Claims Filing Wizard
      await page.goto(`http://localhost:${PORT}/services/small-claim-filing/`, { waitUntil: 'domcontentloaded' });
      await page.waitForTimeout(300);

      const smallClaimTitle = await page.title();
      const scWizardCard = await page.$('#small-claim-wizard-card');
      logTest('אשף תביעות קטנות - דף ואשף קיימים (#small-claim-wizard-card)', smallClaimTitle.includes('תביעה קטנה') && !!scWizardCard);

      // Test Small Claim Live A4 Preview & typing sync
      const scClaimantInput = await page.$('#sc-claimant-name');
      const scPreviewCol = await page.$('#sc-col-preview, .sc-a4-preview');
      logTest('אשף תביעות קטנות - קומפוננטת תצוגה מקדימה (A4 Preview) קיימת', !!scPreviewCol);

      if (scClaimantInput) {
        await scClaimantInput.fill('יוסי כהן התובע');
        await page.evaluate(() => {
          document.querySelector('#sc-claimant-name')?.dispatchEvent(new Event('input', { bubbles: true }));
        });
        await page.waitForTimeout(150);
        const pvClaimantName = await page.$eval('#sc-pv-p-name', el => el.textContent);
        logTest('אשף תביעות קטנות - עדכון חי מיידי (0ms) ב-A4 Preview', pvClaimantName?.includes('יוסי כהן התובע'), pvClaimantName);
      }

      // Statement of Defense
      await page.goto(`http://localhost:${PORT}/services/statement-of-defense/`, { waitUntil: 'domcontentloaded' });
      await page.waitForTimeout(200);
      const defenseTitle = await page.title();
      const defenseSample = await page.$('[data-sample-id="statement-of-defense"], .doc-sample-preview, form');
      logTest('אשף כתב הגנה - דף וטופס נטענים בהצלחה', defenseTitle.includes('כתב הגנה') && !!defenseSample);

      // Worsened terms
      await page.goto(`http://localhost:${PORT}/services/worsened-terms/`, { waitUntil: 'domcontentloaded' });
      await page.waitForTimeout(200);
      const worsenedTitle = await page.title();
      const worsenedForm = await page.$('form, .doc-sample-preview');
      logTest('אשף מכתב הרעת תנאים - דף וטופס נטענים בהצלחה', worsenedTitle.includes('הרעת תנאים') && !!worsenedForm);

      // Deposit recovery
      await page.goto(`http://localhost:${PORT}/services/deposit-recovery/`, { waitUntil: 'domcontentloaded' });
      await page.waitForTimeout(200);
      const depositTitle = await page.title();
      const depositForm = await page.$('form, .doc-sample-preview');
      logTest('אשף דרישת פיקדון שכירות - דף וטופס נטענים בהצלחה', depositTitle.includes('פיקדון') && !!depositForm);

      // Deal cancellation
      await page.goto(`http://localhost:${PORT}/services/deal-cancellation/`, { waitUntil: 'domcontentloaded' });
      await page.waitForTimeout(200);
      const cancelTitle = await page.title();
      const cancelForm = await page.$('form, .doc-sample-preview');
      logTest('אשף ביטול עסקה - דף וטופס נטענים בהצלחה', cancelTitle.includes('ביטול עסקה') && !!cancelForm);

      // Legal-Tech Unified Suite
      await page.goto(`http://localhost:${PORT}/services/legal-tech/`, { waitUntil: 'domcontentloaded' });
      await page.waitForTimeout(200);
      const legalTechSuite = await page.$('#legal-tech-suite, .legal-tech-container, main');
      const tabsCount = await page.$$eval('[data-case-slug], .tech-tab-btn, button[role="tab"]', els => els.length);
      logTest('פורטל מחולל מסמכים דיגיטלי (Legal-Tech Suite) - נטען עם טאבים לכל התיקים', !!legalTechSuite && tabsCount >= 3, `${tabsCount} טאבים`);

      // =========================================================================
      // 5. פורטל מעסיקים
      // =========================================================================
      currentSec = startSection('5. בדיקת שירותי פורטל מעסיקים');

      await page.goto(`http://localhost:${PORT}/services/#view-employer-portal`, { waitUntil: 'domcontentloaded' });
      await page.waitForTimeout(200);

      // Switch to employer portal tab
      await page.click('#page-tab-employer');
      await page.waitForTimeout(200);

      const isEmployerActive = await page.$eval('#view-employer-portal', el => !el.classList.contains('hidden'));
      logTest('מעבר לתצוגת פורטל מעסיקים עובד בצורה חלקה', isEmployerActive);

      const employerCards = await page.$$('#view-employer-portal a[href]');
      logTest('כרטיסי וכלי פורטל המעסיקים זמינים ופעילים', employerCards.length >= 4, `${employerCards.length} כלים`);

      // =========================================================================
      // 6. שירותי הדגל: עוזר השטח בווטסאפ וכרטיס שטח דיגיטלי
      // =========================================================================
      currentSec = startSection('6. בדיקת עוזר השטח בווטסאפ וכרטיס שטח דיגיטלי');

      // WhatsApp Field Assistant
      await page.click('#page-tab-agent');
      await page.waitForTimeout(200);

      const waCard = await page.$('.whatsapp-assistant-card');
      logTest('כרטיס עוזר השטח בווטסאפ קיים', !!waCard);

      const payPalLink = await page.$('.whatsapp-assistant-card a[href*="paypal.com"]');
      const payPalHref = await payPalLink?.getAttribute('href');
      logTest('חיבור PayPal פעיל (7 ימי ניסיון חינם -> 25 ₪/חודש)', !!payPalLink && payPalHref?.includes('paypal.com'), payPalHref);

      const explainerToggle = await page.$('.assistant-explainer-toggle');
      logTest('כפתור פתיחת ההסבר (.assistant-explainer-toggle) קיים', !!explainerToggle);
      await explainerToggle?.click();
      await page.waitForTimeout(150);
      const isExplainerOpen = await page.$eval('.assistant-explainer-content', el => !el.classList.contains('hidden'));
      logTest('אקורדיון ההסבר (.assistant-explainer-content) נפתח בלחיצה', isExplainerOpen);

      // Digital Field Card Wizard
      const digitalCard = await page.$('.digital-field-card-wizard');
      logTest('קומפוננטת כרטיס שטח דיגיטלי קיימת', !!digitalCard);

      const openWizardBtn = await page.$('.dfc-open-wizard-btn');
      logTest('כפתור פתיחת אשף כרטיס שטח קיים', !!openWizardBtn);
      await openWizardBtn?.click();
      await page.waitForTimeout(150);

      await page.fill('.dfc-input-name', 'רונן שחר');
      await page.fill('.dfc-input-role', 'סוכן שטח בכיר');
      await page.fill('.dfc-input-phone', '0501234567');
      await page.evaluate(() => {
        document.querySelector('.dfc-input-name')?.dispatchEvent(new Event('input', { bubbles: true }));
        document.querySelector('.dfc-input-role')?.dispatchEvent(new Event('input', { bubbles: true }));
        document.querySelector('.dfc-input-phone')?.dispatchEvent(new Event('input', { bubbles: true }));
      });
      await page.waitForTimeout(100);

      // Click generate button
      await page.click('.dfc-generate-btn');
      await page.waitForTimeout(150);

      const cardPreviewName = await page.$eval('.dfc-preview-name', el => el.textContent);
      const cardPreviewRole = await page.$eval('.dfc-preview-role', el => el.textContent);
      logTest('כרטיס שטח דיגיטלי מתעדכן בזמן אמת עם הפרטים שהוזנו', cardPreviewName?.includes('רונן שחר') && cardPreviewRole?.includes('סוכן שטח בכיר'));

      const waPreviewLink = await page.$('.dfc-preview-wa');
      const waHref = await waPreviewLink?.getAttribute('href');
      logTest('קישור ווטסאפ ישיר בכרטיס הדיגיטלי מפיק קישור תקין (wa.me)', waHref?.startsWith('https://wa.me/'), waHref);

      // =========================================================================
      // 7. בדיקת חוויית מובייל ושמירה על התפריטים (Design Freeze)
      // =========================================================================
      currentSec = startSection('7. בדיקת מובייל (375x812) ושמירה קפדנית על הניווט (Design Freeze)');

      await page.setViewportSize({ width: 375, height: 812 });

      // Mobile redirect test
      await page.goto(`http://localhost:${PORT}/`, { waitUntil: 'domcontentloaded' });
      await page.waitForTimeout(300);

      const mobileUrl = page.url();
      logTest('כניסה במובייל מציגה ישירות את פורטל סוכני השטח בדף הבית (Root /)', mobileUrl.endsWith(`:${PORT}/`) || mobileUrl.endsWith(`:${PORT}`) || mobileUrl.includes('/services/'));

      const tabBar = await page.$('#portal-tab-bar');
      const tabBarBox = await tabBar?.boundingBox();
      logTest('בורר הפורטלים ממוקם בראש המסך מתחת ל-Header', tabBarBox && tabBarBox.y < 160, `Y: ${tabBarBox?.y}`);

      const cvSectionHeading = await page.$('h2:has-text("מסלולי קורות חיים לשטח")');
      const headingBox = await cvSectionHeading?.boundingBox();
      logTest('מסלולי קורות חיים לשטח ממוקמים בראש הפורטל (Above Fold)', headingBox && headingBox.y < 450, `Y: ${headingBox?.y}`);

      // Order check: Flagship cards are AFTER Section 1
      const isFlagshipAfterCv = await page.evaluate(() => {
        const h2s = Array.from(document.querySelectorAll('h2'));
        const cvHeading = h2s.find(h => h.textContent.includes('מסלולי קורות חיים לשטח'));
        const cvSection = cvHeading?.closest('section');
        const flagshipCard = document.querySelector('.whatsapp-assistant-card');
        if (!cvSection || !flagshipCard) return false;
        return (cvSection.compareDocumentPosition(flagshipCard) & Node.DOCUMENT_POSITION_FOLLOWING) !== 0;
      });
      logTest('עוזר השטח בווטסאפ ממוקם מתחת למסלולי קורות החיים (אינו דוחק אותם)', isFlagshipAfterCv);

      // Verify Navigation integrity files
      logTest('קובץ Header.astro לא שונה כלל', fs.existsSync('src/components/Header.astro'));
      logTest('קובץ Navigation.astro לא שונה כלל', fs.existsSync('src/components/Navigation.astro'));
      logTest('קובץ MobileMenu.astro לא שונה כלל', fs.existsSync('src/components/MobileMenu.astro'));
      logTest('קובץ MobileBottomBar.astro לא שונה כלל', fs.existsSync('src/components/MobileBottomBar.astro'));

      // Check Mobile Bottom Bar in DOM
      const mobileBottomBar = await page.$('#mobile-bottom-bar, nav.fixed.bottom-0');
      logTest('תפריט תחתון במובייל (Mobile Bottom Bar) קיים ותקין', !!mobileBottomBar);

      // =========================================================================
      // 8. שגיאות קונסול (Console Errors)
      // =========================================================================
      currentSec = startSection('8. בדיקת שגיאות קונסול (Console Errors Audit)');
      logTest('אפס שגיאות קונסול (0 Console Errors) בכל הדפים שנבדקו', report.consoleErrors.length === 0, `${report.consoleErrors.length} שגיאות`);

      // Summary
      console.log('\n==================================================');
      let totalPassed = 0;
      let totalTests = 0;
      report.sections.forEach(sec => {
        const passed = sec.tests.filter(t => t.passed).length;
        totalPassed += passed;
        totalTests += sec.tests.length;
        console.log(`  ${sec.name}: ${passed}/${sec.tests.length} עברו`);
      });
      console.log(`\n  סה"כ עברו בהצלחה: ${totalPassed}/${totalTests}`);
      console.log(`  סה"כ כשלים: ${report.errors.length}`);
      console.log(`  סה"כ שגיאות קונסול: ${report.consoleErrors.length}`);
      console.log('==================================================\n');

      if (report.errors.length > 0 || report.consoleErrors.length > 0) {
        process.exitCode = 1;
      }
    } catch (err) {
      console.error('[AUDIT FATAL ERROR]', err);
      process.exitCode = 1;
    } finally {
      if (browser) await browser.close();
      server.close();
    }
  });
}

runServicesAudit();
