import { chromium } from 'playwright-core';

// X3 stage 3, fix round C: regression checks for the CV draft restore/clear, start-screen language, tap targets, small-claim autosave.
// Usage: node scripts/cv-stage3-verify-c.mjs [base-url]   (dev server: http://[::1]:4321)
const base = (process.argv[2] || 'http://[::1]:4321').replace(/\/$/, '');
const results = [];
const check = (name, ok, extra = '') => { results.push(ok); console.log(`${ok ? 'PASS' : 'FAIL'} ${name}${extra ? '  ' + extra : ''}`); };
const browser = await chromium.launch({ channel: 'chrome', headless: true });
const PASTE = 'דנה בדיקה\nחיפה\nמנהלת לקוחות — חברת דמה (2021 – 2026)\n- ניהול 40 לקוחות\n';

async function fresh(w) {
  const ctx = await browser.newContext({ viewport: { width: w, height: w < 768 ? 844 : 900 }, locale: 'he-IL' });
  const page = await ctx.newPage();
  await page.route(/\/cv-preview\/(?:[a-z]{2}\/)?[a-z]+(?:\?.*)?$/, (route) => { const u = new URL(route.request().url()); if (!u.pathname.endsWith('.html')) u.pathname += '.html'; route.continue({ url: u.toString() }); });
  const errors = []; page.on('pageerror', (e) => errors.push(String(e).slice(0, 160)));
  return { ctx, page, errors };
}
const settle = (page, ms = 1400) => page.waitForTimeout(ms);

for (const w of [390, 1280]) {
  // 1. file path: paste text, reload -> unchanged; press clear -> empty (not a heading)
  {
    const { ctx, page, errors } = await fresh(w);
    await page.goto(base + '/services/cv-custom/', { waitUntil: 'networkidle' }); await settle(page);
    await page.click('#cv-start-file'); await settle(page, 500);
    await page.fill('#cv-text', PASTE); await settle(page, 1200);
    await page.reload({ waitUntil: 'networkidle' }); await settle(page, 2000);
    const v = await page.inputValue('#cv-text');
    check(`[${w}] item1 reload keeps pasted text`, v === PASTE, JSON.stringify(v.slice(0, 40)));
    const restoredVisible = await page.locator('[data-autosave-restored]').isVisible();
    check(`[${w}] item1/7 restored note visible with text`, restoredVisible && (await page.locator('[data-autosave-restored-text]').innerText()).length > 3);
    await page.locator('[data-autosave-restored-clear]').click();
    await page.waitForLoadState('networkidle'); await settle(page, 1800);
    const v2 = await page.inputValue('#cv-text');
    const key = await page.evaluate(() => localStorage.getItem('asphalt:autosave:cv-unified'));
    check(`[${w}] item1 clear -> #cv-text empty, no heading, no draft re-saved`, v2 === '' && (!key || !/ניסיון תעסוקתי/.test(key)), JSON.stringify(v2.slice(0, 40)));
    check(`[${w}] no page errors`, errors.length === 0, errors.join('|'));
    await ctx.close();
  }
  // 4. ?lang= arrival creates no draft; ?lang wins over a restored lang
  {
    const { ctx, page } = await fresh(w);
    await page.goto(base + '/services/cv-custom/?lang=en', { waitUntil: 'networkidle' }); await settle(page, 2000);
    const k = await page.evaluate(() => localStorage.getItem('asphalt:autosave:cv-unified'));
    check(`[${w}] item4 ?lang=en alone saves no draft`, k === null, String(k).slice(0, 60));
    await page.evaluate(() => localStorage.setItem('asphalt:autosave:cv-unified', JSON.stringify({ t: Date.now(), v: { lang: 'he', 'cv-text': 'x'.repeat(30) } })));
    await page.goto(base + '/services/cv-custom/?lang=ar', { waitUntil: 'networkidle' }); await settle(page, 2000);
    const lang = await page.evaluate(() => document.querySelector('input[name="lang"]:checked')?.value);
    check(`[${w}] item4 ?lang=ar wins over saved he`, lang === 'ar', lang);
    await ctx.close();
  }
  // 8. start screen language chips
  for (const lang of ['en', 'ar']) {
    const { ctx, page } = await fresh(w);
    await page.goto(base + '/services/cv-custom/', { waitUntil: 'networkidle' }); await settle(page);
    await page.locator(`[data-start-lang="${lang}"]`).click(); await settle(page, 600);
    const info = await page.evaluate(() => ({
      htmlLang: document.documentElement.lang,
      radio: document.querySelector('input[name="lang"]:checked')?.value,
      startVisible: !!document.querySelector('#cv-start')?.checkVisibility(),
      actions: [...document.querySelectorAll('#cv-start-actions button')].map((b) => b.textContent.trim()),
      nav: [...document.querySelectorAll('nav.cvpath a')].map((a) => a.textContent.trim()),
      cvui: document.querySelector('.cvui') ? getComputedStyle(document.querySelector('.cvui')).display : 'none',
      pressed: [...document.querySelectorAll('[data-start-lang]')].filter((b) => b.getAttribute('aria-pressed') === 'true').map((b) => b.dataset.startLang),
      heb: [...document.querySelectorAll('#cv-start, nav.cvpath')].map((e) => e.innerText).join(' ').match(/[\u0590-\u05FF]+/g)?.filter((x) => x !== 'עברית'),
    }));
    check(`[${w}] item8 ${lang} start screen`, info.htmlLang === lang && info.radio === lang && info.startVisible && info.cvui === 'none' && info.pressed[0] === lang && !(info.heb && info.heb.length), JSON.stringify(info));
    if (w === 390 || w === 1280) await page.screenshot({ path: `${process.env.TEMP || '.'}/cv-start-${lang}-${w}.png` });
    await ctx.close();
  }
}

// 9. tap targets on the Arabic stub + a Hebrew page with the same share bar
for (const [url, w] of [['/ar/services/cv-polish/', 390], ['/ar/services/cv-polish/', 1280], ['/services/cv/', 390]]) {
  const { ctx, page } = await fresh(w);
  await page.goto(base + url, { waitUntil: 'networkidle' }); await settle(page, 1200);
  const small = await page.evaluate(() => {
    const out = [];
    document.querySelectorAll('main a[href], main summary, main button, footer a, footer button').forEach((el) => {
      if (!/الخدمة باللغة العبرية|المزيد|تابعونا|واتساب|فيسبوك|نسخ الرابط|עקבו|וואטסאפ|פייסבוק|העתקת קישור|עוד על השירות/.test(el.textContent + (el.getAttribute('aria-label') || ''))) return;
      if (!el.checkVisibility?.({ checkVisibilityCSS: true })) return;
      const r = el.getBoundingClientRect();
      if (r.height && r.height < 43.5) out.push(`${Math.round(r.height)}px ${el.textContent.trim().slice(0, 30)}`);
    });
    return out;
  });
  check(`[${w}] item9 ${url} share/stub targets >=44px`, small.length === 0, small.join(' | '));
  await page.screenshot({ path: `${process.env.TEMP || '.'}/tap-${url.replace(/\W+/g, '_')}-${w}.png`, fullPage: false });
  await ctx.close();
}

// small-claim page: autosave restore still works (immediate restore, old order)
for (const w of [390, 1280]) {
  const { ctx, page, errors } = await fresh(w);
  await page.goto(base + '/services/small-claim-filing/', { waitUntil: 'networkidle' }); await settle(page, 1500);
  const f = page.locator('#upload-section input[type=text]:visible, #upload-section input:not([type]):visible, #upload-section textarea:visible').first();
  const id = await f.evaluate((e) => e.id || e.name);
  await f.fill('בדיקת שחזור 123'); await settle(page, 900);
  await page.reload({ waitUntil: 'networkidle' }); await settle(page, 1500);
  const back = await page.locator(`#upload-section [id="${id}"], #upload-section [name="${id}"]`).first().inputValue();
  check(`[${w}] small-claim autosave restores (${id})`, back === 'בדיקת שחזור 123', back);
  check(`[${w}] small-claim no page errors`, errors.length === 0, errors.join('|'));
  await ctx.close();
}

await browser.close();
console.log(results.every(Boolean) ? 'ALL PASS' : `FAILURES: ${results.filter((x) => !x).length}`);
process.exit(results.every(Boolean) ? 0 : 1);
