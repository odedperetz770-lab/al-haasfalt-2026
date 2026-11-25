import assert from 'assert';
import fs from 'fs';
import path from 'path';
import { runAutoFreeze, getIsraelTime, loadData } from './auto_freeze_draws.mjs';

console.log('🧪 Starting Stage 2 Automated Freeze Verification Tests...');

const FROZEN_FILE = path.resolve('public/odeon/data/frozen_predictions.json');
const originalFrozenContent = fs.readFileSync(FROZEN_FILE, 'utf8');

try {
  // --- TEST 1: Too early (08:15 for 09:00 draw) -> No freeze ---
  console.log('\n--- Test 1: Window not open yet (08:15 for 09:00 draw) ---');
  const resEarly = runAutoFreeze({
    simulateDate: '10/11/2026',
    simulateTime: '08:15',
    dryRun: true
  });
  assert.strictEqual(resEarly.newlyFrozen.length, 0, 'Should not freeze at 08:15 (too early)');
  console.log('✅ PASS: At 08:15 (before 08:30 threshold) no draws were frozen.');

  // --- TEST 2: Inside 30m window (08:35 for 09:00 draw #53884) -> Freezes #53884 ---
  console.log('\n--- Test 2: Inside 30m window (08:35 for 09:00 draw #53884) ---');
  const res30m = runAutoFreeze({
    simulateDate: '10/11/2026',
    simulateTime: '08:35',
    dryRun: true
  });
  assert.strictEqual(res30m.newlyFrozen.length, 1, 'Should freeze exactly 1 draw (#53884)');
  const rec = res30m.newlyFrozen[0];
  assert.strictEqual(rec.drawId, '#53884', 'Target draw must be #53884');
  assert.strictEqual(rec.targetTime, '09:00', 'Target time must be 09:00');
  assert.strictEqual(rec.official_pilot, false, '09:00 draw is NOT the official pilot');
  assert.strictEqual(rec.suits.length, 4, 'Must have 4 suits');
  assert.strictEqual(rec.sha256Hash.length, 64, 'SHA-256 hash must be 64 characters');
  assert.strictEqual(rec.status, 'FROZEN_PENDING_DRAW', 'Status must be FROZEN_PENDING_DRAW');
  assert.strictEqual(rec.result, null, 'Result must be null prior to draw');
  console.log('✅ PASS: Draw #53884 successfully frozen at 08:35 with valid SHA-256 seal and 4 suits:');
  console.log(`   ticket5Ils: ${rec.ticket5Ils} | Hash: ${rec.sha256Hash.slice(0, 16)}...`);

  // --- TEST 3: Anti-Retroactivity (09:15, after 09:00 draw has passed) -> No freeze ---
  console.log('\n--- Test 3: Anti-Retroactivity (09:15, 09:00 draw already past) ---');
  const resPast = runAutoFreeze({
    simulateDate: '10/11/2026',
    simulateTime: '09:15',
    dryRun: true
  });
  const froze53884 = resPast.newlyFrozen.some(r => r.drawId === '#53884');
  assert.strictEqual(froze53884, false, 'MUST NOT freeze past draw #53884 retroactively');
  console.log('✅ PASS: Anti-retroactivity enforced: Draw #53884 was not frozen after 09:00.');

  // --- TEST 4: Official Pilot Draw (19:05 for 21:00 draw #53890) ---
  console.log('\n--- Test 4: Official Pilot Cutoff Window (19:05 for 21:00 draw #53890) ---');
  const resPilot = runAutoFreeze({
    simulateDate: '10/11/2026',
    simulateTime: '19:05',
    dryRun: true
  });
  const pilotRec = resPilot.newlyFrozen.find(r => r.drawId === '#53890');
  assert(pilotRec, 'Must freeze official pilot #53890 after 19:00 cutoff');
  assert.strictEqual(pilotRec.official_pilot, true, 'Closing draw must have official_pilot = true');
  assert.strictEqual(pilotRec['weekly-sample'], true, 'Closing draw must have weekly-sample = true');
  assert.strictEqual(pilotRec.cutoffTime, '19:00', 'Cutoff time must be 19:00');
  console.log('✅ PASS: Official Pilot Draw #53890 successfully frozen at 19:05 with official_pilot=true.');

  // --- TEST 5: Immutability (Write and Attempt Overwrite) ---
  console.log('\n--- Test 5: Immutability & Overwrite Protection ---');
  // Write a simulated freeze
  const simRecord = {
    drawId: '#99999',
    date: '10/11/2026',
    targetTime: '12:00',
    frozenAt: new Date().toISOString(),
    cutoffTime: '11:30',
    dayType: 'WEEKDAY',
    'weekly-sample': false,
    weekly_sample: false,
    official_pilot: false,
    suits: [
      { suit: 'תלתן', symbol: '♣', top1: '7' },
      { suit: 'יהלום', symbol: '♦', top1: '8' },
      { suit: 'לב', symbol: '♥', top1: '9' },
      { suit: 'עלה', symbol: '♠', top1: '10' }
    ],
    ticket5Ils: '♣7 ♦8 ♥9 ♠10',
    sha256Hash: 'a'.repeat(64),
    result: null,
    status: 'FROZEN_PENDING_DRAW'
  };

  fs.writeFileSync(FROZEN_FILE, JSON.stringify([simRecord], null, 2), 'utf8');

  // Try to re-freeze #99999 with different values
  const { frozenList } = loadData();
  assert.strictEqual(frozenList.length, 1);
  assert.strictEqual(frozenList[0].ticket5Ils, '♣7 ♦8 ♥9 ♠10');

  // Run auto freeze with forceSlot = '99999'
  const resDup = runAutoFreeze({ forceSlot: '99999', dryRun: false });
  assert.strictEqual(resDup.newlyFrozen.length, 0, 'Cannot re-freeze or duplicate #99999');

  const afterContent = JSON.parse(fs.readFileSync(FROZEN_FILE, 'utf8'));
  assert.strictEqual(afterContent.length, 1);
  assert.strictEqual(afterContent[0].ticket5Ils, '♣7 ♦8 ♥9 ♠10', 'Record content must remain 100% immutable');
  console.log('✅ PASS: Immutability verified. Existing frozen draw cannot be overwritten or altered.');

  console.log('\n🎉 ALL 5 TESTS PASSED WITH 100% SUCCESS!');
} finally {
  // Always restore original clean ledger
  fs.writeFileSync(FROZEN_FILE, originalFrozenContent, 'utf8');
  console.log('🧹 Cleaned test records. Real ledger restored to original state.');
}
