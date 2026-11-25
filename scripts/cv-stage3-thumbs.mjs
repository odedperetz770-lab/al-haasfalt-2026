// Stage 3 round A check: are all 24 picker thumbs visible in he/en/ar (390 and 1280)?
import { chromium } from 'playwright-core';
const base = process.argv[2] || 'http://localhost:4321';
const out = process.argv[3] || 'docs/design/stage3-2026-11-12/after-a';
const path = process.argv[4] || '/services/cv-custom/?mode=scratch';
const b = await chromium.launch({ channel: 'chrome', headless: true });
for (const vp of [{ width: 1280, height: 900 }, { width: 390, height: 844 }]) {
  for (const lang of ['he', 'en', 'ar']) {
    const ctx = await b.newContext({ viewport: vp, locale: 'he-IL' });
    const p = await ctx.newPage();
    // dev server has no html_handling: /cv-preview/<id> -> /cv-preview/<id>.html (the production static host does this)
    await p.route(/\/cv-preview\/(?:[a-z]{2}\/)?[a-z]+(?:\?.*)?$/, (route) => { const u = new URL(route.request().url()); if (!u.pathname.endsWith('/')) u.pathname += '.html'; route.continue({ url: u.toString() }); });
    await p.goto(base + path, { waitUntil: 'networkidle' });
    await p.waitForTimeout(800);
    await p.locator(`input[name="lang"][value="${lang}"]`).check({ force: true });
    await p.waitForTimeout(800);
    const n = await p.locator('#cv-template-picker .cv-thumb').count();
    const res = [];
    for (let i = 0; i < n; i++) {
      const box = p.locator('#cv-template-picker .cv-thumb').nth(i);
      await box.scrollIntoViewIfNeeded();
      await p.waitForTimeout(350);
      const r = await box.evaluate((el) => {
        const f = el.querySelector('iframe');
        const fr = f.getBoundingClientRect();
        const br = el.getBoundingClientRect();
        let txt = 0;
        try { txt = (f.contentDocument.body.innerText || '').length; } catch (e) {}
        // how much of the thumb box is covered by the scaled iframe
        const ix = Math.max(0, Math.min(fr.right, br.right) - Math.max(fr.left, br.left));
        const iy = Math.max(0, Math.min(fr.bottom, br.bottom) - Math.max(fr.top, br.top));
        return { id: f.dataset.pv, cover: Math.round((ix * iy) / (br.width * br.height) * 100), txt, src: f.getAttribute('src') };
      });
      res.push(r);
    }
    const bad = res.filter((r) => r.cover < 90 || r.txt < 50);
    console.log(vp.width, lang, 'thumbs', n, 'bad', bad.length, JSON.stringify(bad.slice(0, 6)));
    await p.locator('#cv-template-picker').scrollIntoViewIfNeeded();
    await p.locator('.cv-tmpl-row').first().scrollIntoViewIfNeeded();
    await p.screenshot({ path: `${out}/thumbs-${lang}-${vp.width}.png`, fullPage: false });
    await ctx.close();
  }
}
await b.close();
