const fs = require('fs');

const data = JSON.parse(fs.readFileSync('public/data/full_history.json', 'utf8'));

const CARDS = ['7', '8', '9', '10', 'J', 'Q', 'K', 'A'];
const SUITS = [
  { name: 'תלתן', symbol: '♣' },
  { name: 'יהלום', symbol: '♦' },
  { name: 'לב', symbol: '♥' },
  { name: 'עלה', symbol: '♠' }
];

const chronologicalDraws = [];
for (let i = data.days.length - 1; i >= 0; i--) {
  const day = data.days[i];
  if (Array.isArray(day.draws)) {
    for (const d of day.draws) {
      if (Array.isArray(d) && d.length === 4) {
        chronologicalDraws.push(d.map(c => String(c).toUpperCase()));
      }
    }
  }
}

// 4 suits x 8 cards x 4 suits x 8 cards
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

for (let t = 1; t < chronologicalDraws.length; t++) {
  const prev = chronologicalDraws[t - 1];
  const cur = chronologicalDraws[t];
  for (let s1 = 0; s1 < 4; s1++) {
    const c1 = CARDS.indexOf(prev[s1]);
    if (c1 < 0) continue;
    for (let s2 = 0; s2 < 4; s2++) {
      if (s1 === s2) continue; // cross-suit only
      const c2 = CARDS.indexOf(cur[s2]);
      if (c2 < 0) continue;
      counts[s1][c1][s2][c2]++;
      totals[s1][c1][s2]++;
    }
  }
}

const rules = [];
for (let s1 = 0; s1 < 4; s1++) {
  for (let c1 = 0; c1 < 8; c1++) {
    for (let s2 = 0; s2 < 4; s2++) {
      if (s1 === s2) continue;
      const total = totals[s1][c1][s2];
      if (total < 500) continue; // statistical significance
      for (let c2 = 0; c2 < 8; c2++) {
        const count = counts[s1][c1][s2][c2];
        const prob = count / total;
        const lift = (prob / 0.125 - 1) * 100;
        rules.push({
          srcSuit: SUITS[s1],
          srcCard: CARDS[c1],
          dstSuit: SUITS[s2],
          dstCard: CARDS[c2],
          count,
          total,
          probNum: prob,
          prob: (prob * 100).toFixed(2),
          lift: lift.toFixed(2)
        });
      }
    }
  }
}

rules.sort((a, b) => b.probNum - a.probNum);

console.log('TOP 15 CROSS-SUIT RULES ACROSS 50,896 DRAWS:');
rules.slice(0, 15).forEach((r, idx) => {
  console.log(`#${idx + 1}: ${r.srcSuit.symbol}${r.srcCard} (${r.srcSuit.name}) -> ${r.dstSuit.symbol}${r.dstCard} (${r.dstSuit.name}) | ${r.count}/${r.total} מופעים | ${r.prob}% (Lift: +${r.lift}% מעל 12.5%)`);
});

