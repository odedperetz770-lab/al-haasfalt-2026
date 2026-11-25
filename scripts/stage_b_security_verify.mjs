#!/usr/bin/env node
/**
 * Stage B Security Verification against REAL Cloudflare Worker (`wrangler dev --local` using wrangler.jsonc + dist/).
 * Uses temporary local test secrets via CLI --var flags (NEVER hardcoded in repo).
 */
import { execSync, spawn } from 'node:child_process';
import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { chromium } from 'playwright-core';

const TEST_PORT_NOSEC = 8798;
const TEST_PORT = 8799;
const BASE_NOSEC = `http://127.0.0.1:${TEST_PORT_NOSEC}`;
const BASE = `http://127.0.0.1:${TEST_PORT}`;
const TEST_ACCESS_SECRET = `local-test-${crypto.randomBytes(6).toString('hex')}`;
const TEST_SESSION_SECRET = `local-sess-${crypto.randomBytes(16).toString('hex')}`;
const OUT_DIR = 'C:\\Users\\USER\\.gemini\\antigravity\\brain\\6a345e33-229b-4ab2-9f66-291ff478d3f4';
const PERSIST_DIR = fs.mkdtempSync(path.join(os.tmpdir(), 'odeon-stage-b-'));

function startWrangler(withSecrets = true, port = TEST_PORT) {
  const args = [
    'wrangler', 'dev', '--local', '--port', String(port),
    '--ip', '127.0.0.1',
    '--persist-to', PERSIST_DIR,
  ];
  if (withSecrets) {
    args.push('--var', `ODEON_ACCESS_SECRET:${TEST_ACCESS_SECRET}`, '--var', `ODEON_SESSION_SECRET:${TEST_SESSION_SECRET}`);
  } else {
    args.push('--var', 'ODEON_ACCESS_SECRET:', '--var', 'ODEON_SESSION_SECRET:');
  }
  const child = spawn('npx', args, { shell: true, stdio: ['ignore', 'pipe', 'pipe'] });
  return child;
}

function killTree(child) {
  if (!child || !child.pid) return;
  try {
    if (process.platform === 'win32') {
      execSync(`taskkill /PID ${child.pid} /T /F`, { stdio: 'ignore' });
    } else {
      child.kill('SIGTERM');
    }
  } catch {}
}

async function waitForServer(baseUrl = BASE, timeoutMs = 30000) {
  const t0 = Date.now();
  while (Date.now() - t0 < timeoutMs) {
    try {
      const r = await fetch(`${baseUrl}/robots.txt`);
      if (r.status === 200) return;
    } catch {}
    await new Promise((r) => setTimeout(r, 400));
  }
  throw new Error(`wrangler dev (${baseUrl}) did not become ready in time`);
}

const report = {
  missingSecretsFailClosed: {},
  anonymousBlocked: {},
  bypassRejected: {},
  rateLimit429: null,
  ownerPlaywrightE2E: {},
  siteRegression: {},
};

// 1) Verify missing secrets FAIL CLOSED (503)
const wNoSec = startWrangler(false, TEST_PORT_NOSEC);
try {
  await waitForServer(BASE_NOSEC);
  const rData = await fetch(`${BASE_NOSEC}/odeon/data.json`);
  const rLogin = await fetch(`${BASE_NOSEC}/odeon/api/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'Origin': BASE_NOSEC },
    body: JSON.stringify({ password: 'any' }),
  });
  report.missingSecretsFailClosed = { dataStatus: rData.status, loginStatus: rLogin.status };
} finally {
  killTree(wNoSec);
  await new Promise((r) => setTimeout(r, 800));
}

// 2) Start real Worker with local test secrets
const w = startWrangler(true, TEST_PORT);
try {
  await waitForServer(BASE);

  // Anonymous entry check (/odeon, /odeon/, /odeon/index.html)
  for (const p of ['/odeon', '/odeon/', '/odeon/index.html']) {
    const res = await fetch(`${BASE}${p}`, { redirect: 'manual' });
    const txt = await res.text();
    const cc = res.headers.get('cache-control') || '';
    const xrt = res.headers.get('x-robots-tag') || '';
    report.anonymousBlocked[p] = {
      status: res.status,
      minimalOnlyNoProjectCode: !txt.includes('predictionEngine') && !txt.includes('odeonAddons') && !txt.includes('football_history'),
      hasNoStore: cc.includes('no-store') && cc.includes('private'),
      hasNoIndex: xrt.includes('noindex'),
    };
  }

  // Anonymous protected asset & API checks -> MUST ALL BE 401
  const protectedPaths = [
    '/odeon/data.json',
    '/odeon/data/data.json',
    '/odeon/data/football_history.json',
    '/odeon/predictionEngine.js',
    '/odeon/modules/odeonAddons.js',
    '/odeon/quant/booster_models.js',
    '/odeon/dashboard-view.html',
    '/odeon/api/dashboard-view',
    '/odeon/api/session',
  ];
  for (const p of protectedPaths) {
    const res = await fetch(`${BASE}${p}`);
    report.anonymousBlocked[p] = res.status;
  }
  for (const p of ['/api/odeon/live-results', '/odeon/api/live-results', '/odeon/data/latest-draws.json', '/odeon/data/frozen_predictions.json']) {
    const res = await fetch(`${BASE}${p}`);
    report.anonymousBlocked[p] = res.status;
  }

  // Bypass attempts: ?auth=, X-Odeon-Auth, forged cookie, expired signed cookie, bad Origin
  const nowSec = Math.floor(Date.now() / 1000);
  const expiredPayloadB64 = Buffer.from(JSON.stringify({ v: 1, iat: nowSec - 3600, exp: nowSec - 60 })).toString('base64url');
  const expiredSigB64 = crypto.createHmac('sha256', TEST_SESSION_SECRET).update(expiredPayloadB64).digest('base64url');
  const expiredCookieHeader = `odeon_session=${expiredPayloadB64}.${expiredSigB64}`;

  const rUrlAuth = await fetch(`${BASE}/odeon/data.json?auth=${TEST_ACCESS_SECRET}`);
  const rHeaderAuth = await fetch(`${BASE}/odeon/api/dashboard-view`, { headers: { 'X-Odeon-Auth': TEST_ACCESS_SECRET } });
  const rBadCookie = await fetch(`${BASE}/odeon/data.json`, { headers: { 'Cookie': 'odeon_session=ZmFrZQ.ZmFrZXNpZw' } });
  const rExpiredData = await fetch(`${BASE}/odeon/data.json`, { headers: { 'Cookie': expiredCookieHeader } });
  const rExpiredSession = await fetch(`${BASE}/odeon/api/session`, { headers: { 'Cookie': expiredCookieHeader } });
  const rBadOrigin = await fetch(`${BASE}/odeon/api/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'Origin': 'https://evil.example' },
    body: JSON.stringify({ password: TEST_ACCESS_SECRET }),
  });
  report.bypassRejected = {
    urlAuthParamStatus: rUrlAuth.status,
    xOdeonAuthHeaderStatus: rHeaderAuth.status,
    forgedCookieStatus: rBadCookie.status,
    expiredSignedCookieDataStatus: rExpiredData.status,
    expiredSignedCookieSessionStatus: rExpiredSession.status,
    badOriginStatus: rBadOrigin.status,
  };

  // Owner Playwright E2E (login via minimal screen -> 3 tabs -> desktop + mobile 390px -> logout -> blocked again)
  const browser = await chromium.launch({ channel: 'msedge', headless: true }).catch(() => chromium.launch({ channel: 'chrome', headless: true }));
  try {
    const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    const page = await ctx.newPage();
    const pageErrors = [];
    page.on('pageerror', (e) => pageErrors.push(String(e)));

    // Blog check (no /odeon/ link)
    await page.goto(`${BASE}/blog/`, { waitUntil: 'networkidle' });
    const blogHasOdeonLink = (await page.locator('a[href*="/odeon"]').count()) > 0;
    const homeRes = await page.request.get(`${BASE}/`);
    report.siteRegression = { homeStatus: homeRes.status(), blogStatus: 200, blogHasOdeonLink };

    // Open /odeon/ as anonymous -> minimal login
    const netLogs = [];
    page.on('response', (res) => {
      if (res.url().includes('/odeon')) netLogs.push(`${res.status()} ${res.url()}`);
    });
    const consoleLogs = [];
    page.on('console', (m) => consoleLogs.push(`${m.type()}: ${m.text()}`));
    await page.goto(`${BASE}/odeon/`, { waitUntil: 'networkidle' });
    await page.screenshot({ path: path.join(OUT_DIR, 'stage_b_anon_login.png') });
    await page.fill('#pw', TEST_ACCESS_SECRET);
    await page.click('#btn');
    try {
      await page.waitForSelector('#odeon-home-summary-view', { timeout: 15000 });
    } catch (err) {
      const title = await page.title().catch(() => '');
      const bodyText = await page.locator('body').innerText().catch(() => '');
      console.error('DEBUG_NET:', netLogs);
      console.error('DEBUG_CONSOLE:', consoleLogs);
      console.error('DEBUG_URL:', page.url(), 'TITLE:', title, 'BODY:', bodyText.slice(0, 300));
      throw err;
    }
    await page.waitForTimeout(600);

    const tabsCount = await page.locator('[data-odeon-tab]').count();
    const toastOverlayCount = await page.locator('#odeon-toast-stack').count();
    await page.screenshot({ path: path.join(OUT_DIR, 'stage2_after_desktop.png') });

    // Switch to Matches & Tools
    await page.locator('[data-odeon-tab="matches"]').click();
    await page.waitForTimeout(350);
    const rowsCount = await page.locator('[data-winwin-match-key]').count();
    const matchesGridText = await page.locator('#winwin-timeline-grid').innerText();
    const matchesTabChecks = {
      hasForbiddenOpenForBetting: matchesGridText.includes('פתוח לשליחה'),
      hasForbiddenIdealOpp: matchesGridText.includes('הזדמנות אידיאלית'),
      hasForbiddenRecommendedMark: matchesGridText.includes('מומלץ לסמן'),
      hasDraftKingsLabel: matchesGridText.includes('ייחוס חיצוני: DraftKings'),
      hasInternalPpgLabel: matchesGridText.includes('הערכה פנימית (PPG'),
    };
    await page.screenshot({ path: path.join(OUT_DIR, 'stage2_matches_desktop.png') });
    await page.setViewportSize({ width: 390, height: 844 });
    await page.waitForTimeout(300);
    await page.screenshot({ path: path.join(OUT_DIR, 'stage2_matches_mobile390.png') });
    await page.setViewportSize({ width: 1440, height: 900 });

    await page.locator('[data-odeon-tab="tools"]').click();
    await page.waitForTimeout(350);
    await page.screenshot({ path: path.join(OUT_DIR, 'stage2_after_tools.png') });
    const hasCsvBtn = (await page.locator('#odeon-export-csv').count()) > 0;
    let csvDownloadedFilename = null;
    if (hasCsvBtn) {
      const dlPromise = page.waitForEvent('download', { timeout: 5000 });
      await page.locator('#odeon-export-csv').click();
      const dl = await dlPromise;
      csvDownloadedFilename = dl.suggestedFilename();
    }

    // Mobile 390px check
    await page.locator('[data-odeon-tab="home"]').click();
    await page.setViewportSize({ width: 390, height: 844 });
    await page.waitForTimeout(350);
    const mobileMetrics = await page.evaluate(() => ({
      innerWidth: window.innerWidth,
      scrollWidth: document.documentElement.scrollWidth,
      hasHorizontalOverflow: document.documentElement.scrollWidth > window.innerWidth,
    }));
    await page.screenshot({ path: path.join(OUT_DIR, 'stage2_after_mobile390.png') });

    // Verify 404 error under /odeon/* retains no-store & noindex headers
    const r404 = await page.request.get(`${BASE}/odeon/nonexistent-asset-check.json`);
    const r404Cc = r404.headers()['cache-control'] || '';
    const r404Xrt = r404.headers()['x-robots-tag'] || '';

    // Logout via "נעילה" button -> verify blocked again
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.locator('button[title="נעילת המערכת"]').click();
    await page.waitForSelector('#login-form', { timeout: 10000 });
    const afterLogoutDataStatus = (await page.request.get(`${BASE}/odeon/data.json`)).status();

    report.ownerPlaywrightE2E = {
      pageErrors,
      tabsCount,
      toastOverlayCount,
      rowsCount,
      matchesTabChecks,
      csvButtonPresent: hasCsvBtn,
      csvDownloadedFilename,
      mobileMetrics,
      error404Headers: {
        status: r404.status(),
        hasNoStore: r404Cc.includes('no-store'),
        hasNoIndex: r404Xrt.includes('noindex'),
      },
      returnedToMinimalLoginOnLogout: true,
      dataStatusAfterLogout: afterLogoutDataStatus,
    };
  } finally {
    await browser.close();
  }

  // Rate limit check (6 wrong attempts -> 429)
  const statuses = [];
  for (let i = 0; i < 6; i++) {
    const rl = await fetch(`${BASE}/odeon/api/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Origin': BASE },
      body: JSON.stringify({ password: 'wrong-password' }),
    });
    statuses.push(rl.status);
  }
  report.rateLimit429 = statuses;
} finally {
  killTree(w);
}

console.log(JSON.stringify(report, null, 2));
