import { chromium } from 'playwright-core';
import fs from 'fs';
const label = process.argv[2] || 'after';
const D = 'docs/design/2026-11-26-fixes/shots/';
const paths = ['/','/services/cv-custom/','/services/executive-resume/','/services/small-claim-filing/','/services/statement-of-defense/','/services/driver-shield/','/services/before-you-sign/','/services/employer-claim/','/services/deposit-recovery/','/services/right-timing/','/services/legal-tech/goready/','/services/legal-tech/contract-check/','/documents/','/documents/articles/','/goready/','/ask/'];
const b = await chromium.launch({ channel: 'chrome', headless: true });
const res = {};
for (const consent of [false, true]) {
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
  for (const path of paths) {
    const p = await ctx.newPage();
    try { await p.goto('http://localhost:4399' + path, { waitUntil: 'networkidle', timeout: 90000 }); } catch (e) { res[path] = { error: String(e).slice(0,80) }; await p.close(); continue; }
    if (consent) { await p.locator('#cookie-consent-accept').click({ timeout: 2000 }).catch(() => {}); }
    await p.waitForTimeout(700);
    const info = await p.evaluate(async () => {
      const wrapSel = '#legal-concierge-trigger-wrap';
      const hits = new Set(); let tested = 0;
      const H = document.documentElement.scrollHeight;
      const wrap = document.querySelector(wrapSel);
      for (let y = 0; y <= H; y += 250) {
        scrollTo(0, y); await new Promise(r => setTimeout(r, 120));
        for (const el of document.querySelectorAll('main a[href], main button, main summary, main input, main select, main textarea, footer a[href]')) {
          if (el.closest(wrapSel)) continue;
          const r = el.getBoundingClientRect(); const cs = getComputedStyle(el);
          if (r.width < 4 || r.height < 4 || cs.visibility === 'hidden' || cs.display === 'none') continue;
          const cx = r.left + r.width / 2, cy = r.top + r.height / 2;
          if (cx < 0 || cx > innerWidth || cy < 0 || cy > innerHeight) continue;
          tested++;
          const t = document.elementFromPoint(cx, cy);
          if (t && t.closest(wrapSel)) hits.add((el.id || el.textContent.trim().slice(0, 25) || el.tagName) + '@y' + y);
        }
      }
      scrollTo(0, H); await new Promise(r => setTimeout(r, 250));
      const w = wrap.getBoundingClientRect(); let endOverlap = false;
      for (const el of document.querySelectorAll('footer *, main *')) {
        if (el.children.length) continue; const r = el.getBoundingClientRect(); if (!r.width || !r.height || r.top > innerHeight || r.bottom < 0) continue;
        if (!(r.right < w.left || r.left > w.right || r.bottom < w.top || r.top > w.bottom) && (el.textContent.trim() || el.tagName === 'IMG' || el.tagName==='svg')) endOverlap = true;
      }
      const bar = document.getElementById('mobile-bottom-bar')?.getBoundingClientRect(); const ck = document.getElementById('cookie-consent-banner'); const ckr = ck && ck.offsetHeight ? ck.getBoundingClientRect() : null;
      const top = Math.min(bar ? bar.top : 9999, ckr ? ckr.top : 9999);
      return { tested, hits: [...hits], endOverlap, aboveBars: w.bottom <= top + 0.5, sw: document.documentElement.scrollWidth, iw: innerWidth, wrapB: Math.round(innerHeight - w.bottom), w: Math.round(w.width) };
    });
    res[(consent ? 'consented ' : 'cookie ') + path] = info;
    if (consent) { await p.evaluate(() => scrollTo(0, 0)); await p.waitForTimeout(150); await p.screenshot({ path: D + `float-${label}-` + (path.replace(/\W+/g, '_') || 'home') + '.png' }); }
    await p.close();
  }
  await ctx.close();
}
fs.writeFileSync(`docs/design/2026-11-26-fixes/audit-${label}.json`, JSON.stringify(res, null, 1));
for (const [k, v] of Object.entries(res)) console.log(k, v.error || `tested=${v.tested} OVERLAP=${v.hits.length ? v.hits.join(';') : 'no'} end=${v.endOverlap} aboveBars=${v.aboveBars} sw=${v.sw}/${v.iw} b=${v.wrapB} w=${v.w}`);

// 2. home blog overflow
const hp = await (await b.newContext({ viewport: { width: 390, height: 844 } })).newPage();
await hp.goto('http://localhost:4399/', { waitUntil: 'networkidle' });
console.log('HOME', await hp.evaluate(() => {
  const o = [`docSW=${document.documentElement.scrollWidth} iw=${innerWidth}`];
  for (const el of document.querySelectorAll('.home-blog-row, .home-blog-row > div, .blog-card')) { const r = el.getBoundingClientRect(); o.push(el.tagName + '.' + (el.className||'').toString().slice(0,40) + ` ${Math.round(r.left)}..${Math.round(r.right)} sw=${el.scrollWidth}`); }
  return o.join('\n');
}));
await hp.screenshot({ path: D + `home-${label}.png`, fullPage: false });
await b.close();
