const fs = require('fs');
const path = require('path');

// 1. Read Chance.csv
const csvPath = path.join(__dirname, '..', 'public', 'odeon', 'Chance.csv');
const lines = fs.readFileSync(csvPath, 'utf8').split(/\r?\n/).filter(l => l.trim().length > 0);

const daysMap = new Map();
for (let i = 1; i < lines.length; i++) {
  const parts = lines[i].split(',').map(s => s.trim());
  if (parts.length < 6) continue;
  const [date, drawNum, c1, c2, c3, c4] = parts;
  if (!date || !drawNum || isNaN(Number(drawNum))) continue;
  if (!daysMap.has(date)) {
    daysMap.set(date, []);
  }
  // In Chance.csv: c1=Clubs, c2=Diamonds, c3=Hearts, c4=Spades
  // ODEON UI suit order: [Spades, Hearts, Diamonds, Clubs]
  daysMap.get(date).push({
    drawNum: Number(drawNum),
    cards: [c4, c3, c2, c1]
  });
}

const dayNames = ['ראשון', 'שני', 'שלישי', 'רביעי', 'חמישי', 'שישי', 'שבת'];
function getDayName(dStr) {
  const [d, m, y] = dStr.split('/').map(Number);
  const dt = new Date(y, m - 1, d);
  return 'יום ' + dayNames[dt.getDay()];
}

const CARDS = ['7', '8', '9', '10', 'J', 'Q', 'K', 'A'];

function getDayScheduleInfo(dStr) {
  const [d, m, y] = dStr.split('/').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d, 12, 0, 0));
  const dow = dt.getUTCDay();
  if (dow === 5) {
    return { dayType: 'FRIDAY', expectedCount: 3, times: ['10:00', '12:00', '14:00'] };
  }
  if (dow === 6) {
    return { dayType: 'SATURDAY', expectedCount: 2, times: ['21:30', '23:30'] };
  }
  return {
    dayType: 'WEEKDAY',
    expectedCount: 7,
    times: ['09:00', '11:00', '13:00', '15:00', '17:00', '19:00', '21:00']
  };
}

// Collect all complete days according to each day's official draw schedule (Sun-Thu=7, Fri=3, Sat=2)
const allCompletedDays = [];
for (const [date, rawDraws] of daysMap.entries()) {
  const sorted = rawDraws.sort((a, b) => a.drawNum - b.drawNum);
  const sched = getDayScheduleInfo(date);
  if (sorted.length >= sched.expectedCount) {
    const dayDraws = sorted.slice(0, sched.expectedCount);
    const inputCount = sched.expectedCount - 1;
    allCompletedDays.push({
      date,
      dayName: getDayName(date),
      dayType: sched.dayType,
      expectedDrawsCount: sched.expectedCount,
      inputDraws: dayDraws.slice(0, inputCount).map((d, idx) => ({
        index: idx + 1,
        time: sched.times[idx],
        drawNum: '#' + d.drawNum,
        cards: d.cards
      })),
      targetDraw: {
        index: sched.expectedCount,
        time: sched.times[inputCount],
        drawNum: '#' + dayDraws[inputCount].drawNum,
        cards: dayDraws[inputCount].cards
      }
    });
  }
}

// Take the most recent 30 complete days
const recent30Days = allCompletedDays.slice(0, 30);

// Train Markov transition matrix across historical days (from penultimate draw to closing draw)
// Shape: [suit][fromCard][toCard]
const markovTransitions = Array.from({ length: 4 }, () =>
  Array.from({ length: 8 }, () => Array(8).fill(1)) // Laplace smoothing
);

allCompletedDays.slice(30).forEach(day => {
  if (!day.inputDraws || day.inputDraws.length === 0) return;
  const prevDraw = day.inputDraws[day.inputDraws.length - 1].cards;
  const targetCards = day.targetDraw.cards;
  for (let s = 0; s < 4; s++) {
    const cPrev = CARDS.indexOf(prevDraw[s]);
    const cTarget = CARDS.indexOf(targetCards[s]);
    if (cPrev !== -1 && cTarget !== -1) {
      markovTransitions[s][cPrev][cTarget]++;
    }
  }
});

// Prediction Engine simulator for backtesting
function predictDay(day) {
  const draws = day.inputDraws.map(d => d.cards);
  const draw6 = draws[draws.length - 1];
  const recencyWeights = [0.4, 0.6, 0.8, 1.2, 1.8, 2.5];

  const top1Result = [];
  const top2Result = [];

  for (let s = 0; s < 4; s++) {
    const cardScores = Array(8).fill(0);

    // Layer A: Drought & Recency
    const cardCounts = Array(8).fill(0);
    draws.forEach((draw, dIdx) => {
      const cIdx = CARDS.indexOf(draw[s]);
      if (cIdx !== -1) {
        cardCounts[cIdx]++;
        cardScores[cIdx] += (recencyWeights[dIdx] || 2.5) * 0.15;
      }
    });
    // Favor cards that are overdue or hot
    for (let c = 0; c < 8; c++) {
      if (cardCounts[c] === 0) cardScores[c] += 1.2; // Overdue
      if (cardCounts[c] >= 2) cardScores[c] += 0.8;  // Hot streak
    }

    // Layer C: Markov transition from Draw 6
    const c6Idx = CARDS.indexOf(draw6[s]);
    if (c6Idx !== -1) {
      const transRow = markovTransitions[s][c6Idx];
      const sumTrans = transRow.reduce((a, b) => a + b, 0);
      for (let c = 0; c < 8; c++) {
        cardScores[c] += (transRow[c] / sumTrans) * 2.5;
      }
    }

    // Rank cards for this suit
    const ranked = CARDS.map((card, idx) => ({ card, score: cardScores[idx] }))
      .sort((a, b) => b.score - a.score);

    top1Result.push(ranked[0].card);
    top2Result.push(ranked[1].card);
  }

  return { top1: top1Result, top2: top2Result };
}

// Compute 30-day performance benchmark on real history
const benchmark30 = recent30Days.map(day => {
  const pred = predictDay(day);
  const actual = day.targetDraw.cards;
  let top1Hits = 0;
  let top2Hits = 0;

  for (let s = 0; s < 4; s++) {
    if (actual[s] === pred.top1[s]) {
      top1Hits++;
      top2Hits++;
    } else if (actual[s] === pred.top2[s]) {
      top2Hits++;
    }
  }

  let status = '';
  if (top1Hits === 4) {
    status = '🏆 פגיעה מושלמת 4/4 סדרות (×2,000)';
  } else if (top1Hits === 3) {
    status = '🥇 פגיעה ב-3 סדרות (Top-1)';
  } else if (top2Hits >= 3) {
    status = `🥈 פגיעה ב-${top2Hits} סדרות (שילוב Top-1/Top-2)`;
  } else if (top1Hits >= 2 || top2Hits >= 2) {
    status = `🥉 פגיעה ב-${Math.max(top1Hits, top2Hits)} סדרות`;
  } else {
    status = '⚠️ פגיעה חלקית (דילוג / קרן הגנה)';
  }

  // Smart Split Financial Simulation
  let cost = 10;
  let returnIls = 0;
  if (top1Hits === 4) returnIls = 10000;
  else if (top1Hits === 3) returnIls = 450;
  else if (top2Hits === 4) returnIls = 300;
  else if (top2Hits === 3) returnIls = 60;
  else if (top1Hits === 2 || top2Hits === 2) returnIls = 15;

  return {
    date: day.date,
    dayName: day.dayName,
    drawId: day.targetDraw.drawNum,
    actual: actual,
    top1: pred.top1,
    top2: pred.top2,
    top1Hits,
    top2Hits,
    status,
    profitIls: returnIls - cost,
    inputDraws: day.inputDraws
  };
});

const output = {
  metadata: {
    generatedAt: new Date().toISOString(),
    source: 'Mifal HaPayis Official Archive (Chance.csv)',
    totalDays: recent30Days.length,
    suitOrder: ['עלה ♠ (Spades)', 'לב ♥ (Hearts)', 'יהלום ♦ (Diamonds)', 'תלתן ♣ (Clubs)']
  },
  days: recent30Days,
  benchmark30
};

// Write to src/data/real_history.json
const srcDataDir = path.join(__dirname, '..', 'src', 'data');
if (!fs.existsSync(srcDataDir)) fs.mkdirSync(srcDataDir, { recursive: true });
fs.writeFileSync(path.join(srcDataDir, 'real_history.json'), JSON.stringify(output, null, 2), 'utf8');

// Write to public/odeon/data/real_history.json
const publicDataDir = path.join(__dirname, '..', 'public', 'odeon', 'data');
if (!fs.existsSync(publicDataDir)) fs.mkdirSync(publicDataDir, { recursive: true });
fs.writeFileSync(path.join(publicDataDir, 'real_history.json'), JSON.stringify(output, null, 2), 'utf8');

console.log('Successfully generated real_history.json in both src/data/ and public/odeon/data/!');
console.log('Total Days:', recent30Days.length);
console.log('First day:', recent30Days[0].date, 'Target draw:', recent30Days[0].targetDraw.drawNum);
console.log('30th day:', recent30Days[29].date, 'Target draw:', recent30Days[29].targetDraw.drawNum);

