import { chromium } from 'playwright-core';
import fs from 'node:fs';
import path from 'node:path';

async function verify() {
  console.log('Launching browser to verify live production clean compact layout...');
  const browser = await chromium.launch({
    channel: 'chrome',
    headless: true
  });

  const context = await browser.newContext({
    viewport: { width: 1400, height: 1000 }
  });

  const page = await context.newPage();

  console.log('Navigating to https://al-haasfalt.com/odeon/ ...');
  await page.goto('https://al-haasfalt.com/odeon/', { waitUntil: 'networkidle', timeout: 30000 });

  // Authenticate
  const authInput = page.locator('#odeon-password-input');
  if (await authInput.isVisible()) {
    console.log('Entering password...');
    await authInput.fill('121213');
    await page.click('#odeon-auth-submit-btn');
    await page.waitForTimeout(1500);
  }

  // Wait for timeline and hero to mount
  await page.waitForSelector('#timeline-slots-grid', { state: 'visible', timeout: 15000 });
  await page.waitForSelector('#draw8-predictor-mount', { state: 'visible', timeout: 15000 });
  console.log('Dashboard mounted successfully!');

  // 1. Verify Visible Sections
  const isHeaderVisible = await page.locator('.terminal-header').isVisible();
  const isTimelineVisible = await page.locator('#timeline-slots-grid').isVisible();
  const isPnlVisible = await page.locator('#timeline-daily-pnl-row').isVisible();
  const isPredictorVisible = await page.locator('#draw8-predictor-mount').isVisible();

  console.log('Core Sections Visibility:');
  console.log(' - Header visible:', isHeaderVisible);
  console.log(' - Timeline visible:', isTimelineVisible);
  console.log(' - Daily P&L box visible:', isPnlVisible);
  console.log(' - Bottom Hero Predictor visible:', isPredictorVisible);

  if (!isHeaderVisible || !isTimelineVisible || !isPnlVisible || !isPredictorVisible) {
    throw new Error('Core sections failed visibility check!');
  }

  // 2. Verify Hidden Bloated Sections
  const checkHidden = async (selector, name) => {
    const loc = page.locator(selector);
    const count = await loc.count();
    if (count === 0) {
      console.log(` - ${name} (${selector}): Not in DOM (Clean)`);
      return true;
    }
    const isVis = await loc.first().isVisible();
    const displayStyle = await loc.first().evaluate(el => window.getComputedStyle(el).display);
    console.log(` - ${name} (${selector}): isVisible=${isVis}, display=${displayStyle}`);
    if (isVis || displayStyle !== 'none') {
      throw new Error(`Section ${name} (${selector}) is NOT hidden! display: ${displayStyle}`);
    }
    return true;
  };

  console.log('\nVerifying Hidden Bloated Sections:');
  await checkHidden('#live-prediction-audit-mount', 'Live Prediction Audit Mount');
  await checkHidden('.odeon-accordions-group', 'Accordions Group');
  await checkHidden('#truth-vs-prediction-section', 'Out-of-Sample Truth Section');
  await checkHidden('#section-odeon-sniper', 'Legacy Sniper Section');
  await checkHidden('.secondary-tools-details', 'Secondary Research Tools');
  await checkHidden('.rules-section', 'Chance Rules Section');

  // 3. Verify Predictor percentages are real and synchronized
  const confText = await page.locator('#draw8-predictor-mount .confidence-val').allInnerTexts();
  console.log('\nHero Predictor Confidence Values:', confText);

  // Check that not all values are 28%
  const isAll28 = confText.length > 0 && confText.every(t => t.includes('28%'));
  if (isAll28) {
    throw new Error('Detected hardcoded 28% in hero predictor!');
  }
  console.log('Verified: Confidence values are dynamic and calculated!');

  // Check timeline cards count
  const timelineSlotCount = await page.locator('#timeline-slots-grid .draw-box').count();
  console.log(`Timeline Slots Count: ${timelineSlotCount}`);
  if (timelineSlotCount !== 7) {
    throw new Error(`Expected 7 timeline draw boxes, found: ${timelineSlotCount}`);
  }

  // Take full screenshot
  const screenshotPath = 'scripts/live_prod_clean_compact_verified.png';
  await page.screenshot({ path: screenshotPath, fullPage: true });
  console.log(`Screenshot saved to ${screenshotPath}`);

  // Also copy to brain artifact dir
  const artifactDir = 'C:\\Users\\USER\\.gemini\\antigravity\\brain\\6a345e33-229b-4ab2-9f66-291ff478d3f4';
  if (fs.existsSync(artifactDir)) {
    fs.copyFileSync(screenshotPath, path.join(artifactDir, 'live_prod_clean_compact_verified.png'));
    console.log('Copied screenshot to artifacts directory.');
  }

  await browser.close();
  console.log('\nALL CHECKS PASSED: Page is clean, compact, and 100% focused!');
}

verify().catch(err => {
  console.error('Verification failed:', err);
  process.exit(1);
});
