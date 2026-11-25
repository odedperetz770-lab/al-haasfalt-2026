import { chromium } from 'playwright-core';

async function main() {
  const browser = await chromium.launch({ channel: 'msedge', headless: true });
  const page = await browser.newPage();
  page.on('console', msg => console.log('LIVE CONSOLE:', msg.text()));
  page.on('pageerror', err => console.log('LIVE PAGEERROR:', err.message));
  
  console.log('Navigating to live worker URL...');
  await page.goto('https://al-haasfalt-com.odedperetz770.workers.dev/odeon/', { waitUntil: 'networkidle' });
  await page.waitForTimeout(1000);
  
  // Check Eye button
  const eyeBtn = await page.$('#toggle-pass-visibility-btn');
  console.log('Live Eye Button found:', !!eyeBtn);
  
  // Fill password
  await page.fill('#odeon-password-input', '121213');
  
  // Toggle Eye to show text
  await eyeBtn.click();
  await page.waitForTimeout(200);
  const inputTypeRevealed = await page.$eval('#odeon-password-input', el => el.type);
  console.log('Live Input Type after eye click:', inputTypeRevealed);
  
  // Take screenshot with revealed password and eye button
  await page.screenshot({ path: 'C:/Users/USER/.gemini/antigravity/brain/6a345e33-229b-4ab2-9f66-291ff478d3f4/odeon_live_password_121213_eye.png' });
  console.log('Screenshot of password with eye saved!');
  
  // Click submit to unlock
  await page.click('#odeon-auth-submit-btn');
  await page.waitForTimeout(1500);
  
  const isUnlocked = await page.evaluate(() => {
    const gate = document.getElementById('odeon-auth-gate');
    const root = document.getElementById('odeon-app-root');
    return {
      gateHidden: gate?.style.display === 'none' || gate?.style.opacity === '0',
      rootChildren: root?.children.length,
      sessionToken: sessionStorage.getItem('odeon_auth_token')
    };
  });
  console.log('Live Unlocked State:', isUnlocked);
  
  // Take screenshot of unlocked live dashboard
  await page.screenshot({ path: 'C:/Users/USER/.gemini/antigravity/brain/6a345e33-229b-4ab2-9f66-291ff478d3f4/odeon_live_unlocked_121213.png' });
  console.log('Unlocked screenshot saved!');
  
  await browser.close();
}

main().catch(err => {
  console.error(err);
  process.exit(1);
});

