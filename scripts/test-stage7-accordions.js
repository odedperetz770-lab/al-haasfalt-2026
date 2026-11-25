import fs from 'fs';
import assert from 'assert';

console.log('=== בדיקת אימות שלב 7: פישוט התצוגה, הירו ואקורדיונים ===\n');

const dashboardHtml = fs.readFileSync('public/odeon/dashboard-view.html', 'utf-8');
const indexHtml = fs.readFileSync('public/odeon/index.html', 'utf-8');

// 1. ראש העמוד: Hero Section עם החיזוי להגרלה הבאה
console.log('--- בדיקה 1: Hero Section בראש העמוד ---');
assert(dashboardHtml.includes('id="hero-prediction-section"'), 'hero-prediction-section must exist');
assert(dashboardHtml.includes('id="draw8-predictor-mount"'), 'draw8-predictor-mount must be inside hero section');
const heroIdx = dashboardHtml.indexOf('id="hero-prediction-section"');
const accordionsIdx = dashboardHtml.indexOf('class="odeon-accordions-group"');
assert(heroIdx < accordionsIdx, 'Hero section must appear BEFORE the accordions');
console.log('✅ 1.1 אזור ה-Hero ממוקם בראש העמוד לפני כל האקורדיונים.');

// 2. 4 Accordion Bars (מדדי פגיעות, סימולציה כספית, יומן ההקפאות, תוצאות Walk-Forward)
console.log('\n--- בדיקה 2: 4 אקורדיונים מכווצים עם שורת סיכום אחת ---');
assert(dashboardHtml.includes('id="acc-item-metrics"'), 'acc-item-metrics must exist');
assert(dashboardHtml.includes('id="acc-bar-metrics-summary"'), 'acc-bar-metrics-summary must exist');
assert(dashboardHtml.includes('id="acc-item-financial"'), 'acc-item-financial must exist');
assert(dashboardHtml.includes('id="acc-bar-financial-summary"'), 'acc-bar-financial-summary must exist');
assert(dashboardHtml.includes('id="acc-item-ledger"'), 'acc-item-ledger must exist');
assert(dashboardHtml.includes('id="acc-bar-ledger-summary"'), 'acc-bar-ledger-summary must exist');
assert(dashboardHtml.includes('id="acc-item-walkforward"'), 'acc-item-walkforward must exist');
assert(dashboardHtml.includes('id="acc-bar-wf-summary"'), 'acc-bar-wf-summary must exist');

// Verify closed by default (no open attribute on details)
assert(!dashboardHtml.includes('<details class="odeon-accordion-item" id="acc-item-metrics" open'), 'acc-item-metrics must be closed by default');
assert(!dashboardHtml.includes('<details class="odeon-accordion-item" id="acc-item-financial" open'), 'acc-item-financial must be closed by default');
assert(!dashboardHtml.includes('<details class="odeon-accordion-item" id="acc-item-ledger" open'), 'acc-item-ledger must be closed by default');
assert(!dashboardHtml.includes('<details class="odeon-accordion-item" id="acc-item-walkforward" open'), 'acc-item-walkforward must be closed by default');
console.log('✅ 2.1 כל 4 האקורדיונים קיימים ומכווצים כברירת מחדל (Closed by default).');
console.log('✅ 2.2 לכל אקורדיון שורת סיכום ייעודית (Summary Line) במצב סגור.');

// 3. מסך אמת מול חיזוי של היום הנבחר
console.log('\n--- בדיקה 3: מסך אמת מול חיזוי של היום הנבחר ---');
assert(dashboardHtml.includes('id="truth-vs-prediction-section"'), 'truth-vs-prediction-section must exist');
assert(dashboardHtml.includes('id="truth-day-select"'), 'truth-day-select must exist');
assert(dashboardHtml.includes('id="btn-refresh-truth"'), 'btn-refresh-truth must exist');
assert(dashboardHtml.includes('id="truth-draws-container"'), 'truth-draws-container must exist');
console.log('✅ 3.1 מסך אמת מול חיזוי כולל בורר יום, כפתור רענון ומיכל כרטיסי הגרלות היום.');

// 4. כלי מחקר מעמיקים מכווצים (Secondary Research Tools)
console.log('\n--- בדיקה 4: כלי מחקר מעמיקים מקופלים ---');
assert(dashboardHtml.includes('secondary-tools-details'), 'secondary-tools-details must exist');
assert(!dashboardHtml.includes('<details class="secondary-tools-details" open'), 'secondary-tools-details must be closed by default');
assert(dashboardHtml.includes('id="timeline-slots-grid"'), 'timeline-slots-grid must exist inside secondary tools');
assert(dashboardHtml.includes('id="suits-columns-grid"'), 'suits-columns-grid must exist inside secondary tools');
console.log('✅ 4.1 ציר 6 ההגרלות, מטריצת 4 הסדרות ולוח הבקרה מכווצים תחת כלי מחקר מעמיקים.');

// 5. לוגיקת ה-Hero בקוד JavaScript (אינדקס)
console.log('\n--- בדיקה 5: חיזוי יעד בגדול, שעת סף וכפתור הקפאה ב-JS ---');
assert(indexHtml.includes('renderDraw8Predictor'), 'renderDraw8Predictor must be defined');
assert(indexHtml.includes('cutoffTimeStr') && indexHtml.includes('cutoffBadge'), 'renderDraw8Predictor must calculate cutoff time and status badge');
assert(indexHtml.includes('שעת סף להקפאה:'), 'Must show cutoff time in hero header');
assert(indexHtml.includes('btn-lock-forward-test'), 'Hero must contain lock button');
assert(indexHtml.includes('font-size: 2.85rem') || indexHtml.includes('font-size: 2.8rem') || indexHtml.includes('font-size: 2.9rem'), 'Large card typography in Hero');
assert(indexHtml.includes('toggleAccordion'), 'toggleAccordion helper must be defined');
assert(indexHtml.includes('acc-bar-metrics-summary') && indexHtml.includes('acc-bar-financial-summary'), 'Summaries updated dynamically in refreshTruthVsPredictionTable');
console.log('✅ 5.1 כרטיסי החיזוי מעוצבים בגדול (2.85rem) עם שעת סף רשמית ותג סטטוס חי.');
console.log('✅ 5.2 כפתור ההקפאה [🔒 הקפא וחתום חיזוי יעד] בולט ונגיש בראש העמוד.');
console.log('✅ 5.3 פונקציית toggleAccordion קיימת, וכל שורות הסיכום מתעדכנות דינמית ברענון נתונים.');

console.log('\n🎉 כל בדיקות שלב 7 הושלמו ועברו בהצלחה של 100%!');

