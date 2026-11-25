const fs = require('fs');

const data = JSON.parse(fs.readFileSync('public/odeon/data/full_history.json', 'utf8'));
const CARDS = ['7', '8', '9', '10', 'J', 'Q', 'K', 'A'];
const SUIT_NAMES = ['תלתן ♣', 'יהלום ♦', 'לב ♥', 'עלה ♠'];

// Let's test the cross-suit transition matrix and calculateCrossSuitTriggerScores logic
const counts = Array.from({ length: 4 }, () =>
  Array.from({ length: 8 }, () =>
    Array.from({ length: 4 }, () =>
      Array.from({ length: 8 }, () => 0)
    )
  )
);
const totals = Array.from({ length: 4 }, () =>
  Array.from({ length: 8 }, () =>
    Array.from({ length: 4 }, () => 0)
  )
);

data.days.forEach(day => {
  const draws = day.draws;
  if (!Array.isArray(draws) || draws.length < 2) return;
  for (let t = 1; t < draws.length; t++) {
    const prev = draws[t - 1];
    const curr = draws[t];
    if (!prev || !curr || prev.length < 4 || curr.length < 4) continue;
    for (let s1 = 0; s1 < 4; s1++) {
      const c1Idx = CARDS.indexOf(prev[s1]);
      if (c1Idx < 0) continue;
      for (let s2 = 0; s2 < 4; s2++) {
        if (s1 === s2) continue;
        const c2Idx = CARDS.indexOf(curr[s2]);
        if (c2Idx < 0) continue;
        counts[s1][c1Idx][s2][c2Idx]++;
        totals[s1][c1Idx][s2]++;
      }
    }
  }
});

// Build matrix with Laplace smoothing: P = (count + 1) / (N + 8)
// matrix[srcSuit][srcCardIdx][dstSuit][dstCardIdx] = prob
const matrix = Array.from({ length: 4 }, (_, s1) =>
  Array.from({ length: 8 }, (_, c1) =>
    Array.from({ length: 4 }, (_, s2) => {
      if (s1 === s2) return null;
      const N = totals[s1][c1][s2];
      return Array.from({ length: 8 }, (_, c2) => {
        const count = counts[s1][c1][s2][c2];
        return (count + 1) / (N + 8);
      });
    })
  )
);

function calculateCrossSuitTriggerScores(targetSuitIdx, prevDraw, crossMatrix) {
  if (!prevDraw || prevDraw.length < 4) {
    return {
      scores: CARDS.map(() => 0.125),
      topTrigger: null,
      sourceDetails: []
    };
  }

  const BASELINE = 0.125;
  const targetScores = Array(8).fill(0);
  let totalSuitWeight = 0;
  const sourceDetails = [];

  for (let otherSuitIdx = 0; otherSuitIdx < 4; otherSuitIdx++) {
    if (otherSuitIdx === targetSuitIdx) continue;
    const srcCard = prevDraw[otherSuitIdx];
    const srcCardIdx = CARDS.indexOf(srcCard);
    if (srcCardIdx < 0) continue;

    const probVector = crossMatrix[otherSuitIdx][srcCardIdx][targetSuitIdx];
    if (!probVector) continue;

    // Calculate max lift or deviation from baseline
    let maxLift = 0;
    let maxCardIdx = 0;
    let devSum = 0;
    for (let c = 0; c < 8; c++) {
      const p = probVector[c];
      const lift = p / BASELINE;
      if (lift > maxLift) {
        maxLift = lift;
        maxCardIdx = c;
      }
      devSum += Math.abs(p - BASELINE);
    }

    // Weight by information deviation (or max lift)
    // Stronger deviation = higher information gain
    const suitWeight = Math.max(0.1, devSum * 10);
    totalSuitWeight += suitWeight;

    for (let c = 0; c < 8; c++) {
      targetScores[c] += probVector[c] * suitWeight;
    }

    sourceDetails.push({
      srcSuit: SUIT_NAMES[otherSuitIdx],
      srcCard,
      bestDstCard: CARDS[maxCardIdx],
      maxLift,
      maxProb: probVector[maxCardIdx],
      devSum,
      suitWeight
    });
  }

  // Normalize scores
  const sum = targetScores.reduce((a, b) => a + b, 0);
  const normalized = sum > 0 ? targetScores.map(v => v / sum) : CARDS.map(() => 0.125);

  // Find top trigger rule
  sourceDetails.sort((a, b) => b.maxProb - a.maxProb);
  const bestTrigger = sourceDetails.length > 0 ? sourceDetails[0] : null;
  const topTriggerStr = bestTrigger
    ? `${bestTrigger.srcSuit} ${bestTrigger.srcCard} -> ${SUIT_NAMES[targetSuitIdx]} ${bestTrigger.bestDstCard} (${(bestTrigger.maxProb * 100).toFixed(1)}%)`
    : null;

  return {
    scores: normalized,
    topTrigger: topTriggerStr,
    sourceDetails
  };
}

// Test with draw #53896: ['8', '7', 'A', '10']
const samplePrevDraw = ['8', '7', 'A', '10'];
console.log('Testing calculateCrossSuitTriggerScores with prevDraw:', samplePrevDraw);
for (let targetSuit = 0; targetSuit < 4; targetSuit++) {
  const res = calculateCrossSuitTriggerScores(targetSuit, samplePrevDraw, matrix);
  console.log(`\nTarget Suit: ${SUIT_NAMES[targetSuit]}`);
  console.log(`Top Trigger: ${res.topTrigger}`);
  console.log(`Scores:`, res.scores.map((s, i) => `${CARDS[i]}: ${(s * 100).toFixed(1)}%`).join(', '));
}

