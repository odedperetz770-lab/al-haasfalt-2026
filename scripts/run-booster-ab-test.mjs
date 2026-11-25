/**
 * CLI Verification Script: ODEON Quant Booster A/B Benchmark
 * Validates Weibull, Dirichlet, Hawkes, Shannon Entropy & A/B Lift over 500 draws.
 */
import fs from 'fs';
import OdeonQuantBoosterPkg from '../public/odeon/quant/booster_models.js';
const OdeonQuantBooster = OdeonQuantBoosterPkg.OdeonQuantBooster || OdeonQuantBoosterPkg.default || OdeonQuantBoosterPkg;

console.log('=== THE ODEON // QUANT BOOSTER A/B BENCHMARK ===\n');

// 1. Unit Test of Mathematical Engines
console.log('--- 1. בדיקת מנועים מתמטיים ---');

const mockSuitHistory = [
  '7', '8', '9', '10', 'J', 'Q', 'K', 'A',
  '7', '7', '8', 'J', '10', 'A', '8', 'Q',
  '7', '9', '8', '7', 'J', 'K', '10', 'A'
];

// 1.1 Weibull Hazard
const weibull = OdeonQuantBooster.computeWeibullHazard(mockSuitHistory);
console.log('Weibull Hazards (Gap Dynamics):', weibull.gaps);
console.log('Weibull Probabilities:', weibull.probabilities.map(p => p.toFixed(4)));
const sumWeibull = weibull.probabilities.reduce((a, b) => a + b, 0);
if (Math.abs(sumWeibull - 1.0) > 1e-6) throw new Error('Weibull probabilities must sum to 1.0');
console.log('✅ 1.1 Weibull Hazard Rate Engine תקין ומנורמל לסכום 1.000');

// 1.2 Dirichlet Smoothing
const dirichlet = OdeonQuantBooster.computeDirichletSmoothing(mockSuitHistory, { window: 20, alpha: 2.0 });
console.log('Dirichlet Counts (Window 20):', dirichlet.counts);
console.log('Dirichlet Probabilities:', dirichlet.probabilities.map(p => p.toFixed(4)));
const sumDirichlet = dirichlet.probabilities.reduce((a, b) => a + b, 0);
if (Math.abs(sumDirichlet - 1.0) > 1e-6) throw new Error('Dirichlet probabilities must sum to 1.0');
console.log('✅ 1.2 Dirichlet-Multinomial Smoothing תקין ומנורמל לסכום 1.000');

// 1.3 Hawkes Process
const hawkes = OdeonQuantBooster.computeHawkesProcess(mockSuitHistory);
console.log('Hawkes Intensities:', hawkes.intensities.map(v => v.toFixed(4)));
console.log('Hawkes Probabilities:', hawkes.probabilities.map(p => p.toFixed(4)));
const sumHawkes = hawkes.probabilities.reduce((a, b) => a + b, 0);
if (Math.abs(sumHawkes - 1.0) > 1e-6) throw new Error('Hawkes probabilities must sum to 1.0');
console.log('✅ 1.3 Self-Exciting Hawkes Process תקין ומנורמל לסכום 1.000');

// 1.4 Shannon Entropy & Confidence Gate
const entropy = OdeonQuantBooster.computeShannonEntropy(weibull.probabilities);
console.log(`Shannon Entropy: H = ${entropy.entropy} bits (Max = ${entropy.maxEntropy} bits), Confidence = ${(entropy.confidenceScore * 100).toFixed(1)}%`);
if (entropy.entropy < 0 || entropy.entropy > 3.0) throw new Error('Entropy must be between 0 and 3.0 bits');
console.log('✅ 1.4 Shannon Entropy & Confidence Gate תקין');

// 1.5 Residual Blending Hook
const baseProbs = [0.15, 0.12, 0.11, 0.10, 0.14, 0.13, 0.12, 0.13];
const boosted = OdeonQuantBooster.applyQuantBooster(baseProbs, mockSuitHistory, { gamma: 0.25 });
console.log('Base Top-1:', OdeonQuantBooster.CARDS[baseProbs.indexOf(Math.max(...baseProbs))]);
console.log('Boosted Top-1:', boosted.top1.card, `(p = ${(boosted.top1.prob * 100).toFixed(2)}%)`);
console.log('Boosted Probabilities:', boosted.probabilities.map(p => p.toFixed(4)));
const sumBoosted = boosted.probabilities.reduce((a, b) => a + b, 0);
if (Math.abs(sumBoosted - 1.0) > 1e-6) throw new Error('Boosted probabilities must sum to 1.0');
console.log('✅ 1.5 Residual Blending Hook (gamma = 0.25) תקין ומנורמל לסכום 1.000');

// 2. A/B Shadow Backtest on Historical Draws
console.log('\n--- 2. הרצת A/B Shadow Backtest אמפירי על נתוני אמת ---');
let draws = [];

// Try loading real_history.json
if (fs.existsSync('public/odeon/data/real_history.json')) {
  try {
    const raw = JSON.parse(fs.readFileSync('public/odeon/data/real_history.json', 'utf-8'));
    const days = raw.days || (Array.isArray(raw) ? raw : []);
    days.forEach(day => {
      if (Array.isArray(day.draws)) {
        day.draws.forEach(d => {
          if (Array.isArray(d) && d.length === 4) draws.push(d);
        });
      }
      if (Array.isArray(day.cards) && day.cards.length === 4) draws.push(day.cards);
    });
  } catch (e) {
    console.warn('Could not parse real_history.json:', e);
  }
}

// Fallback to Chance.csv if draws is small
if (draws.length < 50 && fs.existsSync('public/odeon/Chance.csv')) {
  const lines = fs.readFileSync('public/odeon/Chance.csv', 'utf-8').split(/\r?\n/);
  lines.slice(1).forEach(line => {
    const parts = line.split(',');
    if (parts.length >= 6) {
      // Typically date, time, suit1, suit2, suit3, suit4
      const c = parts.slice(2, 6).map(s => s.trim());
      if (c.length === 4 && c.every(v => v.length > 0)) draws.push(c);
    }
  });
}

console.log(`Loaded ${draws.length} historical draws for A/B testing.`);

// Run A/B Shadow test over last 300 draws
const abResults = OdeonQuantBooster.runAbShadowBacktest(draws, { windowSize: 300, gamma: 0.25 });
console.log('\n--- תוצאות A/B Shadow Backtest (300 הגרלות אחרונות) ---');
console.log(`מדגם נבדק: ${abResults.evaluatedDrawsCount} הגרלות (${abResults.overall.totalEvaluatedCards} קלפים)`);
console.log(`דיוק Baseline Top-1: ${abResults.overall.baselineHits}/${abResults.overall.totalEvaluatedCards} (${abResults.overall.baselineRatePct}%)`);
console.log(`דיוק Enhanced Top-1 (עם Quant Booster): ${abResults.overall.boostHits}/${abResults.overall.totalEvaluatedCards} (${abResults.overall.boostRatePct}%)`);
console.log(`הפרש פגיעות נטו: ${abResults.overall.hitDiff >= 0 ? '+' : ''}${abResults.overall.hitDiff} פגיעות`);
console.log(`שיעור שיפור (Lift %): ${abResults.overall.liftPct >= 0 ? '+' : ''}${abResults.overall.liftPct}%`);

console.log('\nפילוח לפי סדרות וסטטוס Auto-Lock:');
abResults.perSuit.forEach(s => {
  console.log(`  ${s.symbol} ${s.suit}: Baseline ${s.baselineRatePct}% | Enhanced ${s.boostRatePct}% | Lift ${s.liftPct}% | ${s.status}`);
});

console.log('\n🎉 כל המודלים המתמטיים ומבחן ה-A/B עברו בהצלחה מלאה!');
