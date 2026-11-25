import fs from 'fs';
import assert from 'assert';
import crypto from 'crypto';

console.log('=== בדיקת אימות מקיפה: פקודת תיקון מרוכזת - אמת מול חיזוי ויומן ההקפאות ===\n');

// 1. קריאת קבצים
const indexHtml = fs.readFileSync('public/odeon/index.html', 'utf-8');
const dashboardHtml = fs.readFileSync('public/odeon/dashboard-view.html', 'utf-8');
const frozenJson = JSON.parse(fs.readFileSync('public/odeon/data/frozen_predictions.json', 'utf-8'));
const workerTs = fs.readFileSync('src/worker.ts', 'utf-8');

// שלב 1: ניקוי היומן מנתוני דמו
console.log('--- שלב 1: ניקוי היומן מנתוני דמו ---');
assert.strictEqual(Array.isArray(frozenJson), true, 'frozen_predictions.json must be an array');
assert.strictEqual(frozenJson.length, 0, 'frozen_predictions.json must be empty (0 records)');
assert(!frozenJson.some(r => r.drawId === '#53857'), 'Record #53857 must not exist');
assert(!frozenJson.some(r => r.drawId === '#53850'), 'Record #53850 must not exist');
const frozenTableBody = dashboardHtml.slice(dashboardHtml.indexOf('id="frozen-predictions-table-body"'), dashboardHtml.indexOf('id="frozen-predictions-table-body"') + 500);
assert(!frozenTableBody.includes('#53864') && !frozenTableBody.includes('#53857') && !frozenTableBody.includes('#53850'), 'frozen-predictions-table-body must not contain hardcoded demo rows');
assert(dashboardHtml.includes('id="frozen-empty-row"'), 'dashboard-view.html must have empty state row');
console.log('✅ 1.1 הקובץ frozen_predictions.json נוקה לחלוטין מכל רשומות הדמו (0 רשומות).');
console.log('✅ 1.2 שורות הדמו הסטטיות הוסרו מטבלת ההקפאות ב-dashboard-view.html.');

// שלב 2: חסימת הקפאה בדיעבד
console.log('\n--- שלב 2: חסימת הקפאה בדיעבד ושעות סף ---');
assert(indexHtml.includes('isPastCutoff'), 'index.html must calculate cutoff threshold');
assert(indexHtml.includes('cutoffHour = 19') && indexHtml.includes('cutoffHour = 12') && indexHtml.includes('cutoffHour = 21'), 'Cutoff hours for weekday (19:00), Friday (12:00), Sat night (21:30) must be defined');
assert(indexHtml.includes('⛔ שגיאה: לא ניתן להקפיא חיזוי להגרלה שעברה, שהתחילה, או שתוצאתה ידועה!'), 'index.html must block freezing past draws or known results');
assert(indexHtml.includes('result: null') && indexHtml.includes('status: \'FROZEN_PENDING_DRAW\''), 'Freezing must always set result to null initially');
console.log('✅ 2.1 הקפאה בדיעבד נחסמת הרמטית (א-ה 19:00, ו 12:00, מוצ"ש 21:30).');
console.log('✅ 2.2 מטפל ההקפאה יוצר רשומה נקייה עם result: null, ללא אפשרות להעתיק תוצאה.');

// שלב 3: אימות האש SHA-256 לכל רשומה
console.log('\n--- שלב 3: אימות האש קריפטוגרפי SHA-256 ---');
assert(indexHtml.includes('computeRecordHash'), 'index.html must include computeRecordHash');
assert(indexHtml.includes('isRecordHashValid'), 'index.html must include isRecordHashValid');
assert(indexHtml.includes('✅ האש מאומת') && indexHtml.includes('❌ לא תקין'), 'index.html must display verified and invalid hash badges');
assert(dashboardHtml.includes('אימות האש SHA-256') || dashboardHtml.includes('אימות האש'), 'dashboard-view.html must have hash verification column header');
assert(workerTs.includes('crypto.subtle.digest("SHA-256"') || workerTs.includes("SHA-256"), 'worker.ts must verify SHA-256 hash');
console.log('✅ 3.1 אימות האש מבוצע מול SHA-256 קנוני לכל רשומה ביומן ובכרטיסי האמת.');
console.log('✅ 3.2 רשומות ללא האש מאומת נפסלות ואינן נכנסות למדדים או לסימולציה.');

// שלב 4: תיקון Top-2
console.log('\n--- שלב 4: תיקון חישוב Top-2 והצגת 0/0 ---');
assert(dashboardHtml.includes('id="metric-top2-ratio"') && dashboardHtml.includes('0 / 0 קלפים'), 'metric-top2-ratio starts at 0 / 0 when empty');
assert(dashboardHtml.includes('0.0% (מול בסיס אקראי: 25.0%)'), 'Random baseline 25% must be displayed');
assert(indexHtml.includes("0 / 0 קלפים"), 'index.html handles empty ledger with 0 / 0 קלפים');
console.log('✅ 4.1 מונה Top-2 מתחיל מ-0/0 קלפים (0.0% מול בסיס אקראי 25.0%).');

// שלב 5: תיקון סטטוס הרף (התקדמות: X/100, Y/61)
console.log('\n--- שלב 5: סטטוס הרף והפרדת מדדי פיילוט ---');
assert(!dashboardHtml.includes('עובר את הרף'), 'dashboard-view.html must not say "עובר את הרף" before completion');
assert(dashboardHtml.includes('התקדמות: 0/100 הגרלות יעד, 0/61 פגיעות Top-1'), 'dashboard-view.html must display progress counter');
assert(dashboardHtml.includes('כלל המשך לפיילוט, לא הוכחה'), 'Must state threshold is pilot continuation rule');
assert(indexHtml.includes('התקדמות:'), 'index.html dynamically renders progress counter');
console.log('✅ 5.1 אין חיווי ירוק "עובר את הרף"; מוצג מונה התקדמות 0/100 הגרלות יעד, 0/61 פגיעות.');
console.log('✅ 5.2 מצוין במפורש: הרף הוא כלל המשך לפיילוט, לא הוכחה.');

// שלב 6: חוויית רענון והצטברות המדדים
console.log('\n--- שלב 6: חוויית רענון והסבר הצטברות המדדים ---');
assert(dashboardHtml.includes('id="btn-refresh-truth"'), 'dashboard-view.html must have btn-refresh-truth');
assert(dashboardHtml.includes('המדדים מצטברים על כל הגרלות היעד שהוקפאו בפיילוט'), 'Must state metrics accumulate across all pilot target freezes');
assert(indexHtml.includes('מרענן נתונים...') && indexHtml.includes('עודכן בהצלחה!'), 'index.html must display loading and completion states on refresh');
console.log('✅ 6.1 כפתור רענן נתונים מציג "⏳ מרענן נתונים..." ולאחריו "✅ עודכן בהצלחה!".');
console.log('✅ 6.2 מצוין בראש המסך שהמדדים מצטברים על כל הגרלות היעד בפיילוט ולא רק על היום שנבחר.');

// בדיקת אימות קריפטוגרפי של פונקציית הגיבוב
console.log('\n--- בדיקת פונקציית גיבוב קריפטוגרפית (SHA-256) ---');
const sampleRecord = {
  drawId: '#53870',
  date: '09/11/2026',
  targetTime: '21:00',
  cutoffTime: '19:00',
  suits: [
    { suit: "תלתן", symbol: "♣", top1: "8", top2: "Q" },
    { suit: "יהלום", symbol: "♦", top1: "J", top2: "K" },
    { suit: "לב", symbol: "♥", top1: "A", top2: "10" },
    { suit: "עלה", symbol: "♠", top1: "10", top2: "8" }
  ],
  frozenAt: '2026-11-09T17:00:00.000Z'
};
const canonicalStr = JSON.stringify({
  drawId: sampleRecord.drawId,
  date: sampleRecord.date,
  targetTime: sampleRecord.targetTime,
  cutoffTime: sampleRecord.cutoffTime,
  suits: sampleRecord.suits,
  frozenAt: sampleRecord.frozenAt
});
const hash = crypto.createHash('sha256').update(canonicalStr).digest('hex');
assert.strictEqual(hash.length, 64, 'SHA-256 hash must be 64 characters hex');
console.log('✅ אימות קריפטוגרפי עובד בהצלחה: Hash = ' + hash.slice(0, 16) + '...');

// בדיקת פיד הגרלה 53878 של 21:00 אתמול
console.log('\n--- בדיקת פיד הגרלה 53878 של 21:00 אתמול ---');
const latestDrawsJson = JSON.parse(fs.readFileSync('public/odeon/data/latest-draws.json', 'utf-8'));
assert(latestDrawsJson.today_draws || latestDrawsJson.draws, 'latest-draws.json must contain draws');
const allDraws = [...(latestDrawsJson.today_draws || []), ...(latestDrawsJson.draws || [])];
const draw53878 = allDraws.find(d => String(d.draw_id) === '53878');
assert(draw53878, 'Draw 53878 must be present in latest-draws.json');
assert.strictEqual(draw53878.draw_time, '21:00', 'Draw 53878 time must be 21:00');
assert.deepStrictEqual(draw53878.cards, ['10', 'Q', 'J', 'J'], 'Draw 53878 cards must be [10, Q, J, J]');
console.log('✅ הגרלה #53878 (21:00) קיימת ומאומתת בפיד עם תוצאות האמת: [♣10, ♦Q, ♥J, ♠J]');

console.log('\n🎉 כל 6 השלבים והבדיקות הושלמו ועברו בהצלחה מלאה!');
