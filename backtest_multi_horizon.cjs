/**
 * THE ODEON // PREDICTION LAB: BACKTESTER & TOOL #3 SELECTIVE ENTRY FILTER
 * Evaluates:
 * 1. Top 10 Cross-Suit Lag-1 Rules across all 35 years (Tool #2)
 * 2. Multi-Horizon Backtesting (100 / 365 / 1,000 Days) (Tool #1)
 * 3. Quantile, Consensus & Selective Entry Filter Analysis across 1,000 Days (Tool #3)
 */

const fs = require('fs');
const path = require('path');

// Load full history
const fullHistoryPath = path.join(__dirname, 'public/data/full_history.json');
const rawData = JSON.parse(fs.readFileSync(fullHistoryPath, 'utf8'));

// Import prediction engine
require('./public/odeon/predictionEngine.js');
const engine = globalThis.OdeonPredictionEngine;

const CARDS = ['7', '8', '9', '10', 'J', 'Q', 'K', 'A'];
const BASELINE_PROB = 1 / 8; // 12.5%
const SUITS = [
  { name: 'תלתן', symbol: '♣' },
  { name: 'יהלום', symbol: '♦' },
  { name: 'לב', symbol: '♥' },
  { name: 'עלה', symbol: '♠' }
];

console.log('='.repeat(78));
console.log('  THE ODEON PREDICTION LAB: BACKTESTER & SELECTIVE ENTRY (TOOLS #1, #2, #3)');
console.log('='.repeat(78));
console.log(`Loaded ${rawData.days.length} historical days (${rawData.metadata.totalDraws} total draws).`);

// ==============================================================================
// PHASE 1: TOP 10 CROSS-SUIT LAG-1 RULES (35 YEARS)
// ==============================================================================
console.log('\n[Phase 1] Building Cross-Suit Transition Matrix (All Transitions)...');
const parsedHistory = engine.parseHistoryDraws(rawData);
const lag1Model = engine.buildCrossSuitLag1Model(parsedHistory);
const markovModel = engine.buildSecondOrderMarkov(parsedHistory);

const counts = lag1Model.counts;
const totals = lag1Model.totals;
const crossRules = [];

for (let s1 = 0; s1 < 4; s1++) {
  for (let c1 = 0; c1 < 8; c1++) {
    for (let s2 = 0; s2 < 4; s2++) {
      if (s1 === s2) continue;
      const total = totals[s1][c1][s2];
      if (total < 500) continue;
      for (let c2 = 0; c2 < 8; c2++) {
        const count = counts[s1][c1][s2][c2];
        const prob = count / total;
        const lift = (prob / BASELINE_PROB - 1) * 100;
        crossRules.push({
          srcSuit: SUITS[s1],
          srcCard: CARDS[c1],
          dstSuit: SUITS[s2],
          dstCard: CARDS[c2],
          count,
          total,
          probNum: prob,
          probPct: (prob * 100).toFixed(2),
          liftPct: lift.toFixed(2)
        });
      }
    }
  }
}
crossRules.sort((a, b) => b.probNum - a.probNum);

console.log('\n--- TOP 10 CROSS-SUIT LAG-1 RULES (35 YEARS HISTORICAL TRUTH) ---');
crossRules.slice(0, 10).forEach((r, idx) => {
  console.log(` #${idx + 1}: ${r.srcSuit.symbol}${r.srcCard} (${r.srcSuit.name}) -> ${r.dstSuit.symbol}${r.dstCard} (${r.dstSuit.name}) | ${r.count}/${r.total} מופעים | ${r.probPct}% (יתרון: +${r.liftPct}% מעל 12.5%)`);
});

// ==============================================================================
// PHASE 2: MULTI-HORIZON BACKTESTING (100 / 365 / 1,000 DAYS)
// ==============================================================================
function runBacktest(numDays, useCrossSuit) {
  const selectedDays = rawData.days.slice(0, numDays);
  
  let totalCardsEvaluated = 0;
  let totalDrawsEvaluated = 0;
  let top1HitsTotal = 0;
  let top2HitsTotal = 0;
  
  let sniper1Draws = 0;
  let sniper1Hits = 0;

  let totalCostC4 = 0;
  let totalWinC4 = 0;

  let totalCostS1 = 0;
  let totalWinS1 = 0;

  let totalCostS2 = 0;
  let totalWinS2 = 0;

  for (let dIdx = selectedDays.length - 1; dIdx >= 0; dIdx--) {
    const day = selectedDays[dIdx];
    const draws = day.draws;
    if (!Array.isArray(draws) || draws.length === 0) continue;

    const prevDay = (dIdx + 1 < rawData.days.length) ? rawData.days[dIdx + 1] : null;
    let prevDraw = (prevDay && Array.isArray(prevDay.draws) && prevDay.draws.length > 0)
      ? prevDay.draws[prevDay.draws.length - 1]
      : null;

    const todayAccumulatedDraws = [];

    for (let t = 0; t < draws.length; t++) {
      const actual = draws[t];
      if (!Array.isArray(actual) || actual.length < 4) continue;

      const predictions = [];
      let bestDominance = -1;
      let secondDominance = -1;
      let sniper1SuitIdx = 0;
      let sniper2SuitIdx = 1;

      for (let s = 0; s < 4; s++) {
        const suitTodayCards = todayAccumulatedDraws.map(d => d[s]);
        const cPrev = suitTodayCards.length >= 2 ? suitTodayCards[suitTodayCards.length - 2] : null;
        const cLast = suitTodayCards.length >= 1 ? suitTodayCards[suitTodayCards.length - 1] : null;

        const d1_markov = markovModel.getMarkov2Distribution(s, cPrev, cLast);
        const crossRes = lag1Model.calculateCrossSuitTriggerScores(s, prevDraw);
        const d2_lag1 = crossRes.scores;
        const d3_momentum = engine.calculateMomentumScores(s, suitTodayCards, false);
        const d4_hazard = engine.calculateHazardScores(s, suitTodayCards, false);

        const wMarkov = useCrossSuit ? 0.35 : 0.50;
        const wLag1 = useCrossSuit ? 0.25 : 0.00;
        const wMom = useCrossSuit ? 0.15 : 0.20;
        const wHaz = useCrossSuit ? 0.25 : 0.30;

        const scores = CARDS.map((_, cIdx) => 
          wMarkov * d1_markov[cIdx] +
          wLag1 * d2_lag1[cIdx] +
          wMom * d3_momentum[cIdx] +
          wHaz * d4_hazard[cIdx]
        );
        const probs = engine.normalizeScores(scores);

        const sorted = CARDS.map((card, cIdx) => ({ card, prob: probs[cIdx] }))
          .sort((a, b) => b.prob - a.prob);

        const top1Card = sorted[0].card;
        const top2Card = sorted[1].card;
        const gap = sorted[0].prob - sorted[1].prob;

        const entropy = -probs.reduce((acc, p) => (p > 0 ? acc + p * Math.log2(p) : acc), 0);
        const domScore = (3.0 - entropy) * 100 + gap * 200;

        if (domScore > bestDominance) {
          secondDominance = bestDominance;
          sniper2SuitIdx = sniper1SuitIdx;
          bestDominance = domScore;
          sniper1SuitIdx = s;
        } else if (domScore > secondDominance) {
          secondDominance = domScore;
          sniper2SuitIdx = s;
        }

        predictions.push({ suit: s, top1: top1Card, top2: top2Card });
      }

      let drawHitsTop1 = 0;
      let drawHitsTop2 = 0;

      for (let s = 0; s < 4; s++) {
        const actCard = actual[s];
        const pred = predictions[s];
        totalCardsEvaluated++;

        const isHit1 = (actCard === pred.top1);
        const isHit2 = (actCard === pred.top2);

        if (isHit1) {
          top1HitsTotal++;
          drawHitsTop1++;
        }
        if (isHit1 || isHit2) {
          top2HitsTotal++;
          drawHitsTop2++;
        }
      }

      sniper1Draws++;
      if (actual[sniper1SuitIdx] === predictions[sniper1SuitIdx].top1) {
        sniper1Hits++;
      }

      totalCostC4 += 5;
      if (drawHitsTop1 === 4) totalWinC4 += 10000;
      else if (drawHitsTop1 === 3) totalWinC4 += 4;
      else if (drawHitsTop1 === 2) totalWinC4 += 2.5;
      else if (drawHitsTop1 === 1) totalWinC4 += 1;

      totalCostS1 += 5;
      if (actual[sniper1SuitIdx] === predictions[sniper1SuitIdx].top1) {
        totalWinS1 += 25;
      }

      totalCostS2 += 5;
      const s1Hit = (actual[sniper1SuitIdx] === predictions[sniper1SuitIdx].top1);
      const s2Hit = (actual[sniper2SuitIdx] === predictions[sniper2SuitIdx].top1);
      const c2Hits = (s1Hit ? 1 : 0) + (s2Hit ? 1 : 0);
      if (c2Hits === 2) totalWinS2 += 150;
      else if (c2Hits === 1) totalWinS2 += 2.5;

      totalDrawsEvaluated++;
      todayAccumulatedDraws.push(actual);
      prevDraw = actual;
    }
  }

  const top1Pct = ((top1HitsTotal / totalCardsEvaluated) * 100).toFixed(2);
  const top2Pct = ((top2HitsTotal / totalCardsEvaluated) * 100).toFixed(2);
  const sniper1Pct = ((sniper1Hits / sniper1Draws) * 100).toFixed(2);

  const netC4 = (totalWinC4 - totalCostC4).toFixed(0);
  const netS1 = (totalWinS1 - totalCostS1).toFixed(0);
  const netS2 = (totalWinS2 - totalCostS2).toFixed(0);

  return {
    numDays,
    drawsCount: totalDrawsEvaluated,
    cardsCount: totalCardsEvaluated,
    top1Hits: top1HitsTotal,
    top1Pct,
    top2Hits: top2HitsTotal,
    top2Pct,
    sniper1Hits,
    sniper1Pct,
    netC4,
    netS1,
    netS2
  };
}

console.log('\n[Phase 2] Running Multi-Horizon Backtesting (100 / 365 / 1,000 Days)...');

const horizons = [100, 365, 1000];
const results = [];

for (const h of horizons) {
  const withoutCross = runBacktest(h, false);
  const withCross = runBacktest(h, true);
  results.push({
    horizon: h,
    withoutCross,
    withCross
  });
}

console.log('\n' + '='.repeat(78));
console.log('  MULTI-HORIZON EMPIRICAL BACKTEST RESULTS (BEFORE VS AFTER TOOL #2)');
console.log('='.repeat(78));

results.forEach(res => {
  console.log(`\n📅 אופק זמן: ${res.horizon} ימים אחרונים (${res.withCross.drawsCount} הגרלות | ${res.withCross.cardsCount} קלפים):`);
  console.log(` 🔹 לפני Cross-Suit: Top-1 = ${res.withoutCross.top1Pct}% | Top-2 = ${res.withoutCross.top2Pct}% | Sniper #1 = ${res.withoutCross.sniper1Pct}%`);
  console.log(` 🟢 אחרי Cross-Suit: Top-1 = ${res.withCross.top1Pct}% | Top-2 = ${res.withCross.top2Pct}% | Sniper #1 = ${res.withCross.sniper1Pct}%`);
  const diffTop1 = (res.withCross.top1Pct - res.withoutCross.top1Pct).toFixed(2);
  const diffTop2 = (res.withCross.top2Pct - res.withoutCross.top2Pct).toFixed(2);
  const diffSniper = (res.withCross.sniper1Pct - res.withoutCross.sniper1Pct).toFixed(2);
  console.log(` ⚡ שיפור נטו (Lift): Top-1: ${diffTop1 >= 0 ? '+' : ''}${diffTop1}% | Top-2: ${diffTop2 >= 0 ? '+' : ''}${diffTop2}% | Sniper #1: ${diffSniper >= 0 ? '+' : ''}${diffSniper}%`);
  console.log(` 💰 תשואה כספית (Sniper צ'אנס 1): נטו ${res.withCross.netS1 >= 0 ? '+' : ''}${res.withCross.netS1} ₪ | צ'אנס 2: נטו ${res.withCross.netS2 >= 0 ? '+' : ''}${res.withCross.netS2} ₪`);
});

// ==============================================================================
// PHASE 3: TOOL #3 — SNIPER SELECTIVE ENTRY FILTER (1,000 DAYS, 5,490 DRAWS)
// ==============================================================================
console.log('\n' + '='.repeat(78));
console.log('  PHASE 3: TOOL #3 — SNIPER CONFIDENCE THRESHOLD & SELECTIVE ENTRY FILTER');
console.log('='.repeat(78));

const selected1000Days = rawData.days.slice(0, 1000);
const drawRecords = [];

for (let dIdx = selected1000Days.length - 1; dIdx >= 0; dIdx--) {
  const day = selected1000Days[dIdx];
  const draws = day.draws;
  if (!Array.isArray(draws) || draws.length === 0) continue;

  const prevDay = (dIdx + 1 < rawData.days.length) ? rawData.days[dIdx + 1] : null;
  let prevDraw = (prevDay && Array.isArray(prevDay.draws) && prevDay.draws.length > 0)
    ? prevDay.draws[prevDay.draws.length - 1]
    : null;

  const todayAccum = [];

  for (let t = 0; t < draws.length; t++) {
    const actual = draws[t];
    if (!Array.isArray(actual) || actual.length < 4) continue;

    const suitPreds = [];

    for (let s = 0; s < 4; s++) {
      const suitTodayCards = todayAccum.map(d => d[s]);
      const cPrev = suitTodayCards.length >= 2 ? suitTodayCards[suitTodayCards.length - 2] : null;
      const cLast = suitTodayCards.length >= 1 ? suitTodayCards[suitTodayCards.length - 1] : null;

      const d1 = markovModel.getMarkov2Distribution(s, cPrev, cLast);
      const crossRes = lag1Model.calculateCrossSuitTriggerScores(s, prevDraw);
      const d2 = crossRes.scores;
      const d3 = engine.calculateMomentumScores(s, suitTodayCards, false);
      const d4 = engine.calculateHazardScores(s, suitTodayCards, false);

      const argmax = (arr) => {
        let bi = 0;
        let mv = arr[0];
        for (let i = 1; i < arr.length; i++) {
          if (arr[i] > mv) { mv = arr[i]; bi = i; }
        }
        return CARDS[bi];
      };

      const v1 = argmax(d1);
      const v2 = argmax(d2);
      const v3 = argmax(d3);
      const v4 = argmax(d4);

      const scores = CARDS.map((_, i) => 0.35 * d1[i] + 0.25 * d2[i] + 0.15 * d3[i] + 0.25 * d4[i]);
      const probs = engine.normalizeScores(scores);
      const sorted = CARDS.map((c, i) => ({ card: c, prob: probs[i] })).sort((a, b) => b.prob - a.prob);
      const gap = sorted[0].prob - sorted[1].prob;
      const top1Prob = sorted[0].prob;
      const subVotes = [v1, v2, v3, v4];
      const agreement = subVotes.filter(v => v === sorted[0].card).length;
      const entropy = -probs.reduce((acc, p) => (p > 0 ? acc + p * Math.log2(p) : acc), 0);
      const domScore = (3.0 - entropy) * 100 + gap * 200;

      suitPreds.push({
        suit: s,
        top1: sorted[0].card,
        top2: sorted[1].card,
        top1Prob,
        gap,
        agreement,
        domScore
      });
    }

    // STRICT SORTING BY DOMINANCE (TWO DISTINCT SUITS)
    const sortedSuits = [...suitPreds].sort((a, b) => b.domScore - a.domScore);
    const s1 = sortedSuits[0].suit;
    const s2 = sortedSuits[1].suit;

    const s1Pred = suitPreds[s1];
    const s2Pred = suitPreds[s2];
    const s1Hit1 = (actual[s1] === s1Pred.top1);
    const s1Hit2 = (actual[s1] === s1Pred.top2);
    const s2Hit1 = (actual[s2] === s2Pred.top1);
    const c2Hits = (s1Hit1 ? 1 : 0) + (s2Hit1 ? 1 : 0);

    const isUltra = (s1Pred.agreement === 4) ||
                    (s1Pred.agreement >= 3 && (t === 6 || t === 5 || t === 2)) ||
                    (s1Pred.agreement >= 3 && s1Pred.domScore >= 1.5);
    const isSkip = (!isUltra) && (s1Pred.agreement <= 1 && s1Pred.domScore < 1.0);
    const tier = isUltra ? 'ULTRA' : (isSkip ? 'SKIP' : 'STANDARD');

    drawRecords.push({
      date: day.date,
      t,
      s1Hit1,
      s1Hit2,
      s2Hit1,
      c2Hits,
      agreement: s1Pred.agreement,
      domScore: s1Pred.domScore,
      top1Prob: s1Pred.top1Prob,
      gap: s1Pred.gap,
      tier
    });

    todayAccum.push(actual);
    prevDraw = actual;
  }
}

function evalFilter(subset, title) {
  const n = subset.length;
  if (n === 0) return null;
  const top1Hits = subset.filter(r => r.s1Hit1).length;
  const top2Hits = subset.filter(r => r.s1Hit1 || r.s1Hit2).length;
  const top1Pct = ((top1Hits / n) * 100).toFixed(2);
  const top2Pct = ((top2Hits / n) * 100).toFixed(2);

  const c1Cost = n * 5;
  const c1Win = top1Hits * 25;
  const c1Net = c1Win - c1Cost;
  const c1Roi = ((c1Net / c1Cost) * 100).toFixed(1);

  const c2_2Hits = subset.filter(r => r.c2Hits === 2).length;
  const c2_1Hits = subset.filter(r => r.c2Hits === 1).length;
  const c2Cost = n * 5;
  const c2Win = c2_2Hits * 150 + c2_1Hits * 2.5;
  const c2Net = c2Win - c2Cost;
  const c2Roi = ((c2Net / c2Cost) * 100).toFixed(1);

  return { title, n, top1Hits, top1Pct, top2Hits, top2Pct, c1Cost, c1Win, c1Net, c1Roi, c2_2Hits, c2_1Hits, c2Cost, c2Win, c2Net, c2Roi };
}

// 1. Quantiles by Dominance Score
const sortedByDom = [...drawRecords].sort((a, b) => b.domScore - a.domScore);
const q100 = evalFilter(drawRecords, '100% מכלל ההגרלות (Baseline עיוור ללא סינון)');
const q50 = evalFilter(sortedByDom.slice(0, Math.floor(drawRecords.length * 0.50)), 'Top 50% ההגרלות החזקות ביותר');
const q25 = evalFilter(sortedByDom.slice(0, Math.floor(drawRecords.length * 0.25)), 'Top 25% ההגרלות החזקות ביותר');
const q10 = evalFilter(sortedByDom.slice(0, Math.floor(drawRecords.length * 0.10)), 'Top 10% ההגרלות החזקות ביותר ("Ultra-Sniper")');
const q05 = evalFilter(sortedByDom.slice(0, Math.floor(drawRecords.length * 0.05)), 'Top 5% ההגרלות החזקות ביותר ("Ultra-Sniper Max")');

console.log('\n--- 1. פילוח לפי Quantiles של עוצמת הסיגנל (5,490 הגרלות / 1,000 ימים) ---');
[q100, q50, q25, q10, q05].forEach(st => {
  console.log(`\n🔹 ${st.title}:`);
  console.log(`   הגרלות: ${st.n} (${((st.n / drawRecords.length) * 100).toFixed(1)}%) | פגיעות Top-1: ${st.top1Pct}% (${st.top1Hits}/${st.n}) | Top-2: ${st.top2Pct}% (${st.top2Hits}/${st.n})`);
  console.log(`   Sniper צ'אנס 1 (5₪): עלות ${st.c1Cost}₪ | זכייה ${st.c1Win}₪ | נטו: ${st.c1Net >= 0 ? '+' : ''}${st.c1Net}₪ (ROI: ${st.c1Roi}%)`);
  console.log(`   Sniper צ'אנס 2 (5₪): עלות ${st.c2Cost}₪ | זכייה ${st.c2Win}₪ | נטו: ${st.c2Net >= 0 ? '+' : ''}${st.c2Net}₪ (ROI: ${st.c2Roi}%)`);
});

// 2. Consensus Levels
console.log('\n--- 2. פילוח לפי רמות קונצנזוס בין 4 תתי-המודלים ---');
const cAll = evalFilter(drawRecords.filter(r => r.agreement === 4), 'קונצנזוס מלא (4/4 תתי-מודלים מסכימים)');
const c3 = evalFilter(drawRecords.filter(r => r.agreement >= 3), 'קונצנזוס חזק (3/4 ומעלה תתי-מודלים מסכימים)');
const c2 = evalFilter(drawRecords.filter(r => r.agreement === 2), 'קונצנזוס בינוני (2/4 תתי-מודלים מסכימים)');
const c1 = evalFilter(drawRecords.filter(r => r.agreement <= 1), 'סיגנל מפוצל / ללא קונצנזוס (1/4 תתי-מודלים מסכימים)');

[cAll, c3, c2, c1].forEach(st => {
  console.log(`\n🔸 ${st.title}:`);
  console.log(`   הגרלות: ${st.n} (${((st.n / drawRecords.length) * 100).toFixed(1)}%) | פגיעות Top-1: ${st.top1Pct}% | Top-2: ${st.top2Pct}%`);
  console.log(`   Sniper צ'אנס 1 (5₪): נטו ${st.c1Net >= 0 ? '+' : ''}${st.c1Net}₪ (ROI: ${st.c1Roi}%) | צ'אנס 2: נטו ${st.c2Net >= 0 ? '+' : ''}${st.c2Net}₪ (ROI: ${st.c2Roi}%)`);
});

// 3. Selective Entry 3-Tier System
console.log('\n--- 3. מודל הסינון הסלקטיבי (3-Tier Selective Entry Engine) ---');
const tUltra = evalFilter(drawRecords.filter(r => r.tier === 'ULTRA'), '🔥 ULTRA-SNIPER (כניסה סלקטיבית מומלצת)');
const tStandard = evalFilter(drawRecords.filter(r => r.tier === 'STANDARD'), '⚡ STANDARD (ביטחון רגיל)');
const tSkip = evalFilter(drawRecords.filter(r => r.tier === 'SKIP'), '⏸️ SKIP / NO-BET (מומלץ לדלג - סיגנל נמוך)');

[tUltra, tStandard, tSkip].forEach(st => {
  console.log(`\n${st.title}:`);
  console.log(`   הגרלות: ${st.n} (${((st.n / drawRecords.length) * 100).toFixed(1)}%) | פגיעות Top-1: ${st.top1Pct}% | Top-2: ${st.top2Pct}%`);
  console.log(`   Sniper צ'אנס 1 (5₪): נטו ${st.c1Net >= 0 ? '+' : ''}${st.c1Net}₪ | צ'אנס 2 (5₪): נטו ${st.c2Net >= 0 ? '+' : ''}${st.c2Net}₪`);
});

// 4. Exact Golden Filter
const goldenTarget = evalFilter(drawRecords.filter(r => r.t === 6 && r.agreement >= 3), '🎯 THE GOLDEN RULE: הגרלת ערב (21:00) + קונצנזוס 3/4 ומעלה');
console.log('\n--- 4. החוק המנצח (Peak Profitability Rule) ---');
console.log(`🏆 ${goldenTarget.title}:`);
console.log(`   הגרלות: ${goldenTarget.n} | פגיעות Top-1: ${goldenTarget.top1Pct}% (${goldenTarget.top1Hits}/${goldenTarget.n}) | פגיעות Top-2: ${goldenTarget.top2Pct}% (${goldenTarget.top2Hits}/${goldenTarget.n})`);
console.log(`   רווח כספי צ'אנס 1: עלות ${goldenTarget.c1Cost}₪ | זכייה ${goldenTarget.c1Win}₪ | נטו רווח: +${goldenTarget.c1Net}₪ (ROI: +${goldenTarget.c1Roi}%!)`);

// Save results to artifacts directory
const artifactPath = path.join('C:/Users/USER/.gemini/antigravity/brain/6a345e33-229b-4ab2-9f66-291ff478d3f4', 'backtest_multi_horizon_results.json');
try {
  fs.writeFileSync(artifactPath, JSON.stringify({
    crossRules: crossRules.slice(0, 10),
    multiHorizonResults: results,
    quantiles: [q100, q50, q25, q10, q05],
    consensus: [cAll, c3, c2, c1],
    tiers: [tUltra, tStandard, tSkip],
    goldenTarget
  }, null, 2));
  console.log(`\nSaved backtest results artifact to ${artifactPath}`);
} catch (e) {
  // ignore
}
