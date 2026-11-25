// Stage 3 round B verification (dummy data only): opening screen, path buttons, live preview, template picker at the end.
// Usage: node scripts/cv-stage3-verify-b.mjs [baseUrl] [outDir]. Needs `npx astro dev --port 4321`. Stops before payment.
import { chromium } from 'playwright-core';
import { mkdirSync } from 'node:fs';
const base = process.argv[2] || 'http://localhost:4321';
const out = process.argv[3] || 'docs/design/stage3-2026-11-12/after-b';
mkdirSync(out, { recursive: true });
const b = await chromium.launch({ channel: 'chrome', headless: true });
const devRoute = (p) => p.route(/\/cv-preview\/(?:[a-z]{2}\/)?[a-z]+(?:\?.*)?$/, (route) => { const u = new URL(route.request().url()); if (!u.pathname.endsWith('/')) u.pathname += '.html'; route.continue({ url: u.toString() }); });

const ENDONYMS = /^(עברית|English|العربية|עברית \+ English)$/;
/** Visible text nodes with Hebrew letters inside #cv-main (language endonyms allowed). */
const hebrewLeft = (p) => p.evaluate((endo) => {
  const re = new RegExp(endo);
  const root = document.querySelector('#cv-main');
  const out = [];
  const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  for (let n = w.nextNode(); n; n = w.nextNode()) {
    const t = (n.nodeValue || '').trim();
    if (!t || !/[֐-׿]/.test(t) || re.test(t)) continue;
    const el = n.parentElement;
    if (!el || el.closest('script,style,noscript')) continue;
    if (el.checkVisibility && !el.checkVisibility({ checkVisibilityCSS: true })) continue;
    if (!el.getClientRects().length) continue;
    out.push((el.id ? '#' + el.id + ' ' : '') + t.slice(0, 70));
  }
  return out;
}, ENDONYMS.source);

/** Visible interactive controls in the flow that are smaller than 44px in height or width (radios/checkboxes inside labels are measured by the label). */
const smallTargets = (p) => p.evaluate(() => {
  const res = [];
  const sel = '#cv-start button, #cv-mode-bar button, #cv-flow button, #cv-flow a[href], #cv-flow label, #cv-flow summary';
  for (const el of document.querySelectorAll(sel)) {
    if (el.closest('#cv-live,[hidden],.sr-only,#cv-template-picker .cv-thumb,dialog')) continue;
    if (el.checkVisibility && !el.checkVisibility({ checkVisibilityCSS: true })) continue;
    const r = el.getBoundingClientRect();
    if (!r.width || !r.height) continue;
    if (el.tagName === 'A' && el.closest('label,p')) continue; // inline link inside a sentence
    if (el.tagName === 'LABEL' && !el.querySelector('input[type=radio],input[type=checkbox]')) continue; // text label of a field, not a target
    if (r.height < 43.5 || r.width < 43.5) res.push((el.id ? '#' + el.id : el.tagName.toLowerCase() + (el.className && typeof el.className === 'string' ? '.' + el.className.split(' ')[0] : '')) + ' ' + Math.round(r.width) + 'x' + Math.round(r.height) + ' "' + (el.textContent || el.getAttribute('placeholder') || '').trim().slice(0, 30) + '"');
  }
  return res;
});

const dummy = {
  he: { name: 'דנה לוי', role: 'מנהלת חשבונות', co: 'חברה לדוגמה בע"מ', done: 'ניהול תיקי לקוחות\nסגירת חודש', about: 'איש מכירות שטח לדוגמה' },
  en: { name: 'Dana Levi', role: 'Account manager', co: 'Sample Co', done: 'Managed client accounts\nClosed the month', about: 'Sample field sales professional' },
  ar: { name: 'دانة ليفي', role: 'مديرة حسابات', co: 'شركة نموذجية', done: 'إدارة حسابات الزبائن\nإغلاق الشهر', about: 'مندوبة مبيعات ميدانية نموذجية' },
};

const results = [];
for (const vp of [{ width: 1280, height: 900, tag: '1280' }, { width: 390, height: 844, tag: '390' }]) {
  for (const lang of ['he', 'en', 'ar']) {
    for (const path of ['scratch', 'file']) {
      const ctx = await b.newContext({ viewport: { width: vp.width, height: vp.height }, locale: 'he-IL' });
      const p = await ctx.newPage();
      await devRoute(p);
      const errors = [];
      p.on('pageerror', (e) => errors.push(String(e).slice(0, 200)));
      const tag = `${vp.tag}-${lang}-${path}`;
      const startUrl = base + '/services/cv-custom/' + (lang === 'he' ? '' : `?lang=${lang}`);
      await p.goto(startUrl, { waitUntil: 'networkidle' });
      await p.evaluate(() => { try { localStorage.setItem('cookie_consent', 'x'); } catch (e) {} });
      await p.waitForTimeout(500);

      // 1. opening screen
      const st = await p.evaluate(() => ({
        start: document.getElementById('cv-main').dataset.cvStart,
        actions: !!document.getElementById('cv-start-actions').getClientRects().length,
        flow: !!document.getElementById('cv-flow').getClientRects().length,
        h1: document.getElementById('cv-page-title').textContent.trim().slice(0, 50),
        price: document.getElementById('cv-start-price').textContent.replace(/\s+/g, ' ').trim(),
        btns: [document.getElementById('cv-start-file').textContent.trim(), document.getElementById('cv-start-scratch').textContent.trim()],
        btnH: [...document.querySelectorAll('.cv-start-btn')].map((e) => Math.round(e.getBoundingClientRect().height)),
      }));
      const hebStart = lang === 'he' ? [] : await hebrewLeft(p);
      await p.screenshot({ path: `${out}/start-${lang}-${vp.tag}.png` });
      if (path === 'scratch') {
        console.log(`\n== ${vp.tag} ${lang} START ==`, JSON.stringify(st), 'Hebrew left on start:', JSON.stringify(hebStart));
      }

      // 2. click the path button
      await p.click(path === 'file' ? '#cv-start-file' : '#cv-start-scratch');
      await p.waitForTimeout(900);
      const after = await p.evaluate(() => ({
        url: location.search,
        start: document.getElementById('cv-main').dataset.cvStart,
        actions: !!document.getElementById('cv-start-actions').getClientRects().length,
        flow: !!document.getElementById('cv-flow').getClientRects().length,
        mode: document.querySelector('input[name=mode]:checked').value,
        bar: document.getElementById('cv-mode-current').textContent,
        focus: document.activeElement && document.activeElement.id,
        scratchVisible: !document.getElementById('cv-box-scratch').hidden,
        fileVisible: !document.getElementById('cv-box-file').hidden,
        liveVisible: !!document.getElementById('cv-live').getClientRects().length,
      }));

      // 3. choose the language (drives the page), fill dummy data
      if (lang !== 'he') {
        await p.locator(`input[name="lang"][value="${lang}"]`).check({ force: true });
        await p.waitForTimeout(400);
      }
      const d = dummy[lang];
      await p.fill('#cv-name', d.name);
      await p.fill('#cv-phone', '050-0000000');
      await p.fill('#cv-email', 'dana@example.com');
      if (path === 'scratch') {
        await p.fill('#sc-about', d.about);
        await p.fill('#sc-role-1', d.role);
        await p.fill('#sc-co-1', d.co);
        await p.fill('#sc-done-1', d.done);
      } else {
        await p.fill('#cv-text', (d.about + ' ' + d.role + ' ' + d.co + '. ').repeat(12));
      }
      await p.waitForTimeout(1500);

      const live = await p.evaluate(() => {
        const f = document.getElementById('cv-live-frame');
        let h1 = '', len = 0;
        try { h1 = f.contentDocument.querySelector('h1')?.textContent || ''; len = (f.contentDocument.body.innerText || '').length; } catch (e) {}
        const stage = document.getElementById('cv-live-stage').getBoundingClientRect();
        const aside = document.getElementById('cv-live');
        return { h1, len, stageW: Math.round(stage.width), stageH: Math.round(stage.height), sticky: getComputedStyle(aside).position, shown: !!aside.getClientRects().length };
      });

      // 4. order inside the form
      const order = await p.evaluate(() => {
        const y = (sel) => { const e = document.querySelector(sel); return e ? Math.round(e.getBoundingClientRect().top + scrollY) : null; };
        return { lang: y('input[name=lang]'), details: y(document.querySelector('input[name=mode]:checked').value === 'scratch' ? '#cv-box-scratch' : '#cv-box-file'), jobAd: y('#cv-job-ad'), contact: y('#cv-name'), template: y('#cv-template-section'), picker: y('#cv-template-picker'), submit: y('#cv-submit') };
      });
      const ordered = order.lang < order.details && order.details < order.jobAd && order.jobAd < order.contact && order.contact < order.template && order.template < order.submit;

      await p.screenshot({ path: `${out}/form-${path}-${lang}-${vp.tag}.png` });
      if (vp.tag === '390') {
        await p.click('#cv-live-open');
        await p.waitForTimeout(1200);
        const dlg = await p.evaluate(() => ({ open: document.querySelector('[data-cfp-dialog]').open, h1: (() => { try { return document.querySelector('[data-cfp-frame]').contentDocument.querySelector('h1')?.textContent; } catch (e) { return '?'; } })() }));
        await p.screenshot({ path: `${out}/live-dialog-${path}-${lang}-${vp.tag}.png` });
        await p.keyboard.press('Escape');
        await p.waitForTimeout(300);
        console.log(`   dialog (mobile live button): ${JSON.stringify(dlg)}`);
      }
      await p.locator('#cv-template-section').scrollIntoViewIfNeeded();
      await p.waitForTimeout(1200);
      const picker = await p.evaluate(() => ({
        cards: document.querySelectorAll('#cv-template-picker .cv-tmpl-card').length,
        continueVisible: [...document.querySelectorAll('#cv-template-picker .cv-continue-to-form-btn')].some((e) => e.getClientRects().length),
        heading: document.getElementById('cv-template-title').textContent,
        submitVisible: !!document.getElementById('cv-submit').getClientRects().length,
        gateVisible: !!document.querySelector('[data-payment-gate]').getClientRects().length,
      }));
      await p.screenshot({ path: `${out}/template-${path}-${lang}-${vp.tag}.png` });
      await p.locator('#cv-submit').scrollIntoViewIfNeeded();
      await p.screenshot({ path: `${out}/submit-${path}-${lang}-${vp.tag}.png` });

      const heb = await hebrewLeft(p);
      const small = await smallTargets(p);
      console.log(`\n== ${tag} ==`);
      console.log(' after click:', JSON.stringify(after));
      console.log(' live:', JSON.stringify(live), ' ordered:', ordered, JSON.stringify(order));
      console.log(' picker:', JSON.stringify(picker));
      console.log(' Hebrew left in #cv-main:', lang === 'he' ? '(he mode, skipped)' : `${heb.length} ${JSON.stringify(heb.slice(0, 30))}`);
      console.log(' targets < 44px:', small.length, JSON.stringify(small.slice(0, 12)), ' errors:', JSON.stringify(errors));
      results.push({ tag, ok: after.flow && !after.actions && ordered && picker.cards >= 20 && !picker.gateVisible && (lang === 'he' || heb.length === 0) && errors.length === 0 });
      await ctx.close();
    }
  }
}
await b.close();
console.log('\nSUMMARY', JSON.stringify(results));
