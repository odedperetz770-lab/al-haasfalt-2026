const fs = require('fs');

const data = JSON.parse(fs.readFileSync('public/odeon/data/full_history.json', 'utf8'));
const CARDS = ['7', '8', '9', '10', 'J', 'Q', 'K', 'A'];
const SUIT_NAMES = ['תלתן ♣', 'יהלום ♦', 'לב ♥', 'עלה ♠'];

// counts[srcSuit][srcCardIdx][dstSuit][dstCardIdx]
const counts = Array.from({length: 4}, () =>
  Array.from({length: 8}, () =>
    Array.from({length: 4}, () =>
      Array.from({length: 8}, () => 0)
    )
  )
);
const totals = Array.from({length: 4}, () =>
  Array.from({length: 8}, () =>
    Array.from({length: 4}, () => 0)
  )
);

let totalTransitions = 0;
let totalDaysWithTransitions = 0;

data.days.forEach(day => {
  const draws = day.draws;
  if (!Array.isArray(draws) || draws.length < 2) return;
  totalDaysWithTransitions++;

  for (let t = 1; t < draws.length; t++) {
    const prev = draws[t - 1];
    const curr = draws[t];
    if (!prev || !curr || prev.length < 4 || curr.length < 4) continue;
    totalTransitions++;
    for (let s1 = 0; s1 < 4; s1++) {
      const c1Idx = CARDS.indexOf(prev[s1]);
      if (c1Idx < 0) continue;
      for (let s2 = 0; s2 < 4; s2++) {
        if (s1 === s2) continue; // cross-suit only
        const c2Idx = CARDS.indexOf(curr[s2]);
        if (c2Idx < 0) continue;
        counts[s1][c1Idx][s2][c2Idx]++;
        totals[s1][c1Idx][s2]++;
      }
    }
  }
});

console.log('Total days with multiple draws:', totalDaysWithTransitions);
console.log('Total intra-day transitions scanned:', totalTransitions);

const rules = [];

for (let s1 = 0; s1 < 4; s1++) {
  for (let c1 = 0; c1 < 8; c1++) {
    for (let s2 = 0; s2 < 4; s2++) {
      if (s1 === s2) continue;
      const N = totals[s1][c1][s2];
      if (N < 50) continue;
      for (let c2 = 0; c2 < 8; c2++) {
        const count = counts[s1][c1][s2][c2];
        const rawProb = count / N;
        const smoothedProb = (count + 1) / (N + 8); // Bayesian / Laplace with prior = 1/8
        const lift = rawProb / 0.125;
        rules.push({
          srcSuit: SUIT_NAMES[s1],
          srcCard: CARDS[c1],
          dstSuit: SUIT_NAMES[s2],
          dstCard: CARDS[c2],
          count,
          total: N,
          rawProb,
          smoothedProb,
          lift
        });
      }
    }
  }
}

rules.sort((a, b) => b.smoothedProb - a.smoothedProb);
console.log('\n=== TOP 15 STRONGEST CROSS-SUIT LAG-1 RULES (MIFAL HAPAIS HISTORY) ===');
rules.slice(0, 15).forEach((r, i) => {
  console.log(`${(i + 1).toString().padStart(2)}. [${r.srcSuit} ${r.srcCard}] (t-1) -> [${r.dstSuit} ${r.dstCard}] (t) | מוחלק: ${(r.smoothedProb * 100).toFixed(2)}% | אמת: ${(r.rawProb * 100).toFixed(2)}% | מופעים: ${r.count}/${r.total} | Lift: ${r.lift.toFixed(2)}x`);
});
