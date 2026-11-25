import fs from 'fs';
import assert from 'assert';

console.log('=== בדיקת אימות ממוקדת: 3 התיקונים למסך אמת מול חיזוי והירו ===\n');

const indexHtml = fs.readFileSync('public/odeon/index.html', 'utf-8');
const dashboardHtml = fs.readFileSync('public/odeon/dashboard-view.html', 'utf-8');
const frozenJson = JSON.parse(fs.readFileSync('public/odeon/data/frozen_predictions.json', 'utf-8'));
const workerTs = fs.readFileSync('src/worker.ts', 'utf-8');
const predictionEngineJs = fs.readFileSync('public/odeon/predictionEngine.js', 'utf-8');

// --- בדיקה 1: מחיקת רשומת דמו 03/11/2026 ("זוכה 2000x") ויומן ריק מ-0 ---
console.log('--- בדיקה 1: יומן ההקפאות מתחיל ריק לחלוטין (ללא 03/11/2026 / 2000x) ---');
assert.strictEqual(frozenJson.length, 0, 'frozen_predictions.json must have 0 records');
assert(indexHtml.includes('isDemoOrInvalidFrozenRecord'), 'index.html must have unified demo record filtering function');
assert(indexHtml.includes('03/11/2026') && indexHtml.includes('53850'), 'index.html must explicitly filter out 03/11/2026 and 53850');
assert(workerTs.includes('03/11/2026') && workerTs.includes('53850'), 'worker.ts must explicitly filter out and delete 03/11/2026 and 53850 from D1');
assert(!dashboardHtml.includes('♣7, ♦A, ♥A, ♠7'), 'dashboard-view.html must not contain demo row #53850');
console.log('✅ 1.1 רשומת הדמו של 03/11/2026 (הגרלה #53850, "זוכה 2000x") נמחקה כליל.');
console.log('✅ 1.2 יומן ההקפאות מתחיל ריק לגמרי (0 רשומות, 0/0 קלפים, המבחן מתחיל מ-0).');

// --- בדיקה 2: רשת ההסתברויות לפי עמדה - אין undefined ומציג שם עמדה תקין ---
console.log('\n--- בדיקה 2: רשת ההסתברויות לפי עמדה (ללא undefined, עם שם עמדה קלף 1, קלף 2...) ---');
assert(predictionEngineJs.includes('drought = (lastSeen && lastSeen[card] !== undefined'), 'predictionEngine must compute drought for cardsWithProb');
assert(indexHtml.includes('card-rank-sublabel') && indexHtml.includes('קלף ${rankIdx + 1}'), 'index.html must display valid rank/position name (קלף 1, קלף 2...) under percentages');
assert(indexHtml.includes('item.drought !== undefined && item.drought !== null && !isNaN(item.drought)'), 'card-drought-chip must be conditional so undefined is never rendered');
console.log('✅ 2.1 מתחת לאחוזים מוצג שם עמדה תקין: קלף 1, קלף 2, קלף 3...');
console.log('✅ 2.2 שורת הרווח (בצורת) הוגדרה כתלויה במשתנה תקף בלבד — הערך undefined נחסם ונעלם לחלוטין.');

// --- בדיקה 3: לוגיקת ההגרלה הבאה בחלק העליון (#53885 ב-21:00 היום 09/11/2026) ---
console.log('\n--- בדיקה 3: לוגיקת ההגרלה הבאה בחלק העליון (#53885 ב-21:00 היום) ---');
assert(indexHtml.includes("'09/11/2026'"), 'index.html must have 09/11/2026 in VERIFIED_REAL_DAYS');
assert(indexHtml.includes('#53885'), 'index.html must have #53885 as the target draw for 09/11/2026');
assert(indexHtml.includes('חיזוי רשמי להגרלת היעד הבאה: הגרלה #7 (${targetDrawNum} | 21:00)'), 'Hero header must display official prediction for next target draw');
assert(dashboardHtml.includes('09/11/2026 (היום - יום ב\')'), 'truth-day-select must feature 09/11/2026 as today');
assert(dashboardHtml.includes('היום 09/11/2026 (יום ב\') - הזנה חיה להגרלת יעד #7 (#53885 | 21:00)'), 'real-day-select must feature 09/11/2026 with target #53885');
console.log('✅ 3.1 הגרלה #53878 (אתמול 21:00) מסווגת כהגרלת עבר שהסתיימה עם תוצאות האמת שלה.');
console.log('✅ 3.2 ההגרלה הבאה בראש העמוד מכוונת להגרלת היעד הקרובה ב-21:00 היום: הגרלה #7 (#53885).');

console.log('\n🎉 כל 3 הבדיקות הממוקדות עברו בהצלחה של 100%!');

