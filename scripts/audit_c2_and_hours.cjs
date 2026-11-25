/**
 * AUDIT CHANCE-2 P&L FORMULA & ANALYZE ACCURACY BY DRAW HOUR
 * Direct Terminal Tool
 */
const fs = require('fs');
const path = require('path');

const rawData = JSON.parse(fs.readFileSync(path.join(__dirname, '../public/data/full_history.json'), 'utf8'));
require('../public/odeon/predictionEngine.js');
const engine = globalThis.OdeonPredictionEngine;

const CARDS = ['7', '8', '9', '10', 'J', 'Q', 'K', 'A'];
const parsedHistory = engine.parseHistoryDraws(rawData);
const lag1Model = engine.buildCrossSuitLag1Model(parsedHistory);
const markovModel = engine.buildSecondOrderMarkov(parsedHistory);

const numDays = 1000;
const selectedDays = rawData.days.slice(0, numDays);

console.log('Evaluating 1,000 Days (' + selectedDays.length + ' days in history)...');

const hoursMap = [
  { idx: 0, label: 'הגרלה #1 (09:00)' },
  { idx: 1, label: 'הגרלה #2 (11:00)' },
  { idx: 2, label: 'הגרלה #3 (13:00)' },
  { idx: 3, label: 'הגרלה #4 (15:00)' },
  { idx: 4, label: 'הגרלה #5 (17:00)' },
  { idx: 5, label: 'הגרלה #6 (19:00)' },
  { idx: 6, label: 'הגרלה #7 (21:00)' }
];

const statsByHour = {};
hoursMap.forEach(h => {
  statsByHour[h.idx] = {
    label: h.label,
    total: 0,
    s1Hits: 0,
    s1Top2Hits: 0,
    c3Total: 0,
    c3Hits: 0,
    c3Top2Hits: 0,
    c4Total: 0,
    c4Hits: 0,
    c1Cost: 0,
    c1Win: 0,
    c2Cost: 0,
    c2Win: 0,
    c2_2Hits: 0,
    c2_1Hits: 0,
    c3_c1Cost: 0,
    c3_c1Win: 0,
    c3_c2Cost: 0,
    c3_c2Win: 0,
    c3_c2_2Hits: 0,
    c3_c2_1Hits: 0
  };
});

let grandTotal = 0;
let grandC1Cost = 0, grandC1Win = 0;
let grandC2Cost = 0, grandC2Win = 0;
let grandC2_2Hits = 0, grandC2_1Hits = 0;
let grandC3Total = 0, grandC3Hits = 0;
let grandC3C1Cost = 0, grandC3C1Win = 0;
let grandC3C2Cost = 0, grandC3C2Win = 0;
let grandC3C2_2Hits = 0, grandC3C2_1Hits = 0;

let buggyC2Win = 0;
let buggyC2_2Hits = 0;
let buggyC2_1Hits = 0;
let buggySameSuitCount = 0;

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

    const statIdx = Math.min(t, 6);
    const stat = statsByHour[statIdx];
    stat.total++;
    grandTotal++;

    const suitPreds = [];

    let buggy_bestDom = -999;
    let buggy_s1 = 0;
    let buggy_s2 = 1;

    for (let s = 0; s < 4; s++) {
      const suitTodayCards = todayAccumulatedDraws.map(d => d[s]);
      const cPrev = suitTodayCards.length >= 2 ? suitTodayCards[suitTodayCards.length - 2] : null;
      const cLast = suitTodayCards.length >= 1 ? suitTodayCards[suitTodayCards.length - 1] : null;

      const d1_markov = markovModel.getMarkov2Distribution(s, cPrev, cLast);
      const crossRes = lag1Model.calculateCrossSuitTriggerScores(s, prevDraw);
      const d2_lag1 = crossRes.scores;
      const d3_momentum = engine.calculateMomentumScores(s, suitTodayCards, false);
      const d4_hazard = engine.calculateHazardScores(s, suitTodayCards, false);

      const argmax = (arr) => {
        let mv = arr[0], bi = 0;
        for (let i = 1; i < arr.length; i++) {
          if (arr[i] > mv) { mv = arr[i]; bi = i; }
        }
        return CARDS[bi];
      };

      const v1 = argmax(d1_markov);
      const v2 = argmax(d2_lag1);
      const v3 = argmax(d3_momentum);
      const v4 = argmax(d4_hazard);

      const wMarkov = 0.35, wLag1 = 0.25, wMom = 0.15, wHaz = 0.25;
      const scores = CARDS.map((_, cIdx) => 
        wMarkov * d1_markov[cIdx] +
        wLag1 * d2_lag1[cIdx] +
        wMom * d3_momentum[cIdx] +
        wHaz * d4_hazard[cIdx]
      );
      const probs = engine.normalizeScores(scores);
      const sorted = CARDS.map((card, cIdx) => ({ card, prob: probs[cIdx] })).sort((a, b) => b.prob - a.prob);

      const top1Card = sorted[0].card;
      const top2Card = sorted[1].card;
      const gap = sorted[0].prob - sorted[1].prob;
      const agreement = [v1, v2, v3, v4].filter(v => v === sorted[0].card).length;
      const entropy = -probs.reduce((acc, p) => (p > 0 ? acc + p * Math.log2(p) : acc), 0);
      const domScore = (3.0 - entropy) * 100 + gap * 200;

      if (domScore > buggy_bestDom) {
        buggy_bestDom = domScore;
        buggy_s2 = buggy_s1;
        buggy_s1 = s;
      }

      suitPreds.push({
        suit: s,
        top1: top1Card,
        top2: top2Card,
        agreement,
        domScore
      });
    }

    if (buggy_s1 === buggy_s2) buggySameSuitCount++;
    const bHit1 = (actual[buggy_s1] === suitPreds[buggy_s1].top1);
    const bHit2 = (actual[buggy_s2] === suitPreds[buggy_s2].top1);
    const bHits = (bHit1 ? 1 : 0) + (bHit2 ? 1 : 0);
    if (bHits === 2) {
      buggyC2Win += 150;
      buggyC2_2Hits++;
    } else if (bHits === 1) {
      buggyC2Win += 2.5;
      buggyC2_1Hits++;
    }

    const sortedSuits = [...suitPreds].sort((a, b) => b.domScore - a.domScore);
    const s1 = sortedSuits[0].suit;
    const s2 = sortedSuits[1].suit;

    const s1Pred = suitPreds[s1];
    const s2Pred = suitPreds[s2];
    const s1Hit1 = (actual[s1] === s1Pred.top1);
    const s1Hit2 = (actual[s1] === s1Pred.top2);
    const s2Hit1 = (actual[s2] === s2Pred.top1);
    const c2Hits = (s1Hit1 ? 1 : 0) + (s2Hit1 ? 1 : 0);

    if (s1Hit1) stat.s1Hits++;
    if (s1Hit1 || s1Hit2) stat.s1Top2Hits++;

    stat.c1Cost += 5;
    grandC1Cost += 5;
    if (s1Hit1) {
      stat.c1Win += 25;
      grandC1Win += 25;
    }

    stat.c2Cost += 5;
    grandC2Cost += 5;
    if (c2Hits === 2) {
      stat.c2Win += 150;
      stat.c2_2Hits++;
      grandC2_2Hits++;
      grandC2Win += 150;
    } else if (c2Hits === 1) {
      stat.c2Win += 2.5;
      stat.c2_1Hits++;
      grandC2_1Hits++;
      grandC2Win += 2.5;
    }

    if (s1Pred.agreement >= 3) {
      stat.c3Total++;
      grandC3Total++;
      if (s1Hit1) {
        stat.c3Hits++;
        grandC3Hits++;
      }
      if (s1Hit1 || s1Hit2) stat.c3Top2Hits++;

      stat.c3_c1Cost += 5;
      grandC3C1Cost += 5;
      if (s1Hit1) {
        stat.c3_c1Win += 25;
        grandC3C1Win += 25;
      }

      stat.c3_c2Cost += 5;
      grandC3C2Cost += 5;
      if (c2Hits === 2) {
        stat.c3_c2Win += 150;
        stat.c3_c2_2Hits++;
        grandC3C2_2Hits++;
        grandC3C2Win += 150;
      } else if (c2Hits === 1) {
        stat.c3_c2Win += 2.5;
        stat.c3_c2_1Hits++;
        grandC3C2_1Hits++;
        grandC3C2Win += 2.5;
      }
    }

    if (s1Pred.agreement === 4) {
      stat.c4Total++;
      if (s1Hit1) stat.c4Hits++;
    }

    todayAccumulatedDraws.push(actual);
    prevDraw = actual;
  }
}

console.log('\n' + '='.repeat(85));
console.log('PART 1: AUDIT OF CHANCE-2 BUG vs CORRECT CALCULATION (5,490 DRAWS)');
console.log('='.repeat(85));
console.log('Total Draws Evaluated: ' + grandTotal);
console.log('Buggy Selection: Times s1 === s2 (Same Suit evaluated twice!): ' + buggySameSuitCount + ' (' + ((buggySameSuitCount/grandTotal)*100).toFixed(2) + '%)');
console.log('\n--- BUGGY FORMULA (The cause of the +19,555 NIS illusion) ---');
console.log('  Fake 2/2 hits: ' + buggyC2_2Hits + ' (Gross win: ' + (buggyC2_2Hits * 150) + ' ₪)');
console.log('  1/2 hits: ' + buggyC2_1Hits + ' (Gross win: ' + (buggyC2_1Hits * 2.5) + ' ₪)');
console.log('  Total Buggy Winnings: ' + buggyC2Win + ' ₪ | Cost: ' + grandC2Cost + ' ₪');
console.log('  Buggy Net P&L: ' + (buggyC2Win - grandC2Cost >= 0 ? '+' : '') + (buggyC2Win - grandC2Cost) + ' ₪ (ROI: ' + (((buggyC2Win - grandC2Cost)/grandC2Cost)*100).toFixed(1) + '%)');

console.log('\n--- CORRECT FORMULA (Strict 2 distinct suits, Mifal HaPais rules) ---');
const grandC2Net = grandC2Win - grandC2Cost;
const grandC2Roi = ((grandC2Net / grandC2Cost) * 100).toFixed(1);
console.log('  True 2/2 hits (Both suits hit Top-1): ' + grandC2_2Hits + ' (' + ((grandC2_2Hits / grandTotal) * 100).toFixed(2) + '%) -> ' + (grandC2_2Hits * 150) + ' ₪');
console.log('  True 1/2 hits (Only 1 suit hit Top-1): ' + grandC2_1Hits + ' (' + ((grandC2_1Hits / grandTotal) * 100).toFixed(2) + '%) -> ' + (grandC2_1Hits * 2.5) + ' ₪');
console.log('  Total True Winnings: ' + grandC2Win + ' ₪ | Total Cost: ' + grandC2Cost + ' ₪');
console.log('  True Net P&L (All 5,490 draws): ' + (grandC2Net >= 0 ? '+' : '') + grandC2Net + ' ₪ (ROI: ' + grandC2Roi + '%)');

const grandC1Net = grandC1Win - grandC1Cost;
const grandC1Roi = ((grandC1Net / grandC1Cost) * 100).toFixed(1);
console.log('  Comparison with Sniper #1 (צ\'אנס 1): ' + (grandC1Net >= 0 ? '+' : '') + grandC1Net + ' ₪ (ROI: ' + grandC1Roi + '%)');

console.log('\n' + '='.repeat(85));
console.log('PART 2: ACCURACY & P&L BY DRAW HOUR / DRAW INDEX IN DAY');
console.log('='.repeat(85));
console.log('Index | Time | Draws | Top-1 Hits | Top-1 % | Top-2 % | C1 Net (ROI) | C2 Net (ROI) | Aggr>=3 N | Aggr>=3 Top-1 % | Aggr>=3 C1 Net (ROI) | Aggr>=3 C2 Net (ROI)');
console.log('-'.repeat(145));

hoursMap.forEach(h => {
  const s = statsByHour[h.idx];
  const s1Pct = ((s.s1Hits / s.total) * 100).toFixed(2);
  const s1Top2Pct = ((s.s1Top2Hits / s.total) * 100).toFixed(2);
  const c1Net = s.c1Win - s.c1Cost;
  const c1Roi = ((c1Net / s.c1Cost) * 100).toFixed(1);
  const c2Net = s.c2Win - s.c2Cost;
  const c2Roi = ((c2Net / s.c2Cost) * 100).toFixed(1);

  const c3Pct = s.c3Total > 0 ? ((s.c3Hits / s.c3Total) * 100).toFixed(2) : '0.00';
  const c3C1Net = s.c3_c1Win - s.c3_c1Cost;
  const c3C1Roi = s.c3_c1Cost > 0 ? ((c3C1Net / s.c3_c1Cost) * 100).toFixed(1) : '0.0';
  const c3C2Net = s.c3_c2Win - s.c3_c2Cost;
  const c3C2Roi = s.c3_c2Cost > 0 ? ((c3C2Net / s.c3_c2Cost) * 100).toFixed(1) : '0.0';

  console.log(
    ('#' + (h.idx + 1)).padEnd(5) + ' | ' +
    h.label.slice(11).replace(')', '').padEnd(5) + ' | ' +
    String(s.total).padEnd(5) + ' | ' +
    (s.s1Hits + '/' + s.total).padEnd(10) + ' | ' +
    (s1Pct + '%').padEnd(7) + ' | ' +
    (s1Top2Pct + '%').padEnd(7) + ' | ' +
    (c1Net + '₪ (' + c1Roi + '%)').padEnd(12) + ' | ' +
    (c2Net + '₪ (' + c2Roi + '%)').padEnd(12) + ' | ' +
    String(s.c3Total).padEnd(9) + ' | ' +
    (c3Pct + '% (' + s.c3Hits + '/' + s.c3Total + ')').padEnd(16) + ' | ' +
    (c3C1Net + '₪ (' + c3C1Roi + '%)').padEnd(20) + ' | ' +
    (c3C2Net + '₪ (' + c3C2Roi + '%)')
  );
});

console.log('\n--- UNANIMOUS CONSENSUS (4/4 AGREEMENT) BY HOUR ---');
hoursMap.forEach(h => {
  const s = statsByHour[h.idx];
  const c4Pct = s.c4Total > 0 ? ((s.c4Hits / s.c4Total) * 100).toFixed(2) : '0.00';
  console.log('Hour ' + h.label + ': ' + s.c4Hits + '/' + s.c4Total + ' (' + c4Pct + '%)');
});
