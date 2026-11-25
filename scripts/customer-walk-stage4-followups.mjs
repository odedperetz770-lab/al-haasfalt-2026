import fs from 'node:fs';
import path from 'node:path';
import { chromium } from 'playwright-core';

// Customer walk for the stage 4 follow-ups (13.11): price off the menu and cards,
// /register/ labels, the floating assistant (label + Enter), the proofreading
// preview and the /database/ date. At 390 and 1280. Fills only the assistant's
// free-text box (no service request, no email, no payment).
// Usage: node scripts/customer-walk-stage4-followups.mjs <base-url> <out-dir>
const base = (process.argv[2] || 'http://localhost:8799').replace(/\/$/, '');
const out = path.resolve(process.argv[3] || 'docs/design/stage4-followups-2026-11-13/after');
fs.mkdirSync(out, { recursive: true });

const browser = await chromium.launch({ channel: 'chrome', headless: true });
const report = {};

async function small(page, sel) {
  return page.evaluate((sel) => {
    const res = [];
    document.querySelectorAll(sel).forEach((el) => {
      const r = el.getBoundingClientRect();
      const st = getComputedStyle(el);
      if (r.width === 0 || r.height === 0 || st.visibility === 'hidden' || st.display === 'none') return;
      if (r.height < 44) res.push({ text: (el.textContent || el.getAttribute('aria-label') || el.name || '').replace(/\s+/g, ' ').trim().slice(0, 40), h: Math.round(r.height) });
    });
    return res;
  }, sel);
}

for (const width of [390, 1280]) {
  const ctx = await browser.newContext({ viewport: { width, height: width < 768 ? 844 : 900 }, locale: 'he-IL', isMobile: width < 768, hasTouch: width < 768 });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e.message).slice(0, 160)));
  const r = (report[width] = { errors });

  // 1. Price: header menu and home cards.
  await page.goto(`${base}/`, { waitUntil: 'networkidle' });
  // A visitor closes the cookie banner first ("סגירה", no consent), as on any first visit.
  const closeCookies = page.locator('#cookie-consent-dismiss');
  if (await closeCookies.isVisible().catch(() => false)) { await closeCookies.click(); await page.waitForTimeout(200); }
  r.headerPrices = await page.evaluate(() => [...document.querySelectorAll('header a, header button, header span')].map((e) => e.textContent.trim()).filter((t) => t.includes('₪') && t.length < 60).slice(0, 10));
  r.cardPrices = await page.evaluate(() => {
    const scopes = ['.main-services', '#find-service .home-gateway-card', '[aria-labelledby="home-b2b-db-title"]'];
    return scopes.flatMap((s) => [...document.querySelectorAll(s)].flatMap((root) => [...root.querySelectorAll('a, span, button, p')].filter((e) => e.children.length === 0 && e.textContent.includes('₪') && e.offsetParent).map((e) => e.textContent.replace(/\s+/g, ' ').trim().slice(0, 60))));
  });
  await page.screenshot({ path: path.join(out, `home-top-${width}.png`) });
  const band = page.locator('.main-services').first();
  if (await band.count()) { await band.scrollIntoViewIfNeeded(); await page.screenshot({ path: path.join(out, `home-cards-${width}.png`) }); }
  const gate = page.locator('#find-service .home-gateway-card').first();
  if (await gate.count()) { await gate.scrollIntoViewIfNeeded(); await page.screenshot({ path: path.join(out, `home-gateway-${width}.png`) }); }
  if (width >= 1024) {
    const docsBtn = page.locator('header').getByText('כל מסמך ומסמך').first();
    if (await docsBtn.count()) { await page.evaluate(() => window.scrollTo(0, 0)); await docsBtn.hover(); await page.waitForTimeout(400); await page.screenshot({ path: path.join(out, `header-docs-menu-${width}.png`) }); }
  }

  // 2. /register/: every visible field has a real label.
  await page.goto(`${base}/register/`, { waitUntil: 'networkidle' });
  await page.waitForTimeout(800);
  r.registerUnlabeled = await page.evaluate(() => [...document.querySelectorAll('#customer-account-gate input, #customer-account-gate textarea, #customer-account-gate select')]
    .filter((el) => el.type !== 'hidden' && el.offsetParent)
    .filter((el) => !(el.labels && el.labels.length))
    .map((el) => `${el.name || el.id || el.type} (placeholder: ${el.placeholder || '-'})`));
  r.registerSmall = await small(page, '#customer-account-gate button, #customer-account-gate input:not([type=checkbox])');
  await page.screenshot({ path: path.join(out, `register-${width}.png`), fullPage: true });

  // 3. Floating assistant: label, Enter sends.
  await page.goto(`${base}/services/cv/`, { waitUntil: 'networkidle' });
  const trig = page.locator('#legal-concierge-trigger');
  r.assistantVisible = await trig.isVisible();
  r.assistantLabel = r.assistantVisible ? (await trig.innerText()).replace(/\s+/g, ' ').trim() : null;
  r.assistantAnimation = await page.evaluate(() => {
    const el = document.getElementById('legal-concierge-trigger');
    if (!el) return null;
    const all = [el, ...el.querySelectorAll('*')];
    return all.map((e) => getComputedStyle(e).animationName).filter((n) => n && n !== 'none');
  });
  r.assistantTriggerHeight = r.assistantVisible ? Math.round((await trig.boundingBox()).height) : null;
  await page.screenshot({ path: path.join(out, `assistant-button-${width}.png`) });
  if (r.assistantVisible) {
    await trig.click();
    await page.waitForTimeout(400);
    const input = page.locator('#concierge-user-input');
    await input.click();
    await input.fill('קיבלתי דוח חניה מהעירייה');
    await input.press('Enter');
    await page.waitForTimeout(3500);
    r.enterSends = await page.evaluate(() => !document.getElementById('concierge-result-zone')?.classList.contains('hidden'));
    r.inputTag = await input.evaluate((e) => e.tagName);
    if (r.inputTag === 'TEXTAREA') {
      await input.fill('שורה ראשונה');
      await input.press('Shift+Enter');
      r.shiftEnterNewline = (await input.inputValue()).includes('\n');
    }
    r.panelSmall = await small(page, '#legal-concierge-panel button, #legal-concierge-panel a, #concierge-user-input');
    await page.screenshot({ path: path.join(out, `assistant-enter-${width}.png`) });
  }

  // 3b. Free-text AI textareas: Enter sends, Shift+Enter is a new line.
  await page.goto(`${base}/ask/`, { waitUntil: 'networkidle' });
  if (await page.locator('#ask-btn-other').isVisible().catch(() => false)) {
    await page.locator('#ask-btn-other').click();
    const ta = page.locator('#ask-other-text');
    await ta.fill('שורה אחת');
    await ta.press('Shift+Enter');
    r.askShiftEnterNewline = (await ta.inputValue()).includes('\n');
    await ta.fill('הטיסה שלי בוטלה וחברת התעופה לא מחזירה כסף');
    await ta.press('Enter');
    await page.waitForTimeout(4000);
    r.askEnterSends = await page.evaluate(() => ['ask-other-loading', 'ask-other-result', 'ask-other-err'].some((id) => !document.getElementById(id)?.classList.contains('hidden')));
    r.askAnswer = (await page.locator('#ask-other-explanation').innerText().catch(() => '')).slice(0, 160);
    await page.screenshot({ path: path.join(out, `ask-other-enter-${width}.png`) });
  }
  await page.goto(`${base}/services/`, { waitUntil: 'networkidle' });
  await page.evaluate(() => window.openServicesModal && window.openServicesModal('agent'));
  await page.waitForTimeout(500);
  const portalTa = page.locator('#portal-other-text-agent');
  await page.evaluate(() => window.togglePortalOther && window.togglePortalOther('agent'));
  if (await portalTa.isVisible().catch(() => false)) {
    await portalTa.fill('שורה אחת');
    await portalTa.press('Shift+Enter');
    r.portalShiftEnterNewline = (await portalTa.inputValue()).includes('\n');
    await portalTa.fill('אני צריך לקוחות חדשים בטריטוריה');
    await portalTa.press('Enter');
    await page.waitForTimeout(4000);
    r.portalEnterSends = await page.evaluate(() => ['portal-other-loading-agent', 'portal-other-result-agent'].some((id) => !document.getElementById(id)?.classList.contains('hidden')));
    await page.screenshot({ path: path.join(out, `portal-other-enter-${width}.png`) });
  } else r.portalEnterSends = 'textarea not visible';

  // 4. Proofreading preview before the check.
  await page.goto(`${base}/documents/proofreading/`, { waitUntil: 'networkidle' });
  await page.fill('#pr-text', 'שלום רב , אני רוצה להודות לך ממש על העזרה בגלל שזה היה חשוב. להיתראות');
  await page.waitForTimeout(300);
  r.proofPreviewText = (await page.locator('#ag-preview').innerText()).replace(/\s+/g, ' ').slice(0, 200);
  await page.locator('#ag-preview').scrollIntoViewIfNeeded();
  await page.screenshot({ path: path.join(out, `proofread-preview-${width}.png`) });

  // 5. /database/ date: the top line and the category cards agree.
  // /database/ keeps loading data in the background: wait for load and the stats call, not network idle.
  await page.goto(`${base}/database/`, { waitUntil: 'load' });
  await page.waitForTimeout(4000);
  r.dbDates = await page.evaluate(() => ({ top: document.getElementById('stat-last-sync')?.textContent?.trim(), cards: [...new Set([...document.querySelectorAll('.db-cat-date')].map((e) => e.textContent.trim()))] }));
  await page.locator('#stat-last-sync').scrollIntoViewIfNeeded().catch(() => {});
  await page.screenshot({ path: path.join(out, `database-date-${width}.png`) });

  await ctx.close();
}

await browser.close();
fs.writeFileSync(path.join(out, 'report.json'), JSON.stringify(report, null, 2));
console.log(JSON.stringify(report, null, 2));
