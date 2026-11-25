// Stage 3 round A verification (dummy data only): language drive, picker, names, city, bullets, draft restore.
import { chromium } from 'playwright-core';
const base = process.argv[2] || 'http://localhost:4321';
const out = process.argv[3] || 'docs/design/stage3-2026-11-12/after-a';
const b = await chromium.launch({ channel: 'chrome', headless: true });
const HEB = /[֐-׿]/;
const devRoute = (p) => p.route(/\/cv-preview\/(?:[a-z]{2}\/)?[a-z]+(?:\?.*)?$/, (route) => { const u = new URL(route.request().url()); if (!u.pathname.endsWith('/')) u.pathname += '.html'; route.continue({ url: u.toString() }); });

/** Visible Hebrew text nodes (excluding the site header/footer/cookie chrome) */
const hebrewLeft = (p, scope) => p.evaluate((sel) => {
  const root = document.querySelector(sel) || document.body;
  const out = [];
  const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  for (let n = w.nextNode(); n; n = w.nextNode()) {
    const t = (n.nodeValue || '').trim();
    if (!t || !/[֐-׿]/.test(t)) continue;
    const el = n.parentElement;
    if (!el || el.closest('script,style,noscript,[data-ui-keep]')) continue;
    const r = el.getBoundingClientRect();
    const cs = getComputedStyle(el);
    if (cs.display === 'none' || cs.visibility === 'hidden') continue;
    if (el.closest('[hidden]')) continue;
    out.push((el.id ? '#' + el.id + ' ' : '') + t.slice(0, 60));
  }
  return out;
}, scope);

for (const vp of [{ width: 1280, height: 900, tag: '1280' }, { width: 390, height: 844, tag: '390' }]) {
  for (const lang of ['he', 'en', 'ar']) {
    const ctx = await b.newContext({ viewport: { width: vp.width, height: vp.height }, locale: 'he-IL' });
    const p = await ctx.newPage();
    await devRoute(p);
    const errors = [];
    p.on('pageerror', (e) => errors.push(String(e).slice(0, 160)));
    await p.goto(base + '/services/cv-custom/?mode=scratch', { waitUntil: 'networkidle' });
    await p.evaluate(() => { try { localStorage.setItem('cookie_consent', 'x'); } catch (e) {} });
    await p.waitForTimeout(600);
    // type dummy data in he, then switch the language radio
    await p.fill('#cv-name', 'דנה לוי');
    await p.locator(`input[name="lang"][value="${lang}"]`).check({ force: true });
    await p.waitForTimeout(1500);
    const st = await p.evaluate(() => ({
      radios: [...document.querySelectorAll('input[name="lang"]')].map((i) => i.value + (i.checked ? '*' : '')),
      chips: [...document.querySelectorAll('.cvp-lang')].map((b) => b.dataset.lang + ':' + b.getAttribute('aria-pressed')),
      ss: sessionStorage.getItem('al_haasfalt_preferred_cv_lang'),
      ssName: sessionStorage.getItem('al_haasfalt_cv_user_name'),
      pickerDir: document.getElementById('cv-template-picker').dir,
      docDir: document.documentElement.dir,
      src0: document.querySelector('#cv-template-picker .cv-thumb iframe').getAttribute('src'),
    }));
    // preview names inside iframes (after load)
    await p.locator('#cv-template-picker').scrollIntoViewIfNeeded();
    await p.waitForTimeout(1500);
    const names = await p.evaluate(() => [...document.querySelectorAll('#cv-template-picker .cv-thumb iframe')].slice(0, 5).map((f) => { try { return f.contentDocument.querySelector('h1')?.textContent; } catch (e) { return '?'; } }));
    const thumbs = await p.evaluate(async () => {
      const res = [];
      for (const f of document.querySelectorAll('#cv-template-picker .cv-thumb iframe')) {
        f.scrollIntoView({ block: 'center', inline: 'center' });
        await new Promise((r) => setTimeout(r, 120));
        const box = f.parentElement.getBoundingClientRect(), fr = f.getBoundingClientRect();
        const ix = Math.max(0, Math.min(fr.right, box.right) - Math.max(fr.left, box.left));
        let txt = 0; try { txt = (f.contentDocument.body.innerText || '').length; } catch (e) {}
        res.push({ id: f.dataset.pv, w: Math.round(ix / box.width * 100), txt });
      }
      return res;
    });
    const badThumbs = thumbs.filter((t) => t.w < 95 || t.txt < 80);
    const heb = await hebrewLeft(p, '#cv-main');
    console.log(`\n== ${vp.tag} ${lang} ==`, JSON.stringify(st));
    console.log('names', JSON.stringify(names), 'thumbs', thumbs.length, 'bad', JSON.stringify(badThumbs.slice(0, 5)), 'errors', JSON.stringify(errors));
    console.log('Hebrew left in #cv-main:', heb.length, JSON.stringify(heb.slice(0, 40)));
    await p.locator('#cv-box-scratch').scrollIntoViewIfNeeded();
    await p.screenshot({ path: `${out}/scratch-${lang}-${vp.tag}.png` });
    await p.locator('#cv-template-picker').scrollIntoViewIfNeeded();
    await p.screenshot({ path: `${out}/picker-${lang}-${vp.tag}.png` });
    await ctx.close();
  }
}
await b.close();
