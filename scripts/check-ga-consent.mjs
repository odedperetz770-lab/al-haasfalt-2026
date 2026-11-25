// Stage 6 (command 12.11): does analytics fire before cookie consent? Run against any base URL.
// Per page: requests to analytics hosts before any click, the banner's visibility, then after "accept".
// Usage: node scripts/check-ga-consent.mjs <base> <path>...
import { chromium } from 'playwright-core';
const [base, ...paths] = process.argv.slice(2);
const HOSTS = /google-analytics\.com|googletagmanager\.com|analytics\.google\.com|facebook\.net|connect\.facebook|clarity\.ms|hotjar|cloudflareinsights\.com|doubleclick/;
const browser = await chromium.launch({ channel: 'chrome' });
const out = {};
for (const p of paths) {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 } });
  const page = await ctx.newPage();
  const before = [], after = [];
  let phase = before;
  page.on('request', (r) => { if (HOSTS.test(r.url())) phase.push(r.url().replace(/\?.*$/, '').slice(0, 90) + (/[?&]en=([^&]+)/.exec(r.url())?.[0] || '')); });
  await page.goto(base + p, { waitUntil: 'networkidle' }).catch(() => {});
  await page.waitForTimeout(2500);
  const banner = await page.locator('#cookie-consent-banner').isVisible().catch(() => false);
  const buttons = await page.locator('#cookie-consent-banner button').allInnerTexts().catch(() => []);
  const consentState = await page.evaluate(() => { try { return JSON.stringify(window.dataLayer?.filter((d) => d && d[0] === 'consent').map((d) => [d[1], d[2]]) ?? null); } catch { return 'n/a'; } });
  const gaId = await page.evaluate(() => [...document.scripts].map((s) => s.src).find((s) => /gtag\/js/.test(s)) || null);
  phase = after;
  const accept = page.locator('#cookie-consent-banner button').filter({ hasText: /מסכים|אישור|מאשר|קבל|Accept/ }).first();
  let clicked = false;
  if (await accept.isVisible().catch(() => false)) { await accept.click(); clicked = true; await page.waitForTimeout(3000); }
  out[p] = { banner, buttons, gaScript: gaId, consentState, beforeConsent: [...new Set(before)], clickedAccept: clicked, afterAccept: [...new Set(after)] };
  await ctx.close();
}
await browser.close();
console.log(JSON.stringify(out, null, 1));
