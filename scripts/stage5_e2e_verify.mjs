#!/usr/bin/env node
/**
 * Stage 5 E2E Verification (Desktop 1440x900 + Mobile 390x844 + Edge Cases)
 * Runs against built `dist/` via local static HTTP server + Playwright.
 */
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { chromium } from 'playwright-core';

const DIST_DIR = path.resolve('dist');
const OUT_DIR = 'C:\\Users\\USER\\.gemini\\antigravity\\brain\\6a345e33-229b-4ab2-9f66-291ff478d3f4';
const MIMES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
};

const server = http.createServer((req, res) => {
  let u = decodeURIComponent(req.url.split('?')[0]);
  if (u.endsWith('/')) u += 'index.html';
  const fp = path.join(DIST_DIR, u);
  if (!fs.existsSync(fp)) {
    res.writeHead(404);
    return res.end('404');
  }
  res.writeHead(200, { 'Content-Type': MIMES[path.extname(fp)] || 'application/octet-stream' });
  fs.createReadStream(fp).pipe(res);
});

await new Promise((r) => server.listen(43311, r));
const baseUrl = 'http://localhost:43311';
const browser = await chromium.launch({ channel: 'msedge', headless: true }).catch(() => chromium.launch({ channel: 'chrome', headless: true }));

const results = {
  desktop: {},
  mobile390: {},
  edgeCases: {},
  pageErrors: [],
};

try {
  const dashHtml = fs.readFileSync(path.join(DIST_DIR, 'odeon', 'dashboard-view.html'), 'utf8');
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  await ctx.addInitScript(() => {
    sessionStorage.setItem('odeon_auth', 'true');
    sessionStorage.setItem('odeon_auth_token', 'test-local');
  });
  await ctx.route('**/odeon/api/dashboard-view*', async (route) => {
    await route.fulfill({ status: 200, contentType: 'text/html; charset=utf-8', body: dashHtml });
  });
  const page = await ctx.newPage();
  page.on('pageerror', (e) => results.pageErrors.push(String(e)));

  await page.goto(`${baseUrl}/odeon/index.html`, { waitUntil: 'networkidle' });
  await page.waitForSelector('#odeon-btn-bankroll', { timeout: 10000 });
  await page.waitForTimeout(800);

  const bodyText = await page.locator('body').innerText();
  results.desktop.hasWinnerResearchTitle = bodyText.includes('WINNER RESEARCH');
  results.desktop.hasAwaitingWinnerLabel = bodyText.includes('ממתינה למקור');
  results.desktop.noHiddenSkipCollapse = (await page.locator('details.tier-skip-collapse').count()) === 0;
  results.desktop.matchRowsCount = await page.locator('[data-winwin-match-key]').count();

  // Test Focus Mode does NOT hide rows
  const focusBtn = page.locator('#odeon-btn-focus');
  if (await focusBtn.count()) {
    await focusBtn.click();
    await page.waitForTimeout(250);
    const hiddenCount = await page.evaluate(() => {
      const rows = Array.from(document.querySelectorAll('[data-winwin-match-key]'));
      return rows.filter((r) => getComputedStyle(r).display === 'none').length;
    });
    results.desktop.focusModeHiddenRows = hiddenCount;
    await focusBtn.click(); // restore
    await page.waitForTimeout(200);
  }

  // Test Bankroll Drawer
  await page.locator('#odeon-btn-bankroll').click();
  await page.waitForTimeout(200);
  const brText = await page.locator('#odeon-bankroll-sidebar').innerText();
  results.desktop.bankrollHasResearchSim = brText.includes('הדמיית מחקר');
  await page.locator('#odeon-bankroll-close').click();

  // Test Bet History Drawer
  await page.locator('#odeon-btn-history').click();
  await page.waitForTimeout(200);
  const bhText = await page.locator('#odeon-bethistory-sidebar').innerText();
  results.desktop.betHistoryHasLocalLabel = bhText.includes('יומן משתמש מקומי');
  await page.locator('#odeon-bh-close').click();

  // Test Daily Report & REAL CSV file download
  results.desktop.heatmapBtnPresent = (await page.locator('#odeon-btn-heatmap').count()) > 0;
  const csvBtn = page.locator('#odeon-export-csv');
  results.desktop.dailyReportHasCsvBtn = (await csvBtn.count()) > 0;
  if (results.desktop.dailyReportHasCsvBtn) {
    const [download] = await Promise.all([
      page.waitForEvent('download'),
      csvBtn.click(),
    ]);
    const dlPath = await download.path();
    const csvText = fs.readFileSync(dlPath, 'utf8').replace(/^\uFEFF/, '');
    const csvLines = csvText.trim().split('\n');
    results.desktop.csvDownload = {
      filename: download.suggestedFilename(),
      rowsCount: Math.max(0, csvLines.length - 1),
      header: csvLines[0],
      sampleRow: csvLines[1] || null,
    };
  }

  // Usability metrics: compact card heights, scrollHeight, no tall empty gaps
  const usability = await page.evaluate(() => {
    const rows = Array.from(document.querySelectorAll('[data-winwin-match-key]'));
    const heights = rows.map((r) => r.getBoundingClientRect().height).filter((h) => h > 0);
    const avgH = heights.length ? Math.round(heights.reduce((a, b) => a + b, 0) / heights.length) : 0;
    const maxH = heights.length ? Math.round(Math.max(...heights)) : 0;
    return {
      totalScrollHeightPx: document.documentElement.scrollHeight,
      avgMatchRowHeightPx: avgH,
      maxMatchRowHeightPx: maxH,
      highlightedTiersCount: document.querySelectorAll('.tier-sniper, .tier-recommended').length,
      totalBadgesCount: document.querySelectorAll('.tier-badge').length,
    };
  });
  results.desktop.usability = usability;

  // Scroll to match cards grid and capture compact cards screenshot too
  await page.locator('#winwin-timeline-grid').scrollIntoViewIfNeeded();
  await page.waitForTimeout(300);
  await page.screenshot({ path: path.join(OUT_DIR, 'stage5_desktop_cards_after.png'), fullPage: false });
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.waitForTimeout(200);

  // Test Live Intelligence panel
  await page.locator('#odeon-live-intel-toggle').click();
  await page.waitForTimeout(200);
  const liText = await page.locator('#odeon-live-intel-panel').innerText();
  results.desktop.liveIntelHasTransparency = liText.includes('שקיפות מקורות') && liText.includes('ממתינה למקור');
  await page.locator('#odeon-live-intel-toggle').click();

  await page.screenshot({ path: path.join(OUT_DIR, 'stage5_desktop_after.png'), fullPage: false });

  // Mobile 390x844 check
  await page.setViewportSize({ width: 390, height: 844 });
  await page.waitForTimeout(500);
  const mobileMetrics = await page.evaluate(() => ({
    innerWidth: window.innerWidth,
    scrollWidth: document.documentElement.scrollWidth,
  }));
  results.mobile390 = {
    ...mobileMetrics,
    noHorizontalOverflow: mobileMetrics.scrollWidth <= mobileMetrics.innerWidth + 2,
  };
  await page.screenshot({ path: path.join(OUT_DIR, 'stage5_mobile390_after.png'), fullPage: false });

  // Edge Case A: Stale data + live/post/postponed + midnight kickoff (isolated via page.route)
  const edgeCtx = await browser.newContext({ viewport: { width: 1280, height: 800 } });
  await edgeCtx.addInitScript(() => {
    sessionStorage.setItem('odeon_auth', 'true');
    sessionStorage.setItem('odeon_auth_token', 'test-local');
  });
  await edgeCtx.route('**/odeon/api/dashboard-view*', async (route) => {
    await route.fulfill({ status: 200, contentType: 'text/html; charset=utf-8', body: dashHtml });
  });
  const edgePage = await edgeCtx.newPage();
  const edgeErrors = [];
  edgePage.on('pageerror', (e) => edgeErrors.push(String(e)));

  const staleIso = new Date(Date.now() - 8 * 3600 * 1000).toISOString();
  await edgePage.route('**/odeon/data.json*', async (route) => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        system: 'THE ODEON // WINNER RESEARCH',
        version: '12.2',
        isStale: true,
        generated_at_israel: '15/11/2026 22:00:00',
        generated_at_iso: staleIso,
        liveIntelligence: [{ severity: 'high', matchName: 'Team A - Team B', message: 'שינוי יחסים לבדיקה', changesDecision: true }],
        slates: [{
          slateId: '#W999',
          slateNumber: 999,
          date: '16/11/2026',
          time: '00:05',
          status: 'ACTIVE',
          matches: [
            { eventId: 'e1', league: 'eng.1', homeTeam: 'Team A', awayTeam: 'Team B', state: 'in', completed: false, actualScore: '1:0', dateKey: '16/11/2026', timeIl: '23:55', startTime: new Date().toISOString(), odds: { provider: 'DraftKings', isObservedMarketOdds: true, homeOdds: 1.8, drawOdds: 3.4, awayOdds: 4.5 } },
            { eventId: 'e2', league: 'esp.1', homeTeam: 'Team C', awayTeam: 'Team D', state: 'post', completed: true, actualScore: '2:1', actualOutcome: '1', dateKey: '16/11/2026', timeIl: '00:05', startTime: staleIso, odds: { provider: 'Model PPG Estimate', isObservedMarketOdds: false, homeOdds: 2.0, drawOdds: 3.3, awayOdds: 3.6 } },
            { eventId: 'e3', league: 'ita.1', homeTeam: 'Team E', awayTeam: 'Team F', state: 'pre', statusName: 'STATUS_POSTPONED', completed: false, dateKey: '16/11/2026', timeIl: '00:15', startTime: new Date(Date.now() + 3600000).toISOString(), odds: { provider: 'Model PPG Estimate', isObservedMarketOdds: false, homeOdds: 2.1, drawOdds: 3.2, awayOdds: 3.4 } },
          ],
        }],
        matches: [
          { eventId: 'e1', league: 'eng.1', homeTeam: 'Team A', awayTeam: 'Team B', state: 'in', completed: false, actualScore: '1:0', dateKey: '16/11/2026', timeIl: '23:55', startTime: new Date().toISOString(), odds: { provider: 'DraftKings', isObservedMarketOdds: true, homeOdds: 1.8, drawOdds: 3.4, awayOdds: 4.5 } },
          { eventId: 'e2', league: 'esp.1', homeTeam: 'Team C', awayTeam: 'Team D', state: 'post', completed: true, actualScore: '2:1', actualOutcome: '1', dateKey: '16/11/2026', timeIl: '00:05', startTime: staleIso, odds: { provider: 'Model PPG Estimate', isObservedMarketOdds: false, homeOdds: 2.0, drawOdds: 3.3, awayOdds: 3.6 } },
          { eventId: 'e3', league: 'ita.1', homeTeam: 'Team E', awayTeam: 'Team F', state: 'pre', statusName: 'STATUS_POSTPONED', completed: false, dateKey: '16/11/2026', timeIl: '00:15', startTime: new Date(Date.now() + 3600000).toISOString(), odds: { provider: 'Model PPG Estimate', isObservedMarketOdds: false, homeOdds: 2.1, drawOdds: 3.2, awayOdds: 3.4 } },
        ],
        total_matches: 3,
      }),
    });
  });
  await edgePage.goto(`${baseUrl}/odeon/index.html`, { waitUntil: 'networkidle' });
  await edgePage.waitForSelector('#odeon-live-intel-toggle', { timeout: 10000 });
  const edgeText = await edgePage.locator('#odeon-live-intel-toggle').innerText();
  results.edgeCases.staleBannerShown = edgeText.includes('נתון ישן');
  results.edgeCases.edgeScenarioErrors = edgeErrors.length;
  await edgeCtx.close();

  // Edge Case B: Empty matches (no matches)
  const emptyCtx = await browser.newContext();
  await emptyCtx.addInitScript(() => { sessionStorage.setItem('odeon_auth', 'true'); sessionStorage.setItem('odeon_auth_token', 'test-local'); });
  await emptyCtx.route('**/odeon/api/dashboard-view*', async (r) => r.fulfill({ status: 200, contentType: 'text/html; charset=utf-8', body: dashHtml }));
  const emptyPage = await emptyCtx.newPage();
  const emptyErrors = [];
  emptyPage.on('pageerror', (e) => emptyErrors.push(String(e)));
  await emptyPage.route('**/odeon/data.json*', async (route) => {
    await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ system: 'THE ODEON // WINNER RESEARCH', slates: [], matches: [], total_matches: 0 }) });
  });
  await emptyPage.goto(`${baseUrl}/odeon/index.html`, { waitUntil: 'networkidle' });
  await emptyPage.waitForTimeout(500);
  results.edgeCases.emptyMatchesErrors = emptyErrors.length;
  await emptyCtx.close();

  // Edge Case C: Source failure (HTTP 500 on data.json)
  const failCtx = await browser.newContext();
  await failCtx.addInitScript(() => { sessionStorage.setItem('odeon_auth', 'true'); sessionStorage.setItem('odeon_auth_token', 'test-local'); });
  await failCtx.route('**/odeon/api/dashboard-view*', async (r) => r.fulfill({ status: 200, contentType: 'text/html; charset=utf-8', body: dashHtml }));
  const failPage = await failCtx.newPage();
  const failErrors = [];
  failPage.on('pageerror', (e) => failErrors.push(String(e)));
  await failPage.route('**/odeon/data.json*', async (route) => {
    await route.fulfill({ status: 500, body: 'Server Error' });
  });
  await failPage.goto(`${baseUrl}/odeon/index.html`, { waitUntil: 'networkidle' });
  await failPage.waitForTimeout(500);
  results.edgeCases.sourceFail500Errors = failErrors.length;
  await failCtx.close();

  // Check site regression: blog page & main home page in dist/
  const siteCtx = await browser.newContext();
  const sitePage = await siteCtx.newPage();
  const resHome = await sitePage.goto(`${baseUrl}/index.html`, { waitUntil: 'domcontentloaded' });
  const resBlog = await sitePage.goto(`${baseUrl}/blog/index.html`, { waitUntil: 'domcontentloaded' });
  results.edgeCases.siteHomeStatus = resHome?.status();
  results.edgeCases.siteBlogStatus = resBlog?.status();
  await siteCtx.close();
} finally {
  await browser.close();
  server.close();
}

console.log(JSON.stringify(results, null, 2));
