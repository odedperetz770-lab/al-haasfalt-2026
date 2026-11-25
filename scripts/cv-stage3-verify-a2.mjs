// Stage 3 round A (part 2): city in the full preview, bullets, draft restore, /services/cv/ live preview. Dummy data only.
import { chromium } from 'playwright-core';
const base = process.argv[2] || 'http://localhost:4321';
const out = process.argv[3] || 'docs/design/stage3-2026-11-12/after-a';
const b = await chromium.launch({ channel: 'chrome', headless: true });
const dev = (p) => p.route(/\/cv-preview\/(?:[a-z]{2}\/)?[a-z]+(?:\?.*)?$/, (route) => { const u = new URL(route.request().url()); if (!u.pathname.endsWith('/')) u.pathname += '.html'; route.continue({ url: u.toString() }); });
const log = (...a) => console.log(...a);

for (const vp of [{ width: 1280, height: 900, tag: '1280' }, { width: 390, height: 844, tag: '390' }]) {
  const ctx = await b.newContext({ viewport: { width: vp.width, height: vp.height }, locale: 'he-IL' });
  const p = await ctx.newPage();
  await dev(p);
  const errors = [];
  p.on('pageerror', (e) => errors.push(String(e).slice(0, 200)));
  await p.goto(base + '/services/cv-custom/?mode=scratch', { waitUntil: 'networkidle' });
  await p.waitForTimeout(500);
  log(`\n##### cv-custom ${vp.tag}`);
  // --- fill (dummy)
  await p.fill('#sc-about', 'איש מכירות שטח לדוגמה');
  await p.fill('#sc-role-1', 'סוכן שטח');
  await p.fill('#sc-co-1', 'חברת דוגמה');
  await p.fill('#sc-from-1', '2020');
  await p.fill('#sc-done-1', '- ניהול 40 לקוחות\nפתיחת 20 נקודות מכירה; עמידה ביעד\n• שימור לקוחות');
  await p.fill('#sc-city', 'חיפה');
  await p.fill('#sc-area', 'צפון');
  await p.click('#sc-add-job'); // job 3
  await p.fill('#sc-co-3', 'חברה שלישית');
  await p.fill('#sc-role-3', 'נציג');
  await p.fill('#cv-name', 'דנה לוי');
  await p.waitForTimeout(700);
  const composed = await p.inputValue('#cv-text');
  log('composed has city line:', /עיר מגורים: חיפה/.test(composed), '| bullets:', (composed.match(/^- /gm) || []).length);
  // --- full preview
  await p.evaluate(() => window.openCvFullPreview());
  await p.waitForTimeout(1500);
  const pv = await p.evaluate(() => { const f = document.querySelector('[data-cfp-frame]'); const d = f.srcdoc; return { hasCity: d.includes('חיפה'), lis: (d.match(/<li>/g) || []).length, h: [...d.matchAll(/<li>([^<]*)<\/li>/g)].map((m) => m[1]).slice(0, 5) }; });
  log('full preview he: city', pv.hasCity, 'li', pv.lis, JSON.stringify(pv.h));
  await p.screenshot({ path: `${out}/fullpreview-he-${vp.tag}.png` });
  await p.keyboard.press('Escape');
  // --- english: radios + dialog texts
  await p.locator('input[name="lang"][value="en"]').check({ force: true });
  await p.waitForTimeout(800);
  await p.evaluate(() => window.openCvFullPreview());
  await p.waitForTimeout(1200);
  const heb = await p.evaluate(() => { const d = document.querySelector('[data-cfp-dialog]'); const o = []; const w = document.createTreeWalker(d, NodeFilter.SHOW_TEXT); for (let n = w.nextNode(); n; n = w.nextNode()) { const t = (n.nodeValue || '').trim(); if (/[֐-׿]/.test(t)) o.push(t.slice(0, 40)); } return { dir: d.dir, lang: d.lang, heb: o, frame: document.querySelector('[data-cfp-frame]').srcdoc.includes('חיפה'), frameLang: /<html lang="en"/.test(document.querySelector('[data-cfp-frame]').srcdoc) }; });
  log('dialog en:', JSON.stringify(heb));
  await p.screenshot({ path: `${out}/fullpreview-en-${vp.tag}.png` });
  await p.keyboard.press('Escape');
  // composeScratch in English
  log('composed en headings:', (await p.inputValue('#cv-text')).split('\n').filter((l) => /:$/.test(l)).join(' | '));
  // --- reload => draft restored
  await p.waitForTimeout(700);
  await p.evaluate(() => localStorage.setItem('other-key', 'keep'));
  await p.reload({ waitUntil: 'networkidle' });
  await p.waitForTimeout(1500);
  const rs = await p.evaluate(() => ({
    noteVisible: !document.querySelector('[data-autosave-restored]').hidden,
    noteText: document.querySelector('[data-autosave-restored-text]').textContent,
    langChecked: document.querySelector('input[name="lang"]:checked').value,
    docDir: document.documentElement.dir,
    pressed: [...document.querySelectorAll('.cvp-lang')].map((b) => b.dataset.lang + ':' + b.getAttribute('aria-pressed')).join(','),
    job3: document.getElementById('sc-co-3')?.value,
    city: document.getElementById('sc-city').value,
    mode: document.querySelector('input[name="mode"]:checked').value,
    scratchVisible: !document.getElementById('cv-box-scratch').hidden,
    tmpl: document.getElementById('cv-selected-template').value,
    tmplRadio: document.querySelector('.cv-tmpl-input:checked')?.value,
    labelEn: document.getElementById('cv-selected-tmpl-name').textContent,
  }));
  log('after reload:', JSON.stringify(rs));
  const btnH = await p.evaluate(() => [...document.querySelectorAll('[data-autosave-note] button')].map((b) => Math.round(b.getBoundingClientRect().height)));
  log('autosave buttons heights', btnH);
  await p.locator('[data-autosave-note]').scrollIntoViewIfNeeded();
  await p.screenshot({ path: `${out}/draft-restored-${vp.tag}.png` });
  // --- clear: only this key
  await p.click('[data-autosave-restored-clear]');
  await p.waitForTimeout(900);
  const cl = await p.evaluate(() => ({ other: localStorage.getItem('other-key'), key: localStorage.getItem('asphalt:autosave:cv-unified'), noteHidden: document.querySelector('[data-autosave-restored]').hidden, city: document.getElementById('sc-city').value, lang: document.querySelector('input[name="lang"]:checked').value, dir: document.documentElement.dir }));
  log('after clear:', JSON.stringify(cl));
  log('page errors:', JSON.stringify(errors));
  await ctx.close();
}

// ----- /services/cv/
for (const vp of [{ width: 1280, height: 900, tag: '1280' }, { width: 390, height: 844, tag: '390' }]) {
  const ctx = await b.newContext({ viewport: { width: vp.width, height: vp.height }, locale: 'he-IL' });
  const p = await ctx.newPage();
  await dev(p);
  const errors = [];
  p.on('pageerror', (e) => errors.push(String(e).slice(0, 200)));
  await p.goto(base + '/services/cv/', { waitUntil: 'networkidle' });
  await p.waitForTimeout(800);
  log(`\n##### /services/cv/ ${vp.tag}`);
  const has = await p.evaluate(() => ({ city: !!document.querySelector('input[name="cvCity"]'), wh: document.querySelectorAll('[data-work-row]').length, docLang: [...document.querySelectorAll('[data-doc-lang-btn]')].map((b) => b.dataset.docLangBtn).join(',') }));
  log(JSON.stringify(has));
  await p.evaluate(() => {
    const set = (el, v) => { el.value = v; el.dispatchEvent(new Event('input', { bubbles: true })); el.dispatchEvent(new Event('change', { bubbles: true })); };
    set(document.querySelector('input[name="name"]'), 'דנה לוי');
    set(document.querySelector('input[name="cvCity"]'), 'חיפה');
    const row = document.querySelector('[data-work-row]');
    set(row.querySelector('input[name="whWorkplace"]'), 'חברת דוגמה');
    set(row.querySelector('input[name="whRoleTitle"]'), 'סוכן שטח');
    set(row.querySelector('textarea[name="whAchievements"]'), '- ניהול 40 לקוחות\nפתיחת 20 נקודות מכירה; עמידה ביעד');
  });
  await p.waitForTimeout(800);
  const live = await p.evaluate(() => ({ loc: document.getElementById('cv-pv-location')?.textContent, lis: [...document.querySelectorAll('#cv-pv-work-list .cv-pv-bullets li')].map((l) => l.textContent) }));
  log('live preview:', JSON.stringify(live));
  await p.evaluate(() => window.openCvFullPreview && window.openCvFullPreview());
  await p.waitForTimeout(1200);
  const fp = await p.evaluate(() => { const d = document.querySelector('[data-cfp-frame]').srcdoc; return { city: d.includes('חיפה'), lis: (d.match(/<li>/g) || []).length }; });
  log('full preview:', JSON.stringify(fp));
  await p.keyboard.press('Escape');
  // document language en -> picker follows
  const enBtn = p.locator('[data-doc-lang-btn="en"]').first();
  if (await enBtn.count()) {
    await enBtn.evaluate((e) => e.click());
    await p.waitForTimeout(1200);
    log('picker after doc-lang en:', JSON.stringify(await p.evaluate(() => ({ chips: [...document.querySelectorAll('.cvp-lang')].map((b) => b.dataset.lang + ':' + b.getAttribute('aria-pressed')).join(','), src: document.querySelector('#cv-template-picker iframe')?.getAttribute('src'), ss: sessionStorage.getItem('al_haasfalt_preferred_cv_lang'), name: sessionStorage.getItem('al_haasfalt_cv_user_name') }))));
    await p.evaluate(() => { document.querySelectorAll('#cv-template-picker').forEach((x) => x.closest('details') && (x.closest('details').open = true)); document.querySelector('.cvp-lang[data-lang="ar"]').click(); });
    await p.waitForTimeout(1200);
    log('chip ar -> doc lang:', JSON.stringify(await p.evaluate(() => ({ cur: window.getDocumentLanguage && window.getDocumentLanguage(), chips: [...document.querySelectorAll('.cvp-lang')].map((b) => b.dataset.lang + ':' + b.getAttribute('aria-pressed')).join(',') }))));
  }
  await p.locator('#cv-template-picker').scrollIntoViewIfNeeded();
  await p.screenshot({ path: `${out}/cv-picker-${vp.tag}.png` });
  await p.locator('[data-cfp-open]').first().scrollIntoViewIfNeeded().catch(() => {});
  log('page errors:', JSON.stringify(errors));
  await ctx.close();
}
await b.close();
