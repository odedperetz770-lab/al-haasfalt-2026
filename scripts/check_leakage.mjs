import fs from 'fs';

async function check() {
  await import('../public/odeon/predictionEngine.js');
  const engine = globalThis.OdeonPredictionEngine;
  const historyData = JSON.parse(fs.readFileSync('public/odeon/data/full_history.json', 'utf8'));

  const dayDraws6 = [
    ['8', 'Q', '8', '8'],
    ['10', '7', '7', 'Q'],
    ['K', '8', '8', '9'],
    ['10', '7', 'Q', '7'],
    ['9', 'A', '7', '9'],
    ['8', '7', 'A', '10']
  ];

  const pred6 = engine.calculatePrediction({
    todayDraws: dayDraws6,
    historyData
  });

  console.log('Prediction using 6 prior draws (#53891-#53896) to predict #53897:');
  pred6.suitsData.forEach((s) => {
    console.log(s.symbol + ' ' + s.name + ': Top1=' + s.top1.card + ' (' + s.top1.probPct + '%), Top2=' + s.top2.card + ' (' + s.top2.probPct + '%), Combined=' + s.combinedPct + '%');
  });

  const dayDraws7 = [
    ...dayDraws6,
    ['J', 'A', 'Q', 'J'] // #53897 actual result!
  ];

  const pred7 = engine.calculatePrediction({
    todayDraws: dayDraws7,
    historyData
  });

  console.log('\nPrediction using ALL 7 draws (DATA LEAKAGE when predicting #53897, or predicting #53898):');
  pred7.suitsData.forEach((s) => {
    console.log(s.symbol + ' ' + s.name + ': Top1=' + s.top1.card + ' (' + s.top1.probPct + '%), Top2=' + s.top2.card + ' (' + s.top2.probPct + '%), Combined=' + s.combinedPct + '%');
  });
}

check().catch(console.error);

