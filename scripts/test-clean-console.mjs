import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { chromium } from 'playwright-core';

const ARTIFACT_DIR = 'C:/Users/USER/.gemini/antigravity/brain/6a345e33-229b-4ab2-9f66-291ff478d3f4';

const server = http.createServer((req, res) => {
  let reqPath = req.url.split('?')[0];
  if (reqPath === '/' || reqPath === '/odeon' || reqPath === '/odeon/' || reqPath === '/odeon/index.html') {
    const file = path.join(process.cwd(), 'public', 'odeon', 'index.html');
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
    res.end(fs.readFileSync(file));
    return;
  }
  if (reqPath === '/odeon/api/dashboard-view') {
    const authHeader = req.headers['x-odeon-auth'];
    if (authHeader === '121213' || authHeader === 'Oded2027') {
      const viewPath = path.join(process.cwd(), 'public', 'odeon', 'dashboard-view.html');
      res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
      res.end(fs.readFileSync(viewPath));
      return;
    }
    res.writeHead(401, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ error: 'Unauthorized' }));
    return;
  }
  let filePath = path.join(process.cwd(), 'public', reqPath.replace(/^\//, ''));
  if (!fs.existsSync(filePath) || !fs.statSync(filePath).isFile()) {
    filePath = path.join(process.cwd(), 'public', 'odeon', reqPath.replace(/^\/odeon\//, '').replace(/^\//, ''));
  }
  if (fs.existsSync(filePath) && fs.statSync(filePath).isFile()) {
    const ext = path.extname(filePath);
    const contentType = ext === '.js' ? 'application/javascript; charset=utf-8' :
                        ext === '.json' ? 'application/json; charset=utf-8' :
                        ext === '.html' ? 'text/html; charset=utf-8' : 'text/plain';
    res.writeHead(200, { 'Content-Type': contentType });
    res.end(fs.readFileSync(filePath));
    return;
  }
  console.log('404 request:', reqPath);
  res.writeHead(404);
  res.end('Not found: ' + reqPath);
});

server.listen(4210, async () => {
  console.log('Test server running at http://localhost:4210');
  let browser;
  try {
    browser = await chromium.launch({ channel: 'msedge', headless: true });
    const page = await browser.newPage({ viewport: { width: 1440, height: 1180 } });

    const consoleLogs = [];
    const consoleWarns = [];
    const consoleErrors = [];
    const pageErrors = [];

    page.on('console', msg => {
      const type = msg.type();
      const text = msg.text();
      consoleLogs.push({ type, text });
      if (type === 'warn') {
        consoleWarns.push(text);
        console.log(`[BROWSER WARN] ${text}`);
      } else if (type === 'error') {
        consoleErrors.push(text);
        console.log(`[BROWSER ERROR] ${text}`);
      } else {
        console.log(`[BROWSER LOG] ${text}`);
      }
    });

    page.on('pageerror', err => {
      pageErrors.push(err.message);
      console.log(`[PAGE ERROR] ${err.message}`);
    });

    console.log('1. Navigating to page...');
    await page.goto('http://localhost:4210/', { waitUntil: 'networkidle' });
    await page.waitForTimeout(500);

    console.log('2. Entering password 121213...');
    await page.fill('#odeon-password-input', '121213');
    await page.click('#odeon-auth-submit-btn');
    await page.waitForTimeout(1800);

    // Evaluate dashboard state
    const evalData = await page.evaluate(() => {
      const gate = document.getElementById('odeon-auth-gate');
      const root = document.getElementById('odeon-app-root');
      const heroCards = Array.from(document.querySelectorAll('.hero-prediction-card .predicted-card')).map(e => e.innerText.trim());
      const backupCards = Array.from(document.querySelectorAll('.hero-prediction-card .backup-row strong')).map(e => e.innerText.trim());
      const confidence = Array.from(document.querySelectorAll('.hero-prediction-card .confidence-val strong')).map(e => e.innerText.trim());

      const analysis = typeof calculateEnsembleModel === 'function' ? calculateEnsembleModel() : null;
      const topTimeline = document.getElementById('top-daily-timeline-section');
      const heroSec = document.getElementById('hero-prediction-section');
      const pnlRow = document.getElementById('timeline-daily-pnl-row');
      const freezeBtn = document.getElementById('btn-lock-forward-test');
      const lastUpdatedText = document.getElementById('header-last-updated')?.textContent.trim();
      const drawBoxes = Array.from(document.querySelectorAll('#timeline-slots-grid .draw-box')).map(box => ({
        title: box.querySelector('.draw-title')?.textContent.trim(),
        text: box.innerText.replace(/\s+/g, ' ').trim()
      }));

      return {
        hasVerifiedRealDays: typeof window.VERIFIED_REAL_DAYS !== 'undefined',
        hasFeedPayload: !!window.LIVE_FEED_PAYLOAD,
        lastUpdatedText,
        isGateHidden: gate?.style.display === 'none' || gate?.style.opacity === '0',
        rootChildren: root?.children.length,
        topTimelineVisible: topTimeline ? topTimeline.offsetParent !== null : false,
        timelineAboveHero: (topTimeline && heroSec) ? (topTimeline.getBoundingClientRect().top < heroSec.getBoundingClientRect().top) : false,
        drawBoxesCount: drawBoxes.length,
        drawBoxes,
        pnlRowText: pnlRow ? pnlRow.innerText.replace(/\s+/g, ' ').trim() : '',
        freezeBtnText: freezeBtn ? freezeBtn.innerText.replace(/\s+/g, ' ').trim() : '',
        heroCards,
        backupCards,
        confidence,
        suitsDataCount: analysis?.suitsData?.length,
        hasQuantBooster: analysis?.suitsData?.some(s => s.quantBooster),
        hasTournament: !!analysis?.tournamentSummary,
        tickets: {
          t5: analysis?.ticket5Ils,
          t10: analysis?.ticket10Ils
        }
      };
    });

    console.log('\n--- EVALUATION DATA ---');
    console.log('VERIFIED_REAL_DAYS deleted:', !evalData.hasVerifiedRealDays);
    console.log('Live Feed Payload loaded:', evalData.hasFeedPayload);
    console.log('Header Last Updated (Israel Time):', evalData.lastUpdatedText);
    console.log('Top Timeline Visible:', evalData.topTimelineVisible);
    console.log('Timeline Above Hero Prediction Section:', evalData.timelineAboveHero);
    console.log('Draw Boxes Count:', evalData.drawBoxesCount);
    evalData.drawBoxes.forEach((b, i) => console.log(`  Slot ${i + 1} (${b.title}): ${b.text}`));
    console.log('Daily P&L Row:', evalData.pnlRowText);
    console.log('Freeze Button Text:', evalData.freezeBtnText);
    console.log('Hero Predicted Cards:', evalData.heroCards);
    console.log('Backup Cards (Top-2):', evalData.backupCards);

    // Screenshot Stage 1: Header & Real Feed Data (#53877-#53883, Israel time, cross-verified sources)
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.waitForTimeout(300);
    await page.screenshot({ path: `${ARTIFACT_DIR}/stage1_real_feed_verified.png`, clip: { x: 0, y: 0, width: 1440, height: 680 } });

    // Screenshot Stage 2: Top Timeline Display (#53877 to #53883, "אין חיזוי מוקפא", "ההגרלה הבאה", "טרם הוגרלה", Hero prediction + "הקפא וחתום" below)
    await page.screenshot({ path: `${ARTIFACT_DIR}/stage2_top_timeline_display.png`, clip: { x: 0, y: 70, width: 1440, height: 1050 } });

    // Screenshot Stage 3: Per-draw 5 ₪ & 10 ₪ winnings + Separate Daily Summary for 5 ₪ and 10 ₪ (Cost, Winnings, Net)
    const pnlBox = await page.locator('#top-daily-timeline-section').boundingBox();
    if (pnlBox) {
      await page.screenshot({
        path: `${ARTIFACT_DIR}/stage3_daily_profit_5_and_10_nis.png`,
        clip: { x: Math.max(0, pnlBox.x - 10), y: Math.max(0, pnlBox.y - 10), width: Math.min(1440, pnlBox.width + 20), height: Math.min(1180, pnlBox.height + 20) }
      });
    }

    // Screenshot Stage 4: Full Dashboard + Clean Console / QuantBooster & Tournament Optimizer active without fallback warnings
    await page.screenshot({ path: `${ARTIFACT_DIR}/stage4_clean_console_and_prediction.png`, fullPage: false });

    // VERIFICATION CHECKS
    if (evalData.hasVerifiedRealDays) {
      throw new Error('FAIL: VERIFIED_REAL_DAYS still exists on window!');
    }
    if (!evalData.lastUpdatedText || !evalData.lastUpdatedText.includes('שעון ישראל')) {
      throw new Error(`FAIL: Header last updated not in Israel time: ${evalData.lastUpdatedText}`);
    }
    const titlesJoined = evalData.drawBoxes.map(d => d.title).join(' ');
    if (!titlesJoined.includes('#53877') || !titlesJoined.includes('#53882') || !titlesJoined.includes('#53883')) {
      throw new Error(`FAIL: Timeline draw numbers do not match #53877..#53883: ${titlesJoined}`);
    }
    const allSlotsText = evalData.drawBoxes.map(d => d.text).join(' ');
    if (!allSlotsText.includes('אין חיזוי מוקפא') || !allSlotsText.includes('ההגרלה הבאה') || !allSlotsText.includes('טרם הוגרלה')) {
      throw new Error(`FAIL: Missing required labels in timeline slots: ${allSlotsText}`);
    }
    if (!evalData.pnlRowText.includes('סיכום יומי כרטיס 5 ₪') || !evalData.pnlRowText.includes('סיכום יומי כרטיס 10 ₪')) {
      throw new Error(`FAIL: Daily P&L summary missing 5 NIS / 10 NIS breakdown: ${evalData.pnlRowText}`);
    }

    const mapErrors = consoleWarns.concat(consoleErrors).filter(t => t.includes("reading 'map'") || t.includes("Cannot read properties of undefined"));
    const quantBoosterFallbacks = consoleWarns.filter(t => t.includes('[QuantBooster Hook] Non-destructive fallback'));
    const tournamentFallbacks = consoleWarns.filter(t => t.includes('[Tournament Optimizer Hook] Non-destructive fallback'));

    if (mapErrors.length > 0 || quantBoosterFallbacks.length > 0 || tournamentFallbacks.length > 0 || pageErrors.length > 0) {
      throw new Error(`FAIL: Console warnings/errors detected: ${JSON.stringify({ mapErrors, quantBoosterFallbacks, tournamentFallbacks, pageErrors })}`);
    }

    console.log('\n🎉 ALL 4 STAGES VERIFIED AND SCREENSHOTS CAPTURED SUCCESSFULLY!');
  } catch (err) {
    console.error('TEST FAILED:', err);
    process.exitCode = 1;
  } finally {
    if (browser) await browser.close();
    server.close();
  }
});
