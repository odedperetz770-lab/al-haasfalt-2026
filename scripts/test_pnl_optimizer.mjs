import fs from 'fs';
import path from 'path';

// Load files
const enginePath = path.resolve('public/odeon/predictionEngine.js');
const engineContent = fs.readFileSync(enginePath, 'utf8');

// Evaluate engine in a safe scope
const mockWindow = {};
const fn = new Function('window', 'module', 'exports', engineContent);
const mockModule = { exports: {} };
fn(mockWindow, mockModule, mockModule.exports);
const engine = mockWindow.OdeonPredictionEngine || mockModule.exports;

const history = JSON.parse(fs.readFileSync('public/odeon/data/full_history.json', 'utf8'));
const latest = JSON.parse(fs.readFileSync('public/data/latest-draws.json', 'utf8'));

const drawsToday = [...latest.today_draws].reverse(); // chronological 09:00 to 21:00
console.log('Total completed draws today:', drawsToday.length);

const SUITS = [
  { name: 'תלתן', symbol: '♣' },
  { name: 'יהלום', symbol: '♦' },
  { name: 'לב', symbol: '♥' },
  { name: 'עלה', symbol: '♠' }
];

let cumC1_Direct_Net = 0;
let cumC1_Hedge_Net = 0;
let cumC2_Net = 0;
let cumC4_5_Net = 0;

drawsToday.forEach((d, idx) => {
  const actual = d.cards;
  const prior = drawsToday.slice(0, idx).map(x => x.cards);
  
  const res = engine.calculatePrediction({
    todayDraws: prior,
    historyData: history
  });

  const ranked = res.suitsData.map((s, sIdx) => ({
    suitIdx: sIdx,
    name: SUITS[sIdx].name,
    symbol: SUITS[sIdx].symbol,
    score: s.dominanceScore !== undefined ? s.dominanceScore : (s.top1 ? s.top1.prob : 0),
    top1: s.top1.card,
    top2: s.top2.card,
    actual: actual[sIdx]
  })).sort((a, b) => b.score - a.score);

  const s1 = ranked[0];
  const s2 = ranked[1];

  // Chance 1 Direct (5 NIS)
  const s1_hit1 = (s1.actual === s1.top1);
  const s1_hit2 = (s1.actual === s1.top2);
  const c1_direct_win = s1_hit1 ? 25 : 0;
  const c1_direct_net = c1_direct_win - 5;
  cumC1_Direct_Net += c1_direct_net;

  // Chance 1 Hedge (10 NIS top1 + 5 NIS top2 = 15 NIS)
  const c1_hedge_win = s1_hit1 ? 50 : (s1_hit2 ? 25 : 0);
  const c1_hedge_net = c1_hedge_win - 15;
  cumC1_Hedge_Net += c1_hedge_net;

  // Chance 2 (on s1 and s2 Top-1)
  const s2_hit1 = (s2.actual === s2.top1);
  let c2_hits = (s1_hit1 ? 1 : 0) + (s2_hit1 ? 1 : 0);
  let c2_win = c2_hits === 2 ? 150 : (c2_hits === 1 ? 2.5 : 0);
  let c2_net = c2_win - 5;
  cumC2_Net += c2_net;

  // Chance 4 Top-1 hits
  let c4_hits = 0;
  res.suitsData.forEach((s, sIdx) => {
    if (actual[sIdx] === s.top1.card) c4_hits++;
  });
  const c4_mult = c4_hits === 4 ? 2000 : (c4_hits === 3 ? 60 : (c4_hits === 2 ? 2.5 : (c4_hits === 1 ? 0.2 : 0)));
  const c4_win5 = 5 * c4_mult;
  const c4_net5 = c4_win5 - 5;
  cumC4_5_Net += c4_net5;

  console.log(`Draw #${d.draw_id} (${d.draw_time}):`);
  console.log(`  Actual: ${actual.join(' ')}`);
  console.log(`  Sniper #1: ${s1.symbol} (${s1.name}) Top-1: ${s1.top1}, Top-2: ${s1.top2} -> Actual: ${s1.actual} [Hit1: ${s1_hit1}, Hit2: ${s1_hit2}]`);
  console.log(`  Sniper #2: ${s2.symbol} (${s2.name}) Top-1: ${s2.top1}, Top-2: ${s2.top2} -> Actual: ${s2.actual} [Hit1: ${s2_hit1}]`);
  console.log(`  C1 Direct (5 NIS): ${c1_direct_net >= 0 ? '+' : ''}${c1_direct_net} NIS | C1 Hedge (15 NIS): ${c1_hedge_net >= 0 ? '+' : ''}${c1_hedge_net} NIS`);
  console.log(`  C2 (5 NIS, ${c2_hits}/2 hits): ${c2_net >= 0 ? '+' : ''}${c2_net} NIS`);
  console.log(`  C4 (5 NIS, ${c4_hits}/4 hits): ${c4_net5 >= 0 ? '+' : ''}${c4_net5} NIS`);
});

console.log('====================================');
console.log(`Total C1 Direct Net: ${cumC1_Direct_Net >= 0 ? '+' : ''}${cumC1_Direct_Net} NIS`);
console.log(`Total C1 Hedge Net: ${cumC1_Hedge_Net >= 0 ? '+' : ''}${cumC1_Hedge_Net} NIS`);
console.log(`Total C2 Net: ${cumC2_Net >= 0 ? '+' : ''}${cumC2_Net} NIS`);
console.log(`Total C4 5 NIS Net: ${cumC4_5_Net >= 0 ? '+' : ''}${cumC4_5_Net} NIS`);

