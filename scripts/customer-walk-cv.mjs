import fs from 'node:fs';
import path from 'node:path';
import { chromium } from 'playwright-core';

// Customer walk-through of every CV path, as a visitor with dummy data, at 390 and 1280. Stops BEFORE payment / submit.
// Paths: /services/cv-custom/ (file + scratch) x he/en/ar, /services/cv/ (3-step wizard), /ar/services/cv-polish/.
// Per screen: visible buttons/links/option rows under 44px, visible status messages, data carried between screens
// (typed name/city/bullets in the live preview, contact fields, template choice, draft restored after reload).
// Usage: node scripts/customer-walk-cv.mjs <base-url> <out-dir>
const base = (process.argv[2] || 'http://localhost:4321').replace(/\/$/, '');
const out = path.resolve(process.argv[3] || 'docs/design/stage3-2026-11-12/walk');
fs.mkdirSync(out, { recursive: true });
const isDev = /(localhost|\[::1\]):4321/.test(base);

const D = {
  he: { name: 'דנה בדיקה', city: 'חיפה', role: 'מנהלת לקוחות', co: 'חברת דמה בע"מ', done: 'ניהול 40 לקוחות\nפתיחת 6 נקודות מכירה\nעמידה ביעד חודשי', about: 'טקסט דמה לבדיקה. ניסיון במכירות שטח.' },
  en: { name: 'Dana Test', city: 'Haifa', role: 'Account manager', co: 'Sample Co Ltd', done: 'Managed 40 accounts\nOpened 6 new outlets\nMet the monthly target', about: 'Dummy text for testing. Field sales experience.' },
  ar: { name: 'دانة تجربة', city: 'حيفا', role: 'مديرة حسابات', co: 'شركة نموذجية', done: 'إدارة 40 زبوناً\nفتح 6 نقاط بيع\nتحقيق الهدف الشهري', about: 'نص تجريبي للفحص. خبرة في المبيعات الميدانية.' },
};
const CONTACT = { phone: '0521234567', email: 'test@example.com' };
const FILE_TEXT = (d) => `${d.name}\n${d.city}\n${d.about}\n\n${d.role} — ${d.co} (2021 – 2026)\n${d.done.split('\n').map((l) => '- ' + l).join('\n')}\n\n` + 'Lorem dummy line for length. '.repeat(8);

async function smallTargets(page, scopes) {
  return page.evaluate((scopes) => {
    const res = []; const seen = new Set();
    for (const sel of scopes) document.querySelectorAll(sel).forEach((root) => {
      root.querySelectorAll('button, a[href], [role="button"], summary, label').forEach((el) => {
        if (seen.has(el)) return; seen.add(el);
        if (el.closest('[hidden],.sr-only,.cv-thumb,dialog:not([open])')) return;
        if (el.checkVisibility && !el.checkVisibility({ checkVisibilityCSS: true })) return;
        const r = el.getBoundingClientRect(); if (!r.width || !r.height) return;
        const st = getComputedStyle(el);
        if (el.tagName === 'A' && st.display === 'inline' && el.closest('p,label,li')) return; // link inside a sentence
        if (el.tagName === 'LABEL' && !el.querySelector('input[type=radio],input[type=checkbox]')) return; // field caption
        if (r.height < 43.5) res.push(`${el.id ? '#' + el.id : el.tagName.toLowerCase()} ${Math.round(r.height)}px "${(el.textContent || el.getAttribute('aria-label') || '').replace(/\s+/g, ' ').trim().slice(0, 40)}"`);
      });
    });
    return res;
  }, scopes);
}
const messages = (page) => page.evaluate(() => [...document.querySelectorAll('[role="status"],[role="alert"],[aria-live]')]
  .filter((e) => e.checkVisibility ? e.checkVisibility({ checkVisibilityCSS: true }) : e.offsetParent !== null)
  .map((e) => e.textContent.replace(/\s+/g, ' ').trim()).filter(Boolean).slice(0, 15));
const wrongScript = (page, lang) => page.evaluate((lang) => {
  if (lang === 'he') return [];
  const roots = [...document.querySelectorAll('body > header, header, nav, #cv-main')]; if (!roots.length) return [];
  const bad = [];
  for (const root of roots) for (let w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT), n = w.nextNode(); n; n = w.nextNode()) {
    const t = (n.nodeValue || '').trim();
    if (!t || !/[֐-׿]/.test(t) || /^(עברית|עברית \+ English|על האספלט)$/.test(t)) continue;
    const el = n.parentElement; if (!el || el.closest('script,style,noscript')) continue;
    if (el.checkVisibility && !el.checkVisibility({ checkVisibilityCSS: true })) continue;
    if (!el.getClientRects().length) continue;
    bad.push(t.slice(0, 60));
  }
  // Placeholders, aria-labels, titles and alt texts count too (they are read or seen by the customer).
  document.querySelectorAll('#cv-main [placeholder], #cv-main [aria-label], #cv-main [title], #cv-main img[alt]').forEach((e) => {
    if (e.closest('[hidden]') || (e.checkVisibility && !e.checkVisibility({ checkVisibilityCSS: true }))) return;
    for (const a of ['placeholder', 'aria-label', 'title', 'alt']) {
      const v = e.getAttribute(a);
      if (v && /[֐-׿]/.test(v) && !/^(עברית|עברית \+ English)$/.test(v)) bad.push(`[${a}] ${v.slice(0, 50)}`);
    }
  });
  return [...new Set(bad)].slice(0, 12);
}, lang);

async function newPage(browser, w) {
  const ctx = await browser.newContext({ viewport: { width: w, height: w < 768 ? 844 : 900 }, locale: 'he-IL' });
  const page = await ctx.newPage();
  if (isDev) await page.route(/\/cv-preview\/(?:[a-z]{2}\/)?[a-z]+(?:\?.*)?$/, (route) => { const u = new URL(route.request().url()); if (!u.pathname.endsWith('.html')) u.pathname += '.html'; route.continue({ url: u.toString() }); });
  const errors = []; page.on('pageerror', (e) => errors.push(String(e).slice(0, 200)));
  return { ctx, page, errors };
}
async function closeConsent(page) {
  const c = page.locator('#cookie-consent-banner button').filter({ hasText: /סגירה|إغلاق|Close/ });
  if (await c.count()) await c.first().click().catch(() => {});
}
/** HTML of the live preview: desktop sticky iframe, else the full-preview dialog opened by the mobile button. */
async function livePreview(page) {
  await page.waitForTimeout(900);
  const desk = page.locator('#cv-live-frame');
  if (await desk.count() && await desk.isVisible()) return (await desk.getAttribute('srcdoc')) || '';
  const btn = page.locator('#cv-live-open');
  if (await btn.count() && await btn.isVisible()) {
    await btn.click(); await page.waitForTimeout(1200);
    const html = await page.evaluate(() => document.querySelector('[data-cfp-dialog] iframe')?.getAttribute('srcdoc') || '');
    await page.keyboard.press('Escape'); await page.waitForTimeout(300);
    return html;
  }
  return '';
}

const report = {};
const browser = await chromium.launch({ channel: 'chrome', headless: true });

// A. /services/cv-custom/ — file + scratch, he/en/ar
for (const w of [390, 1280]) for (const lang of ['he', 'en', 'ar']) for (const mode of ['file', 'scratch']) {
  const d = D[lang]; const tag = `custom-${mode}-${lang}-${w}`;
  const { ctx, page, errors } = await newPage(browser, w);
  const r = (report[tag] = { errors, screens: [] });
  const shot = async (name, scopes) => {
    r.screens.push({ name, small: await smallTargets(page, scopes), messages: await messages(page), wrongScript: await wrongScript(page, lang) });
    await page.screenshot({ path: path.join(out, `${tag}-${name}.png`) });
  };
  await page.goto(base + '/services/cv-custom/', { waitUntil: 'networkidle' });
  await page.waitForTimeout(1200); await closeConsent(page);
  // The customer picks the language on the opening screen (visible choice if present, else the form radio).
  const startLang = page.locator(`#cv-start input[name="lang"][value="${lang}"], #cv-start [data-start-lang="${lang}"]`).filter({ visible: true });
  r.langOnStart = (await startLang.count()) > 0;
  if (r.langOnStart) await startLang.first().click({ force: true }); else await page.locator(`input[name="lang"][value="${lang}"]`).evaluate((e) => { e.checked = true; e.dispatchEvent(new Event("change", { bubbles: true })); });
  await page.waitForTimeout(800);
  await shot('1-start', ['#cv-start']);
  await page.locator(mode === 'file' ? '#cv-start-file' : '#cv-start-scratch').click();
  await page.waitForTimeout(600);
  r.urlMode = new URL(page.url()).searchParams.get('mode');
  if ((await page.locator('input[name="lang"]:checked').getAttribute('value')) !== lang) await page.locator(`input[name="lang"][value="${lang}"]`).evaluate((e) => { e.checked = true; e.dispatchEvent(new Event("change", { bubbles: true })); });
  await page.waitForTimeout(800);
  r.dir = await page.evaluate(() => document.documentElement.dir);
  if (mode === 'file') {
    await page.locator('#cv-text').fill(FILE_TEXT(d));
  } else {
    await page.locator('#sc-about').fill(d.about);
    await page.locator('#sc-co-1').fill(d.co); await page.locator('#sc-role-1').fill(d.role);
    await page.locator('#sc-from-1').fill('2021'); await page.locator('#sc-now-1').check();
    await page.locator('#sc-done-1').fill(d.done);
    await page.locator('#sc-city').fill(d.city);
  }
  await page.locator('#cv-name').fill(d.name); await page.locator('#cv-phone').fill(CONTACT.phone); await page.locator('#cv-email').fill(CONTACT.email);
  await page.waitForTimeout(1000); // live preview refreshes 300ms after the last edit
  await page.locator('#cv-flow').scrollIntoViewIfNeeded().catch(() => {});
  await shot('2-details', ['#cv-mode-bar', '#cv-flow']);
  const html = await livePreview(page);
  r.preview = { hasName: html.includes(d.name), hasCity: mode === 'scratch' ? html.includes(d.city) : 'n/a (file text)', bullets: (html.match(/<li[\s>]/g) || []).length, htmlLang: (html.match(/<html[^>]*lang="([a-z]+)"/) || [])[1] || null };
  // Design choice at the end
  await page.locator('#cv-template-section').scrollIntoViewIfNeeded();
  const card = page.locator('.cv-tmpl-card[data-template-id="clean"]');
  if (await card.count()) await card.first().click({ position: { x: 20, y: 20 } }).catch(() => {});
  await page.waitForTimeout(500);
  r.template = await page.locator('#cv-selected-template').inputValue().catch(() => null);
  await shot('3-template', ['#cv-template-section']);
  await page.locator('#cv-submit').scrollIntoViewIfNeeded();
  r.submitHeight = await page.locator('#cv-submit').evaluate((e) => Math.round(e.getBoundingClientRect().height));
  await shot('4-before-submit', ['#cv-submit', '#cv-privacy']);
  // Returning visitor: reload, draft restored + notice, then clear
  await page.waitForTimeout(800);
  // Returning visitor arrives at the plain address (no ?mode=), so the restore alone must reopen the form.
  await page.goto(base + '/services/cv-custom/', { waitUntil: 'networkidle' }); await page.waitForTimeout(1800);
  r.restore = await page.evaluate(({ mode }) => ({
    start: document.getElementById('cv-main')?.dataset.cvStart,
    mode: document.querySelector('input[name="mode"]:checked')?.value,
    lang: document.querySelector('input[name="lang"]:checked')?.value,
    name: document.getElementById('cv-name')?.value,
    cvTextKept: mode === 'file' ? (document.getElementById('cv-text')?.value || '').includes('Lorem dummy line') : 'n/a',
    city: mode === 'scratch' ? document.getElementById('sc-city')?.value : 'n/a',
    template: document.getElementById('cv-selected-template')?.value,
    notice: [...document.querySelectorAll('[data-autosave-restored], [data-restored-note]')].filter((e) => e.checkVisibility?.()).map((e) => e.textContent.replace(/\s+/g, ' ').trim()).join(' | ') || null,
  }), { mode });
  await shot('5-restored', ['#cv-flow']);
  r.unrelatedKeyKept = await page.evaluate(() => { localStorage.setItem('walk-other-key', '1'); return true; });
  const clear = page.locator('[data-autosave-restored-clear]').filter({ visible: true });
  if (await clear.count()) {
    await clear.first().click(); await page.waitForTimeout(800);
    await page.waitForLoadState('networkidle').catch(() => {}); await page.waitForTimeout(1200);
    r.afterClear = await page.evaluate(() => ({ name: document.getElementById('cv-name')?.value, cvText: (document.getElementById('cv-text')?.value || '').slice(0, 30), start: document.getElementById('cv-main')?.dataset.cvStart, otherKey: localStorage.getItem('walk-other-key'), cvKey: localStorage.getItem('asphalt:autosave:cv-unified') }));
  } else r.afterClear = 'no clear button found';
  await ctx.close();
}

// B. /services/cv/ — 3-step wizard (Hebrew), stop before "הפקת קורות חיים"
for (const w of [390, 1280]) {
  const d = D.he; const tag = `cv-wizard-he-${w}`;
  const { ctx, page, errors } = await newPage(browser, w);
  const r = (report[tag] = { errors, screens: [] });
  const shot = async (name) => { r.screens.push({ name, small: await smallTargets(page, ['#cv-polish-form']), messages: await messages(page) }); await page.screenshot({ path: path.join(out, `${tag}-${name}.png`) }); };
  await page.goto(base + '/services/cv/', { waitUntil: 'networkidle' }); await page.waitForTimeout(1200); await closeConsent(page);
  await page.locator('#cvp-name').fill(d.name); await page.locator('#cvp-phone').fill(CONTACT.phone); await page.locator('#cvp-email').fill(CONTACT.email);
  await page.locator('#cvp-city').fill(d.city); await page.locator('#cvp-role').fill(d.role);
  const area = page.locator('select[name="workArea"]:visible').first();
  if (await area.count()) await area.selectOption({ index: 1 }).catch(() => {});
  await shot('1-step1');
  await page.locator('[data-step-next="1"]').click(); await page.waitForTimeout(600);
  r.step2Visible = await page.locator('[data-step-panel="2"]').isVisible();
  if (!r.step2Visible) { r.step1Block = await messages(page); await page.screenshot({ path: path.join(out, `${tag}-blocked.png`) }); }
  const vis = (sel) => page.locator(`[data-step-panel="2"] ${sel}:visible`).first();
  await vis('input[name="whWorkplace"]').fill(d.co, { timeout: 5000 }).catch((e) => (r.fillErr = String(e).slice(0, 120)));
  await vis('input[name="whRoleTitle"]').fill(d.role, { timeout: 5000 }).catch(() => {});
  await vis('textarea[name="whAchievements"]').fill(d.done, { timeout: 5000 }).catch(() => {});
  await page.waitForTimeout(500);
  r.livePreview = await page.evaluate(() => ({ name: document.getElementById('cv-pv-name')?.textContent, location: document.getElementById('cv-pv-location')?.textContent, bullets: document.querySelectorAll('#cv-pv-work-list li').length }));
  await shot('2-step2');
  await page.locator('[data-step-next="2"]').click({ timeout: 5000 }).catch((e) => (r.step2Err = String(e).slice(0, 120))); await page.waitForTimeout(600);
  await shot('3-step3');
  r.submitHeight = await page.locator('#cvp-submit').evaluate((e) => Math.round(e.getBoundingClientRect().height)).catch(() => null);
  await ctx.close();
}

// C. /ar/services/cv-polish/ — Arabic page
for (const w of [390, 1280]) {
  const tag = `ar-cv-polish-${w}`;
  const { ctx, page, errors } = await newPage(browser, w);
  await page.goto(base + '/ar/services/cv-polish/', { waitUntil: 'networkidle' }); await page.waitForTimeout(1200); await closeConsent(page);
  report[tag] = { errors, small: await smallTargets(page, ['main']), messages: await messages(page), dir: await page.evaluate(() => document.documentElement.dir) };
  await page.screenshot({ path: path.join(out, `${tag}.png`) });
  await ctx.close();
}

await browser.close();
fs.writeFileSync(path.join(out, 'report.json'), JSON.stringify(report, null, 2));
console.log(JSON.stringify(report, null, 1));
