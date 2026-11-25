import fs from 'fs';

async function run() {
  await import('../public/odeon/predictionEngine.js');
  const engine = globalThis.OdeonPredictionEngine;
  const historyData = JSON.parse(fs.readFileSync('public/odeon/data/full_history.json', 'utf8'));

  console.log('Testing calculatePrediction with full history (50,898 draws)...');
  const t0 = Date.now();
  const pred = engine.calculatePrediction({
    todayDraws: [
      ['8', 'Q', '8', '8'],
      ['10', '7', '7', 'Q'],
      ['K', '8', '8', '9'],
      ['10', '7', 'Q', '7'],
      ['9', 'A', '7', '9'],
      ['8', '7', 'A', '10'],
      ['J', 'A', 'Q', 'J']
    ],
    historyData
  });
  console.log('First call elapsed time:', Date.now() - t0, 'ms');
  console.log('Predicted ticket 5 ILS:', pred.ticket5Ils);
  console.log('Sniper suit:', pred.sniperSuitName, '(', pred.sniperSuitSymbol, ')');

  pred.suitsData.forEach((s, idx) => {
    console.log(`\nSuit ${s.name} (${s.symbol}):`);
    console.log(`  Top 1: ${s.top1.card} (${s.top1.probPct}%), Top 2: ${s.top2.card} (${s.top2.probPct}%)`);
    console.log(`  topCrossTrigger: ${s.topCrossTrigger}`);
    console.log(`  topCrossTriggerShort: ${s.topCrossTriggerShort}`);
  });

  // Test caching on second run
  const t1 = Date.now();
  engine.calculatePrediction({
    todayDraws: [['8', 'Q', '8', '8']],
    historyData
  });
  console.log('\nCached second call elapsed time:', Date.now() - t1, 'ms');
}

run().catch(console.error);

