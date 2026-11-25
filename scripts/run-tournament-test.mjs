import fs from 'fs';
import assert from 'assert';
import OdeonTournamentOptimizer from '../public/odeon/quant/tournament_optimizer.js';

console.log('=== THE ODEON // QUANT AUTO-OPTIMIZER TOURNAMENT BENCHMARK ===\n');

// 1. Verify 5 mathematical signals
console.log('--- 1. בדיקת 5 האותות המתמטיים ---');
const dummySuitHistory = ['7', '8', '9', '10', 'J', 'Q', 'K', '7', '8', '7', 'J', 'A', '7', '8', '9', '10', '7'];
const dummyHistoryDraws = [
  ['7', '8', '9', '10'],
  ['8', '9', '10', 'J'],
  ['9', '10', 'J', 'Q'],
  ['10', 'J', 'Q', 'K'],
  ['J', 'Q', 'K', 'A'],
  ['7', '7', '7', '7']
];

// Signal 1: Weibull Hazard
const weibull = OdeonTournamentOptimizer.computeWeibullHazard(dummySuitHistory);
assert.strictEqual(weibull.length, 8);
const weibullSum = weibull.reduce((a, b) => a + b, 0);
assert(Math.abs(weibullSum - 1.0) < 1e-4, 'Weibull hazard must sum to 1.000');
console.log('✅ 1.1 Weibull Hazard Rate תקין ומנורמל לסכום 1.000');

// Signal 2: Dirichlet-Multinomial
const dirichlet = OdeonTournamentOptimizer.computeDirichletSmoothing(dummySuitHistory);
assert.strictEqual(dirichlet.length, 8);
const dirichletSum = dirichlet.reduce((a, b) => a + b, 0);
assert(Math.abs(dirichletSum - 1.0) < 1e-4, 'Dirichlet smoothing must sum to 1.000');
console.log('✅ 1.2 Dirichlet-Multinomial Bayesian Posterior תקין ומנורמל');

// Signal 3: Self-Exciting Hawkes Process
const hawkes = OdeonTournamentOptimizer.computeHawkesProcess(dummySuitHistory);
assert.strictEqual(hawkes.length, 8);
const hawkesSum = hawkes.reduce((a, b) => a + b, 0);
assert(Math.abs(hawkesSum - 1.0) < 1e-4, 'Hawkes intensity must sum to 1.000');
console.log('✅ 1.3 Self-Exciting Hawkes Process תקין ומנורמל');

// Signal 4: Cross-Suit Mutual Information / Lag-1
const crossLag1 = OdeonTournamentOptimizer.computeCrossSuitLag1(dummyHistoryDraws, 0);
assert.strictEqual(crossLag1.length, 8);
const crossLag1Sum = crossLag1.reduce((a, b) => a + b, 0);
assert(Math.abs(crossLag1Sum - 1.0) < 1e-4, 'Cross-Suit Lag-1 must sum to 1.000');
console.log('✅ 1.4 Cross-Suit Mutual Information (Lag-1) תקין ומנורמל');

// Signal 5: Shannon Entropy & Sharpness
const testProbs = [0.25, 0.20, 0.15, 0.10, 0.10, 0.10, 0.05, 0.05];
const entropy = OdeonTournamentOptimizer.computeShannonEntropy(testProbs);
assert(entropy.entropyBits > 0 && entropy.entropyBits <= 3.0, 'Entropy must be in [0, 3.0]');
assert(entropy.sharpnessScore >= 0 && entropy.sharpnessScore <= 1.0, 'Sharpness must be in [0, 1.0]');
console.log(`✅ 1.5 Shannon Entropy (H = ${entropy.entropyBits} bits, Sharpness = ${entropy.sharpnessPct}%) תקין`);

// 2. Test Candidates A, B, and C
console.log('\n--- 2. בדיקת 3 מועמדי הטורניר (Candidates A, B, C) ---');
const baseProbs = [0.15, 0.14, 0.13, 0.12, 0.12, 0.12, 0.11, 0.11];
const quantModels = { weibull, dirichlet, hawkes, crossLag1 };

const candA = OdeonTournamentOptimizer.evaluateCandidateA(baseProbs);
assert.strictEqual(candA.length, 8);
console.log('✅ 2.1 Candidate A (Baseline) תקין');

const candB = OdeonTournamentOptimizer.evaluateCandidateB(baseProbs, quantModels, 0.20);
assert.strictEqual(candB.length, 8);
console.log('✅ 2.2 Candidate B (Residual Blending γ=0.20) תקין');

const candC = OdeonTournamentOptimizer.evaluateCandidateC(baseProbs, quantModels, entropy);
assert.strictEqual(candC.length, 8);
console.log('✅ 2.3 Candidate C (Feature-Augmented Shadow Model) תקין');

// 3. Load Real History & Run N=500 Walk-Forward Tournament
console.log('\n--- 3. הרצת טורניר אמפירי Walk-Forward (N=500 הגרלות אמת) ---');
let flatDraws = [];

if (fs.existsSync('public/odeon/Chance.csv')) {
  const lines = fs.readFileSync('public/odeon/Chance.csv', 'utf-8').split(/\r?\n/);
  lines.slice(1).forEach(line => {
    const parts = line.split(',');
    if (parts.length >= 6) {
      const c = parts.slice(2, 6).map(s => s.trim().toUpperCase());
      if (c.length === 4 && c.every(v => v.length > 0)) flatDraws.push(c);
    }
  });
  // Chance.csv is newest-first, so reverse to chronological order for walk-forward
  flatDraws.reverse();
} else if (fs.existsSync('public/odeon/data/real_history.json')) {
  const rawData = JSON.parse(fs.readFileSync('public/odeon/data/real_history.json', 'utf-8'));
  const days = Array.isArray(rawData) ? rawData : (rawData.days || []);
  days.forEach(day => {
    if (Array.isArray(day.draws)) {
      day.draws.forEach(dStr => {
        if (typeof dStr === 'string') {
          const cards = dStr.split(',').map(s => s.replace(/[^0-9JQKA]/gi, '').trim().toUpperCase());
          if (cards.length === 4) flatDraws.push(cards);
        }
      });
    }
  });
}

console.log(`Loaded ${flatDraws.length} historical draws for tournament evaluation.`);

const tournamentResult = OdeonTournamentOptimizer.runTournament({
  historyDraws: flatDraws,
  windowSize: 500
});

console.log(`\n🏆 תוצאות הטורניר האוטומטי (500 הגרלות walk-forward / 2,000 קלפים):`);
tournamentResult.suits.forEach(s => {
  const rollbackTag = s.isAutoRollbackToBaseline ? '🔒 Auto-Rollback to Baseline' : '✅ Active Lift';
  console.log(`  ${s.suitSymbol} ${s.suitName}: מנצח [${s.winningCandidate.name}] | פגיעות Top-1: ${s.winningCandidate.top1Hits}/500 (${s.winningCandidate.top1RatePct}%) מול בסיס (${s.baseline.top1RatePct}%) | Lift: ${s.liftPct > 0 ? '+' : ''}${s.liftPct}% | Brier: ${s.winningCandidate.avgBrier} | ${rollbackTag}`);
});

// 4. Test Live Predictor Integration
console.log('\n--- 4. בדיקת מחולל החיזוי החי (Live Optimizer Integration) ---');
const dummySuitsData = OdeonTournamentOptimizer.SUITS.map(s => ({
  name: s.name,
  symbol: s.symbol,
  distribution: OdeonTournamentOptimizer.CARDS.map(c => ({ card: c, prob: 0.125 }))
}));

const liveOutput = OdeonTournamentOptimizer.applyTournamentOptimizer({
  baseSuitsData: dummySuitsData,
  historyDraws: flatDraws,
  tournamentResults: tournamentResult
});

assert(liveOutput.isOptimized === true);
assert.strictEqual(liveOutput.suitsData.length, 4);
assert(liveOutput.safestTargetSuit !== undefined);
console.log(`✅ סדרה בעלת חדות חיזוי מרבית (Sharpest / Safest Target): ${liveOutput.safestTargetSuit.symbol} ${liveOutput.safestTargetSuit.name} (חדות: ${liveOutput.safestTargetSuit.sharpnessPct}%, אנטרופיה: ${liveOutput.safestTargetSuit.entropyBits} bits)`);

console.log('\n🎉 כל 4 השלבים והבדיקות הושלמו ועברו בהצלחה של 100%!');
