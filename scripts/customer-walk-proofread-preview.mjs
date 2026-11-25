import path from 'node:path';
import { chromium } from 'playwright-core';
// Proofreading preview after "בדיקת הטקסט" (local worker with DOC_AI_FIXTURE=1; no payment).
// Usage: node scripts/customer-walk-proofread-preview.mjs <base-url> <out-dir>
const base = (process.argv[2] || 'http://localhost:8799').replace(/\/$/, '');
const out = path.resolve(process.argv[3] || 'docs/design/stage4-followups-2026-11-13/after');
const b = await chromium.launch({ channel: 'chrome', headless: true });
for (const width of [390, 1280]) {
  const ctx = await b.newContext({ viewport: { width, height: width < 768 ? 844 : 900 }, locale: 'he-IL', isMobile: width < 768, hasTouch: width < 768 });
  const p = await ctx.newPage();
  const errors = []; p.on('pageerror', (e) => errors.push(e.message));
  await p.goto(`${base}/documents/proofreading/`, { waitUntil: 'networkidle' });
  const c = p.locator('#cookie-consent-dismiss'); if (await c.isVisible().catch(() => false)) await c.click();
  await p.fill('#pr-text', 'שלום רב , אני רוצה להודות לך ממש על העזרה  בגלל שזה היה חשוב לי מאוד. נשמח להמשיך לעבוד איתך גם בשנה הבאה. להיתראות');
  await p.fill('#ag-contactName', 'בדיקה מקומית');
  await p.fill('#ag-contactPhone', '0501234567');
  await p.fill('#ag-contactEmail', 'qa-local@example.com');
  await p.locator('#ag-privacy').check();
  await p.locator('#ag-submit').click();
  await p.waitForFunction(() => document.querySelector('#ag-preview')?.innerHTML.includes('pr-diff') || !document.getElementById('ag-status')?.classList.contains('hidden'), null, { timeout: 30000 }).catch(() => {});
  await p.waitForTimeout(800);
  const info = await p.evaluate(() => ({ status: document.getElementById('ag-status')?.textContent, dels: document.querySelectorAll('#ag-preview .pr-diff del').length, ins: document.querySelectorAll('#ag-preview .pr-diff ins').length, text: document.getElementById('ag-preview')?.innerText.slice(0, 400) }));
  await p.locator('#ag-preview').scrollIntoViewIfNeeded();
  await p.screenshot({ path: path.join(out, `proofread-after-check-${width}.png`) });
  await p.locator('[data-open-doc-preview="doc-agreement-proofread"]').click();
  await p.waitForTimeout(800);
  const modal = await p.evaluate(() => ({ dels: [...document.querySelectorAll('del')].filter((e) => e.offsetParent && !e.closest('#ag-preview')).length }));
  await p.screenshot({ path: path.join(out, `proofread-preview-modal-${width}.png`) });
  console.log(width, JSON.stringify({ errors, ...info, modalDels: modal.dels }));
  await ctx.close();
}
await b.close();
