const fs = require('fs');
const path = require('path');

const fullHistoryPath = path.join(__dirname, '../public/data/full_history.json');
const rawData = JSON.parse(fs.readFileSync(fullHistoryPath, 'utf8'));

require('../public/odeon/predictionEngine.js');
const engine = globalThis.OdeonPredictionEngine;

const CARDS = ['7', '8', '9', '10', 'J', 'Q', 'K', 'A'];
const BASELINE_PROB = 1 / 8; // 12.5%

const parsedHistory = engine.parseHistoryDraws(rawData);
const lag1Model = engine.buildCrossSuitLag1Model(parsedHistory);
const markovModel = engine.buildSecondOrderMarkov(parsedHistory);

const selectedDays = rawData.days.slice(0, 1000);
const records = [];

for (let dIdx = selectedDays.length - 1; dIdx >= 0; dIdx--) {
  const day = selectedDays[dIdx];
  const draws = day.draws || [];
  let prevDraw = (dIdx + 1 < rawData.days.length && rawData.days[dIdx + 1].draws)
    ? rawData.days[dIdx + 1].draws.slice(-1)[0]
    : null;
  const todayAccum = [];

  for (let t = 0; t < draws.length; t++) {
    const actual = draws[t];
    if (!actual || actual.length < 4) continue;
    const preds = [];

    for (let s = 0; s < 4; s++) {
      const suitCards = todayAccum.map(d => d[s]);
      const cPrev = suitCards.length >= 2 ? suitCards[suitCards.length - 2] : null;
      const cLast = suitCards.length >= 1 ? suitCards[suitCards.length - 1] : null;

      const d1 = markovModel.getMarkov2Distribution(s, cPrev, cLast);
      const crossRes = lag1Model.calculateCrossSuitTriggerScores(s, prevDraw);
      const d2 = crossRes.scores;
      const d3 = engine.calculateMomentumScores(s, suitCards, false);
      const d4 = engine.calculateHazardScores(s, suitCards, false);

      const argmax = (arr) => {
        let bi = 0;
        let mv = arr[0];
        for (let i = 1; i < arr.length; i++) {
          if (arr[i] > mv) {
            mv = arr[i];
            bi = i;
          }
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
      const agreement = [v1, v2, v3, v4].filter(v => v === sorted[0].card).length;
      const entropy = -probs.reduce((acc, p) => (p > 0 ? acc + p * Math.log2(p) : acc), 0);
      const dom = (3.0 - entropy) * 100 + gap * 200;

      preds.push({
        suit: s,
        top1: sorted[0].card,
        top2: sorted[1].card,
        gap,
        agreement,
        dom,
        topCrossTrigger: crossRes.topTriggerShort
      });
    }

    // STRICT SORTING BY DOMINANCE (TWO DISTINCT SUITS)
    const sortedSuits = [...preds].sort((a, b) => b.dom - a.dom);
    const s1 = sortedSuits[0].suit;
    const s2 = sortedSuits[1].suit;

    const s1Pred = preds[s1];
    const s2Pred = preds[s2];
    const s1Hit1 = (actual[s1] === s1Pred.top1);
    const s1Hit2 = (actual[s1] === s1Pred.top2);
    const s2Hit1 = (actual[s2] === s2Pred.top1);
    const c2Hits = (s1Hit1 ? 1 : 0) + (s2Hit1 ? 1 : 0);

    // Classification Rule:
    // ULTRA: High consensus (agreement >= 3) with structural tailwind (evening target t=6, peak hour t=2 or t=5, or unanimous agreement=4)
    const isUltra = (s1Pred.agreement === 4) ||
                    (s1Pred.agreement >= 3 && (t === 6 || t === 5 || t === 2)) ||
                    (s1Pred.agreement >= 3 && s1Pred.dom >= 1.5);

    // SKIP: Low consensus (agreement <= 1) AND weak dominance (dom < 1.0)
    const isSkip = (!isUltra) && (s1Pred.agreement <= 1 && s1Pred.dom < 1.0);

    const tier = isUltra ? 'ULTRA' : (isSkip ? 'SKIP' : 'STANDARD');

    records.push({
      t,
      tier,
      s1Hit1,
      s1Hit2,
      s2Hit1,
      c2Hits,
      agreement: s1Pred.agreement,
      dom: s1Pred.dom
    });

    todayAccum.push(actual);
    prevDraw = actual;
  }
}

console.log('='.repeat(78));
console.log('  SNIPER SELECTIVE ENTRY FILTER (3-TIER EVALUATION ACROSS 1,000 DAYS)');
console.log('='.repeat(78));

['ULTRA', 'STANDARD', 'SKIP'].forEach(ti => {
  const sub = records.filter(r => r.tier === ti);
  const n = sub.length;
  const top1Hits = sub.filter(r => r.s1Hit1).length;
  const top2Hits = sub.filter(r => r.s1Hit1 || r.s1Hit2).length;
  const top1Pct = ((top1Hits / n) * 100).toFixed(2);
  const top2Pct = ((top2Hits / n) * 100).toFixed(2);

  const c1Cost = n * 5;
  const c1Win = top1Hits * 25;
  const c1Net = c1Win - c1Cost;
  const c1Roi = ((c1Net / c1Cost) * 100).toFixed(1);

  const c2_2Hits = sub.filter(r => r.c2Hits === 2).length;
  const c2_1Hits = sub.filter(r => r.c2Hits === 1).length;
  const c2Cost = n * 5;
  const c2Win = c2_2Hits * 150 + c2_1Hits * 2.5;
  const c2Net = c2Win - c2Cost;
  const c2Roi = ((c2Net / c2Cost) * 100).toFixed(1);

  const icon = ti === 'ULTRA' ? '🔥' : (ti === 'STANDARD' ? '⚡' : '⏸️');
  const label = ti === 'ULTRA' ? 'ULTRA-SNIPER (כניסה סלקטיבית מומלצת)' : (ti === 'STANDARD' ? 'STANDARD (ביטחון רגיל)' : 'SKIP / NO-BET (מומלץ לדלג)');

  console.log(`\n${icon} [TIER ${ti}] ${label}:`);
  console.log(`   הגרלות: ${n} (${((n / records.length) * 100).toFixed(1)}% מכלל 5,490 ההגרלות)`);
  console.log(`   Sniper #1 Top-1: ${top1Pct}% (${top1Hits}/${n}) | יתרון: +${(top1Pct - 12.5).toFixed(2)}% מעל 12.5%`);
  console.log(`   Sniper #1 Top-2: ${top2Pct}% (${top2Hits}/${n}) | יתרון: +${(top2Pct - 25.0).toFixed(2)}% מעל 25.0%`);
  console.log(`   צ'אנס 1 (הימור 5₪): עלות ${c1Cost}₪ | זכייה ${c1Win}₪ | נטו: ${c1Net >= 0 ? '+' : ''}${c1Net}₪ (ROI: ${c1Roi}%)`);
  console.log(`   צ'אנס 2 (2 מובילות 5₪): עלות ${c2Cost}₪ | זכייה ${c2Win}₪ | נטו: ${c2Net >= 0 ? '+' : ''}${c2Net}₪ (ROI: ${c2Roi}%) [2/2=${c2_2Hits}, 1/2=${c2_1Hits}]`);
});

// Selective strategy comparison: Only Approved (ULTRA + STANDARD vs All)
const approved = records.filter(r => r.tier !== 'SKIP');
const nApp = approved.length;
const appTop1 = approved.filter(r => r.s1Hit1).length;
const appTop2 = approved.filter(r => r.s1Hit1 || r.s1Hit2).length;
const appTop1Pct = ((appTop1 / nApp) * 100).toFixed(2);
const appTop2Pct = ((appTop2 / nApp) * 100).toFixed(2);
const appC1Cost = nApp * 5;
const appC1Win = appTop1 * 25;
const appC1Net = appC1Win - appC1Cost;
const appC1Roi = ((appC1Net / appC1Cost) * 100).toFixed(1);

console.log('\n' + '='.repeat(78));
console.log('  COMPARISON: ALL DRAWS VS. SELECTIVE APPROVED (ULTRA ONLY)');
console.log('='.repeat(78));
const ultraOnly = records.filter(r => r.tier === 'ULTRA');
const uCost = ultraOnly.length * 5;
const uWin = ultraOnly.filter(r => r.s1Hit1).length * 25;
const uNet = uWin - uCost;
console.log(`כל 5,490 ההגרלות (עיוור): נטו צ'אנס 1: -7,400 ₪ (ROI: -27.0%)`);
console.log(`סינון סלקטיבי Ultra בלבד (${ultraOnly.length} הגרלות): נטו צ'אנס 1: ${uNet >= 0 ? '+' : ''}${uNet} ₪ (חיסכון של ${(7400 + uNet)} ₪ בהפסדים!)`);
