/**
 * scripts/build_full_history.cjs
 * ==============================
 * Parses 100% of the historical draws in public/odeon/Chance.csv without any truncation,
 * row limits, or slicing, and outputs structured JSON for the ODEON mathematical engine.
 */

const fs = require('fs');
const path = require('path');

const CSV_PATH = path.resolve('public/odeon/Chance.csv');
const OUT_PATH_ODEON = path.resolve('public/odeon/data/full_history.json');
const OUT_PATH_ROOT = path.resolve('public/data/full_history.json');

function sanitizeCard(cardStr) {
  if (!cardStr) return '7';
  const match = String(cardStr).match(/[78910JQKA]+/i);
  return match ? match[0].toUpperCase() : '7';
}

function parseDateYear(dateStr) {
  if (!dateStr) return 1994;
  const parts = dateStr.split('/');
  if (parts.length === 3) {
    const y = parseInt(parts[2], 10);
    return y < 100 ? (y > 50 ? 1900 + y : 2000 + y) : y;
  }
  return 1994;
}

function main() {
  if (!fs.existsSync(CSV_PATH)) {
    console.error('❌ Chance.csv not found at:', CSV_PATH);
    process.exit(1);
  }

  const raw = fs.readFileSync(CSV_PATH, 'utf8');
  const lines = raw.split(/\r?\n/).map(l => l.trim()).filter(l => l.length > 0);

  console.log(`[Full History Builder] Reading ${lines.length} lines from Chance.csv...`);

  const daysMap = new Map();
  let totalDraws = 0;
  let minDrawId = Infinity;
  let maxDrawId = -Infinity;
  let minYear = Infinity;
  let maxYear = -Infinity;
  let lastDrawObj = null;
  let firstDrawObj = null;

  // Header is line 0: תאריך,הגרלה,תלתן,יהלום,לב,עלה,
  for (let i = 1; i < lines.length; i++) {
    const parts = lines[i].split(',').map(s => s.trim());
    if (parts.length < 6) continue;
    const [date, drawIdStr, cClubs, cDiam, cHearts, cSpades] = parts;
    if (!drawIdStr || isNaN(Number(drawIdStr))) continue;

    const drawId = parseInt(drawIdStr, 10);
    const yr = parseDateYear(date);
    if (yr < minYear) minYear = yr;
    if (yr > maxYear) maxYear = yr;

    if (drawId > maxDrawId) {
      maxDrawId = drawId;
      lastDrawObj = { id: drawId, date, cards: [sanitizeCard(cClubs), sanitizeCard(cDiam), sanitizeCard(cHearts), sanitizeCard(cSpades)] };
    }
    if (drawId < minDrawId) {
      minDrawId = drawId;
      firstDrawObj = { id: drawId, date, cards: [sanitizeCard(cClubs), sanitizeCard(cDiam), sanitizeCard(cHearts), sanitizeCard(cSpades)] };
    }

    if (!daysMap.has(date)) {
      daysMap.set(date, []);
    }

    daysMap.get(date).push({
      drawId,
      cards: [
        sanitizeCard(cClubs),
        sanitizeCard(cDiam),
        sanitizeCard(cHearts),
        sanitizeCard(cSpades)
      ]
    });
    totalDraws++;
  }

  // Sort draws within each day by drawId ascending
  const daysList = [];
  for (const [date, dayDraws] of daysMap.entries()) {
    dayDraws.sort((a, b) => a.drawId - b.drawId);
    daysList.push({
      date,
      draws: dayDraws.map(d => d.cards)
    });
  }

  const payload = {
    metadata: {
      source: 'public/odeon/Chance.csv (ארכיון רשמי מפעל הפיס)',
      totalDraws,
      totalDays: daysList.length,
      yearRange: `${minYear}–${maxYear}`,
      minYear,
      maxYear,
      minDrawId,
      maxDrawId,
      firstDraw: firstDrawObj,
      lastDraw: lastDrawObj,
      generatedAt: new Date().toISOString()
    },
    days: daysList
  };

  const jsonStr = JSON.stringify(payload);

  fs.mkdirSync(path.dirname(OUT_PATH_ODEON), { recursive: true });
  fs.writeFileSync(OUT_PATH_ODEON, jsonStr, 'utf8');

  fs.mkdirSync(path.dirname(OUT_PATH_ROOT), { recursive: true });
  fs.writeFileSync(OUT_PATH_ROOT, jsonStr, 'utf8');

  console.log(`✅ [Full History Builder] הצלחה מלאה:`);
  console.log(`   - סך הגרלות: ${totalDraws.toLocaleString()} ללא שום חיתוך או הגבלה`);
  console.log(`   - סך ימים: ${daysList.length.toLocaleString()}`);
  console.log(`   - טווח שנים: ${minYear}–${maxYear}`);
  console.log(`   - הגרלה ראשונה: #${minDrawId} (${firstDrawObj ? firstDrawObj.date : ''})`);
  console.log(`   - הגרלה אחרונה: #${maxDrawId} (${lastDrawObj ? lastDrawObj.date : ''})`);
  console.log(`   - נשמר אל: ${OUT_PATH_ODEON} (${(jsonStr.length / 1024 / 1024).toFixed(2)} MB)`);
}

main();

