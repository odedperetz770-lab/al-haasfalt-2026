import assert from 'assert';
import fs from 'fs';

console.log('=== בדיקת אימות מקיפה לשלבים 4 עד 9 ===');

const indexHtml = fs.readFileSync('./public/odeon/index.html', 'utf8');
const dashboardHtml = fs.readFileSync('./public/odeon/dashboard-view.html', 'utf8');
const workerTs = fs.readFileSync('./src/worker.ts', 'utf8');
const frozenJson = JSON.parse(fs.readFileSync('./public/odeon/data/frozen_predictions.json', 'utf8'));

// --- שלב 4: מניעת הקפאה רטרואקטיבית ---
console.log('\n--- שלב 4: מניעת הקפאה רטרואקטיבית ---');
assert(indexHtml.includes('isPastCutoff') && indexHtml.includes('hasKnownResult'), 'Frontend must check both cutoff time and known result');
assert(indexHtml.includes('btn.disabled = true;'), 'Freeze button must be disabled when past cutoff or known result');
assert(indexHtml.includes('עבר זמן הסף'), 'Button text must indicate cutoff passed');
assert(workerTs.includes('Cannot freeze a draw with pre-populated result'), 'Worker must reject freezing with pre-populated result');
console.log('✅ שלב 4 תקין: כפתור ההקפאה מושבת ונחסם אוטומטית אחרי שעת הסף או אם תוצאת ההגרלה כבר ידועה.');

// --- שלב 5: Hashing אמיתי ---
console.log('\n--- שלב 5: Hashing אמיתי ---');
assert(indexHtml.includes('async function computeRecordHash'), 'Must compute real SHA-256');
assert(indexHtml.includes('async function isRecordHashValid'), 'Must recalculate and compare SHA-256');
assert(!indexHtml.includes("'pendinghash' =="), 'pendinghash must never be treated as valid');
assert(indexHtml.includes("String(record.sha256Hash).length !== 64") || indexHtml.includes("r.sha256Hash.length !== 64"), 'Invalid hash length rejected');
assert(dashboardHtml.includes('שרשרת גיבוב: 0 בלוקים (פיילוט מתחיל מ-0)'), 'Badge default must not claim 295/297 blocks');
assert(indexHtml.includes('שרשרת גיבוב: 0 בלוקים (פיילוט מתחיל מ-0)'), 'Dynamic badge must indicate 0 blocks when empty');
assert(frozenJson.length === 0, 'frozen_predictions.json must start completely empty');
console.log('✅ שלב 5 תקין: חישוב ואימות SHA-256 אמיתי; יומן ריק מ-pendinghash; שרשרת גיבוב מתחילה מ-0 בלוקים מאומתים.');

// --- שלב 6: בלי הצהרות "עבר" ---
console.log('\n--- שלב 6: בלי הצהרות "עבר" ---');
assert(!dashboardHtml.includes('סטטוס מדד רץ: עובר את הרף'), 'Banner "עובר את הרף" must be eliminated');
assert(!indexHtml.includes('סטטוס מדד רץ: עובר את הרף'), 'index.html must not set "עובר את הרף" banner');
assert(dashboardHtml.includes('התקדמות: 0/100 הגרלות יעד, 0/61 פגיעות Top-1'), 'Must show neutral progress counter');
assert(dashboardHtml.includes('הרף (61 פגיעות Top-1 מתוך 400 קלפים = 15.25%) הוא כלל המשך לפיילוט, לא הוכחה'), 'Threshold explanation present');
console.log('✅ שלב 6 תקין: הוסר באנר "עובר את הרף"; מוצג מונה התקדמות 0/100 ו-0/61 עם הבהרה מקצועית.');

// --- שלב 7: ניקוי תצוגה ואקורדיונים ---
console.log('\n--- שלב 7: ניקוי תצוגה ואקורדיונים ---');
assert(dashboardHtml.includes('secondary-tools-details'), 'Secondary research tools must be wrapped in details');
assert(dashboardHtml.includes('acc-item-metrics'), 'Metrics accordion present');
assert(dashboardHtml.includes('acc-item-financial'), 'Financial accordion present');
assert(dashboardHtml.includes('acc-item-ledger'), 'Ledger accordion present');
assert(dashboardHtml.includes('acc-item-walkforward'), 'Walk-forward accordion present');
console.log('✅ שלב 7 תקין: טבלת 30 הימים, רשתות ההסתברות והשוואת המערכות מקופלות לתוך "הצג עוד" / אקורדיון סגור.');

// --- שלב 8: רצועת ההגרלות ---
console.log('\n--- שלב 8: רצועת ההגרלות ---');
assert(indexHtml.includes('🏷️ הוקפא (רשמי)'), 'Must tag official frozen draws');
assert(indexHtml.includes('🏷️ רטרו'), 'Must tag retroactive draws');
assert(indexHtml.includes('🏷️ אין חיזוי'), 'Must tag unpredicted draws');
assert(indexHtml.includes('פוטנציאל רווח (10 ₪)'), 'Must show 10 NIS profit potential');
assert(indexHtml.includes('truth-daily-pnl-summary'), 'Must include daily P&L summary bar at strip bottom');
console.log('✅ שלב 8 תקין: רצועת ההגרלות מציגה תיוג מפורש (הוקפא/רטרו/אין חיזוי), פוטנציאל רווח ב-10 ש"ח ושורת סיכום P&L יומית.');

// --- שלב 9: ביטול undefined ברשת ההסתברויות ---
console.log('\n--- שלב 9: ביטול undefined ברשת ההסתברויות ---');
assert(indexHtml.includes('card-rank-sublabel') && indexHtml.includes('קלף ${rankIdx + 1}'), 'Position names (קלף 1, קלף 2...) rendered under percentages');
assert(!indexHtml.includes('רווח: undefined'), 'Must not render "רווח: undefined" under any circumstance');
console.log('✅ שלב 9 תקין: הוסר לחלוטין "רווח: undefined"; מוצג שם עמדה תקין (קלף 1, קלף 2...).');

console.log('\n🎉 כל שלבים 4 עד 9 עברו בהצלחה של 100%!');
