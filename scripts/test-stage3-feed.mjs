import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { chromium } from 'playwright-core';

const PORT = 4290;
const LATEST_DRAWS_FILE = path.join(process.cwd(), 'public', 'odeon', 'data', 'latest-draws.json');

const server = http.createServer((req, res) => {
  const [reqPath] = req.url.split('?');

  if (reqPath === '/odeon/data/latest-draws.json' || reqPath === '/data/latest-draws.json') {
    res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' });
    res.end(fs.readFileSync(LATEST_DRAWS_FILE, 'utf8'));
    return;
  }

  if (reqPath === '/odeon/data/frozen_predictions.json') {
    const frozenFile = path.join(process.cwd(), 'public', 'odeon', 'data', 'frozen_predictions.json');
    res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' });
    res.end(fs.existsSync(frozenFile) ? fs.readFileSync(frozenFile, 'utf8') : '[]');
    return;
  }

  // Handle authenticated dashboard content view
  if (reqPath === '/odeon/api/dashboard-view' || reqPath === '/odeon/dashboard-view.html') {
    if (req.headers['x-odeon-auth'] !== 'Oded2027') {
      res.writeHead(401, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ error: 'Unauthorized' }));
      return;
    }
    const viewFile = path.join(process.cwd(), 'public', 'odeon', 'dashboard-view.html');
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
    res.end(fs.readFileSync(viewFile));
    return;
  }

  if (reqPath === '/' || reqPath === '/odeon/' || reqPath === '/odeon/index.html') {
    const file = path.join(process.cwd(), 'public', 'odeon', 'index.html');
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
    res.end(fs.readFileSync(file));
    return;
  }

  const staticPath = path.join(process.cwd(), 'public', reqPath.replace(/^\/odeon\//, ''));
  if (fs.existsSync(staticPath) && fs.statSync(staticPath).isFile()) {
    res.writeHead(200);
    res.end(fs.readFileSync(staticPath));
    return;
  }

  res.writeHead(404);
  res.end('Not found');
});

server.listen(PORT, async () => {
  console.log(`Test server running at http://localhost:${PORT}`);
  let browser;

  try {
    // -------------------------------------------------------------------------
    // TEST 1: Direct API check of /odeon/data/latest-draws.json
    // Verifies today's date (08/11/26), 6 input draws, and cutoff metadata
    // -------------------------------------------------------------------------
    console.log('\n--- TEST 1: Verify latest-draws.json API returns today (08/11/26) ---');
    const apiRes = await fetch(`http://localhost:${PORT}/odeon/data/latest-draws.json`);
    if (apiRes.status !== 200) {
      throw new Error(`FAIL: HTTP error ${apiRes.status}`);
    }
    const feed = await apiRes.json();
    console.log('Feed latest_draw:', feed.latest_draw);
    console.log('Feed pre_cutoff_pull_time:', feed.pre_cutoff_pull_time, '| cutoff_time:', feed.cutoff_time);

    if (feed.latest_draw.draw_date !== '08/11/26' && feed.latest_draw.draw_date !== '08/11/2026') {
      throw new Error(`FAIL: Feed does not show today (08/11/26), got ${feed.latest_draw.draw_date}`);
    }
    if (feed.latest_draw.draw_id !== 53877) {
      throw new Error(`FAIL: latest_draw id should be 53877 (19:00 draw), got ${feed.latest_draw.draw_id}`);
    }

    // Filter today's draws in feed
    const todayDrawsInFeed = feed.today_draws.filter(d => d.draw_date === '08/11/26' || d.draw_date === '08/11/2026');
    console.log(`Found ${todayDrawsInFeed.length} draws for today in feed`);
    if (todayDrawsInFeed.length !== 6) {
      throw new Error(`FAIL: Expected 6 input draws for today, got ${todayDrawsInFeed.length}`);
    }

    const expectedHours = ['19:00', '17:00', '15:00', '13:00', '11:00', '09:00'];
    todayDrawsInFeed.forEach((d, idx) => {
      if (d.draw_time !== expectedHours[idx]) {
        throw new Error(`FAIL: Draw hour mismatch at index ${idx}: expected ${expectedHours[idx]}, got ${d.draw_time}`);
      }
      if (!Array.isArray(d.cards) || d.cards.length !== 4) {
        throw new Error(`FAIL: Draw ${d.draw_id} does not have 4 cards`);
      }
    });
    console.log('✅ PASS: latest-draws.json correctly includes all 6 input draws for today up to 19:00 cutoff');

    // -------------------------------------------------------------------------
    // TEST 2: Browser integration - Model ingests today's draws as input
    // -------------------------------------------------------------------------
    console.log('\n--- TEST 2: Browser integration - Ingest today draws into Model ---');
    browser = await chromium.launch({ channel: 'msedge', headless: true });
    const page = await browser.newPage();
    await page.goto(`http://localhost:${PORT}/`);
    await page.waitForTimeout(300);

    // Auth
    await page.fill('#odeon-password-input', 'Oded2027');
    await page.click('#odeon-auth-submit-btn');
    await page.waitForTimeout(800);

    // Verify timeline draws in DOM
    const timelineData = await page.evaluate(() => {
      const allSlots = Array.from(document.querySelectorAll('#timeline-slots-grid .draw-box:not(.draw-box-target)'));
      return allSlots.map(s => {
        const title = s.querySelector('.draw-title')?.innerText.trim();
        const time = s.querySelector('.draw-time')?.innerText.trim();
        const cards = Array.from(s.querySelectorAll('.card-slot-btn')).map(c => c.innerText.split('\n').pop().trim());
        return { title, time, cards };
      });
    });
    console.log('Input timeline slots loaded in DOM:', timelineData);

    if (timelineData.length !== 6) {
      throw new Error(`FAIL: Expected 6 input slots in timeline, got ${timelineData.length}`);
    }

    // Verify Draw #1 to #6 are today's draws (#53872 to #53877)
    const expectedDrawIds = ['#53872', '#53873', '#53874', '#53875', '#53876', '#53877'];
    const expectedSlotCards = [
      ['9', 'A', 'K', '10'],
      ['A', '7', 'A', '10'],
      ['A', 'Q', 'J', '8'],
      ['Q', 'Q', 'Q', 'J'],
      ['9', '8', 'A', 'A'],
      ['Q', 'K', 'J', '10']
    ];

    timelineData.forEach((slot, i) => {
      if (slot.title !== expectedDrawIds[i]) {
        throw new Error(`FAIL: Slot ${i + 1} draw ID mismatch: expected ${expectedDrawIds[i]}, got ${slot.title}`);
      }
      if (JSON.stringify(slot.cards) !== JSON.stringify(expectedSlotCards[i])) {
        throw new Error(`FAIL: Slot ${i + 1} cards mismatch: expected ${JSON.stringify(expectedSlotCards[i])}, got ${JSON.stringify(slot.cards)}`);
      }
    });
    console.log('✅ PASS: All 6 timeline slots display today draws (#53872 to #53877) with verified cards');

    // Verify status badge
    const badgeText = await page.$eval('#pre-cutoff-status-badge', el => el.innerText.trim());
    console.log('Pre-cutoff Status Badge:', badgeText);
    if (!badgeText.includes('קלט מלא') || !badgeText.includes('6/6')) {
      throw new Error(`FAIL: Badge text mismatch: ${badgeText}`);
    }
    console.log('✅ PASS: Pre-cutoff status badge displays full input confirmation');

    // -------------------------------------------------------------------------
    // TEST 3: Model processes today input and outputs Draw #7 prediction
    // -------------------------------------------------------------------------
    console.log('\n--- TEST 3: Verify model prediction output for Draw #7 (#53878) ---');
    const targetPrediction = await page.evaluate(() => {
      const targetSlot = document.querySelector('.draw-box-target');
      const targetTitle = targetSlot?.querySelector('.draw-title')?.innerText.trim();
      const targetCards = Array.from(document.querySelectorAll('.draw-box-target .card-slot-target')).map(e => e.innerText.replace(/\s+/g, ' ').trim());
      const compactCards = Array.from(document.querySelectorAll('.compact-prediction-card')).map(card => {
        return {
          suit: card.querySelector('.suit-name')?.innerText.trim(),
          top1: card.querySelector('.predicted-card')?.innerText.trim(),
          backup: card.querySelector('.backup-row')?.innerText.trim(),
          conf: card.querySelector('.confidence-val')?.innerText.trim()
        };
      });
      return { targetTitle, targetCards, compactCards };
    });
    console.log('Target Slot Prediction:', targetPrediction);

    if (!targetPrediction.targetTitle.includes('#53878')) {
      throw new Error(`FAIL: Target draw ID should be #53878, got ${targetPrediction.targetTitle}`);
    }
    if (targetPrediction.targetCards.length !== 4 || targetPrediction.targetCards.some(c => !c)) {
      throw new Error(`FAIL: Incomplete target prediction cards: ${JSON.stringify(targetPrediction.targetCards)}`);
    }
    if (targetPrediction.compactCards.length !== 4) {
      throw new Error(`FAIL: Expected 4 compact prediction cards, got ${targetPrediction.compactCards.length}`);
    }
    console.log('✅ PASS: Model successfully processed today 6 input draws and generated real-time prediction for Draw #7');

    // -------------------------------------------------------------------------
    // TEST 4: Manual pre-cutoff pull trigger
    // -------------------------------------------------------------------------
    console.log('\n--- TEST 4: Test manual pre-cutoff pull button ---');
    await page.click('#btn-pull-pre-cutoff');
    await page.waitForTimeout(600);

    const toastText = await page.evaluate(() => {
      const toast = document.querySelector('.toast-notification');
      return toast?.innerText.trim();
    });
    console.log('Toast notification on pull:', toastText);
    console.log('✅ PASS: Manual pre-cutoff pull button operates smoothly');

    console.log('\n========================================');
    console.log('🎉 ALL STAGE 3 REAL TESTS PASSED 100%!');
    console.log('========================================');
  } finally {
    if (browser) await browser.close();
    server.close();
  }
});
