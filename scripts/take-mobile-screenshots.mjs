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
  '.jpg': 'image/jpeg',
  '.svg': 'image/svg+xml',
  '.xml': 'application/xml',
};

const server = http.createServer((req, res) => {
  let reqPath = req.url.split('?')[0];
  if (reqPath.endsWith('/')) reqPath += 'index.html';
  if (!path.extname(reqPath)) reqPath += '/index.html';

  let filePath = path.join(path.resolve('dist'), reqPath);
  if (!fs.existsSync(filePath)) {
    filePath = path.join(path.resolve('dist'), '404.html');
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
const ARTIFACT_DIR = 'C:/Users/USER/.gemini/antigravity/brain/6a345e33-229b-4ab2-9f66-291ff478d3f4';

server.listen(PORT, async () => {
  console.log(`Test server running at http://localhost:${PORT}`);

  let browser;
  try {
    browser = await chromium.launch({ channel: 'chrome', headless: true });
  } catch (e) {
    browser = await chromium.launch({ channel: 'msedge', headless: true });
  }

  const context = await browser.newContext({
    viewport: { width: 390, height: 844 },
    deviceScaleFactor: 2,
    isMobile: true,
    hasTouch: true,
  });

  const page = await context.newPage();

  // 1. All Services page - new cards
  console.log("1. Visiting /services/");
  await page.goto(`http://localhost:${PORT}/services/`, { waitUntil: 'networkidle' });
  const contentSec = page.locator('#content-writing');
  if (await contentSec.count() > 0) {
    await contentSec.scrollIntoViewIfNeeded();
    await page.waitForTimeout(500);
    await page.screenshot({ path: path.join(ARTIFACT_DIR, '01_mobile_services_new_cards.png') });
    console.log("Saved 01_mobile_services_new_cards.png");
  }

  // 2. Mobile Menu - Quick links showing new services
  console.log("2. Opening mobile menu on home page");
  await page.goto(`http://localhost:${PORT}/`, { waitUntil: 'networkidle' });
  const menuBtn = page.locator('#mobile-menu-toggle');
  await menuBtn.click();
  await page.waitForTimeout(500);
  const quickSection = page.locator('.mm-quick');
  await quickSection.scrollIntoViewIfNeeded();
  await page.waitForTimeout(300);
  await page.screenshot({ path: path.join(ARTIFACT_DIR, '02_mobile_menu_services.png') });
  console.log("Saved 02_mobile_menu_services.png");

  // 3. Direct clean entry to legal-tech spam lawsuit
  console.log("3. Direct entry to /services/legal-tech/?case=spam_lawsuit#tab-generator");
  const pageSpam = await context.newPage();
  await pageSpam.goto(`http://localhost:${PORT}/services/legal-tech/?case=spam_lawsuit#tab-generator`, { waitUntil: 'networkidle' });
  await pageSpam.waitForTimeout(600);
  const spamVal = await pageSpam.locator('#lt-case-type').inputValue();
  const spamBadge = await pageSpam.locator('#lt-active-track-name').textContent();
  const spamFormVisible = await pageSpam.locator('#lt-col-form').isVisible();
  console.log(`Spam lawsuit check -> select value: "${spamVal}", badge: "${spamBadge}", form visible: ${spamFormVisible}`);
  await pageSpam.locator('.lt-subject').scrollIntoViewIfNeeded();
  await pageSpam.waitForTimeout(300);
  await pageSpam.screenshot({ path: path.join(ARTIFACT_DIR, '03_mobile_legal_tech_spam.png') });
  console.log("Saved 03_mobile_legal_tech_spam.png");
  await pageSpam.close();

  // 4. Direct clean entry to legal-tech eviction
  console.log("4. Direct entry to /services/legal-tech/?case=fast_track_eviction#tab-generator");
  const pageEvict = await context.newPage();
  await pageEvict.goto(`http://localhost:${PORT}/services/legal-tech/?case=fast_track_eviction#tab-generator`, { waitUntil: 'networkidle' });
  await pageEvict.waitForTimeout(600);
  const evictVal = await pageEvict.locator('#lt-case-type').inputValue();
  const evictBadge = await pageEvict.locator('#lt-active-track-name').textContent();
  const evictFormVisible = await pageEvict.locator('#lt-col-form').isVisible();
  console.log(`Eviction check -> select value: "${evictVal}", badge: "${evictBadge}", form visible: ${evictFormVisible}`);
  await pageEvict.locator('.lt-subject').scrollIntoViewIfNeeded();
  await pageEvict.waitForTimeout(300);
  await pageEvict.screenshot({ path: path.join(ARTIFACT_DIR, '04_mobile_legal_tech_eviction.png') });
  console.log("Saved 04_mobile_legal_tech_eviction.png");
  await pageEvict.close();

  // 5. Arabic small claims page
  console.log("5. Visiting /ar/services/small-claim-filing/");
  const pageAr = await context.newPage();
  await pageAr.goto(`http://localhost:${PORT}/ar/services/small-claim-filing/`, { waitUntil: 'networkidle' });
  await pageAr.waitForTimeout(500);
  await pageAr.screenshot({ path: path.join(ARTIFACT_DIR, '05_mobile_ar_small_claim_hero.png') });
  console.log("Saved 05_mobile_ar_small_claim_hero.png");

  // Scroll to Arabic notice explaining Hebrew form
  const hebrewNotice = pageAr.locator('text=تنبيه هام: نموذج تعبئة البيانات والأسئلة متاح حالياً باللغة العبرية');
  if (await hebrewNotice.count() > 0) {
    await hebrewNotice.scrollIntoViewIfNeeded();
    await pageAr.waitForTimeout(300);
    await pageAr.screenshot({ path: path.join(ARTIFACT_DIR, '06_mobile_ar_hebrew_form_notice.png') });
    console.log("Saved 06_mobile_ar_hebrew_form_notice.png");
  }

  // Reveal payment box and capture screenshot
  await pageAr.evaluate(() => {
    document.querySelectorAll('[data-payment-gate]').forEach(g => {
      g.classList.add('is-unlocked');
      g.style.display = 'block';
    });
    document.querySelectorAll('[data-gate-unlocked]').forEach(u => {
      u.classList.remove('hidden');
      u.style.display = 'block';
    });
    const card = document.querySelector('.service-payment-card');
    if (card) card.scrollIntoView();
  });
  await pageAr.waitForTimeout(500);
  await pageAr.screenshot({ path: path.join(ARTIFACT_DIR, '07_mobile_ar_payment_approval.png') });
  console.log("Saved 07_mobile_ar_payment_approval.png");
  await pageAr.close();

  await browser.close();
  server.close();
  console.log("All screenshots captured successfully!");
  process.exit(0);
});
