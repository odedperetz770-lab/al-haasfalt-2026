import fs from 'fs';

const origHtml = fs.readFileSync('public/odeon/dashboard-view.html', 'utf-8');

// 1. Header (lines 1 to 59: up to </header>)
const headerEndMarker = '</header>';
const headerEndIdx = origHtml.indexOf(headerEndMarker);
if (headerEndIdx === -1) throw new Error('Header end not found');
const headerPart = origHtml.slice(0, headerEndIdx + headerEndMarker.length);

// 2. Extract Timeline Card (without #draw8-predictor-mount)
const timelineStartMarker = '<!-- SECTION 1: LIVE 8-DRAW TIMELINE TRACKER -->';
const timelineEndMarker = '<!-- MAIN INTERACTIVE WORKSPACE: MATRIX & OPTIMIZER -->';
const timelineStartIdx = origHtml.indexOf(timelineStartMarker);
const timelineEndIdx = origHtml.indexOf(timelineEndMarker);
if (timelineStartIdx === -1 || timelineEndIdx === -1) throw new Error('Timeline boundaries not found');
let timelinePart = origHtml.slice(timelineStartIdx, timelineEndIdx).trim();

// Remove #draw8-predictor-mount from timelinePart
const mountStartMarker = '<!-- SINGLE UNIFIED COMPACT PREDICTION ROW FOR DRAW #7 (21:00) -->';
const mountEndMarker = '</div>\n\n    </section>';
const mountStartIdx = timelinePart.indexOf(mountStartMarker);
const mountEndIdx = timelinePart.indexOf(mountEndMarker);
if (mountStartIdx !== -1 && mountEndIdx !== -1) {
  timelinePart = timelinePart.slice(0, mountStartIdx) + '</section>';
}

// 3. Extract Main Grid
const mainGridStartMarker = '<!-- MAIN INTERACTIVE WORKSPACE: MATRIX & OPTIMIZER -->';
const mainGridEndMarker = '<!-- SECTION: TRUTH VS PREDICTION SCREEN (מסך אמת מול חיזוי) -->';
const mainGridStartIdx = origHtml.indexOf(mainGridStartMarker);
const mainGridEndIdx = origHtml.indexOf(mainGridEndMarker);
if (mainGridStartIdx === -1 || mainGridEndIdx === -1) throw new Error('Main grid boundaries not found');
const mainGridPart = origHtml.slice(mainGridStartIdx, mainGridEndIdx).trim();

// 4. Extract Truth vs Prediction header & container
const truthStartMarker = '<!-- SECTION: TRUTH VS PREDICTION SCREEN (מסך אמת מול חיזוי) -->';
const truthSectionStartMarker = '<section class="table-container truth-vs-prediction-section"';
const truthSectionHeaderEndMarker = '</div>\n      </div>'; // end of section-header
const truthStartIdx = origHtml.indexOf(truthStartMarker);
const truthSectionHeaderStart = origHtml.indexOf(truthSectionStartMarker, truthStartIdx);
const truthHeaderControlsEnd = origHtml.indexOf('</div>\n      </div>', truthSectionHeaderStart) + '</div>\n      </div>'.length;
const truthHeaderPart = origHtml.slice(truthSectionHeaderStart, truthHeaderControlsEnd);

// Extract Pilot Metrics (חלק א' ו-חלק ב')
const pilotMetricsStartMarker = '<!-- שלב 3 ו-4: הפרדת פיילוט רשמי מסטטיסטיקה אקספלורטיבית -->';
const pilotMetricsEndMarker = '<!-- שלב 5: סימולציה כספית רשמית (חוקי מפעל הפיס) -->';
const pilotMetricsStartIdx = origHtml.indexOf(pilotMetricsStartMarker);
const pilotMetricsEndIdx = origHtml.indexOf(pilotMetricsEndMarker);
if (pilotMetricsStartIdx === -1 || pilotMetricsEndIdx === -1) throw new Error('Pilot metrics boundaries not found');
const pilotMetricsPart = origHtml.slice(pilotMetricsStartMarker.length + pilotMetricsStartIdx, pilotMetricsEndIdx).trim();

// Extract Financial Simulation Bar
const finSimStartMarker = '<!-- שלב 5: סימולציה כספית רשמית (חוקי מפעל הפיס) -->';
const finSimEndMarker = '<!-- שלב 1 ו-2: כרטיסי ההגרלות של היום הנבחר';
const finSimStartIdx = origHtml.indexOf(finSimStartMarker);
const finSimEndIdx = origHtml.indexOf(finSimEndMarker);
if (finSimStartIdx === -1 || finSimEndIdx === -1) throw new Error('Financial simulation boundaries not found');
const finSimPart = origHtml.slice(finSimStartMarker.length + finSimStartIdx, finSimEndIdx).trim();

// Extract Truth Draws Container
const drawsContainerStartMarker = '<div id="truth-draws-container"';
const drawsContainerEndMarker = '</div>\n\n      <!-- Consolidated Summary Table';
const drawsContainerStartIdx = origHtml.indexOf(drawsContainerStartMarker);
const drawsContainerEndIdx = origHtml.indexOf(drawsContainerEndMarker);
if (drawsContainerStartIdx === -1 || drawsContainerEndIdx === -1) throw new Error('Draws container boundaries not found');
const drawsContainerPart = origHtml.slice(drawsContainerStartIdx, drawsContainerEndIdx + '</div>'.length).trim();

// Extract Consolidated Summary Table (Ledger)
const ledgerTableStartMarker = '<!-- Consolidated Summary Table (לתמיכה מלאה ונוחות סקירה מהירה) -->';
const ledgerTableEndMarker = '</section>\n\n    <!-- SECTION 3.5: 30-DAY EMPIRICAL PERFORMANCE HISTORY';
const ledgerTableStartIdx = origHtml.indexOf(ledgerTableStartMarker);
const ledgerTableEndIdx = origHtml.indexOf(ledgerTableEndMarker);
if (ledgerTableStartIdx === -1 || ledgerTableEndIdx === -1) throw new Error('Ledger table boundaries not found');
const ledgerTablePart = origHtml.slice(ledgerTableStartIdx, ledgerTableEndIdx).trim();

// Extract Performance History Section (Walk-Forward)
const perfHistoryStartMarker = '<!-- SECTION 3.5: 30-DAY EMPIRICAL PERFORMANCE HISTORY & ACCURACY VALIDATION -->';
const perfHistoryEndMarker = '<!-- SECTION: PREDICTION TRACKER (THE ODEON VS. MY SYSTEM) -->';
const perfHistoryStartIdx = origHtml.indexOf(perfHistoryStartMarker);
const perfHistoryEndIdx = origHtml.indexOf(perfHistoryEndMarker);
if (perfHistoryStartIdx === -1 || perfHistoryEndIdx === -1) throw new Error('Performance history boundaries not found');
const perfHistoryPart = origHtml.slice(perfHistoryStartMarker, perfHistoryEndIdx).trim();

// Extract Prediction Tracker & Performance Tracker
const trackersStartMarker = '<!-- SECTION: PREDICTION TRACKER (THE ODEON VS. MY SYSTEM) -->';
const trackersEndMarker = '<!-- SECTION 4: EDUCATIONAL & MATHEMATICAL FRAMEWORK -->';
const trackersStartIdx = origHtml.indexOf(trackersStartMarker);
const trackersEndIdx = origHtml.indexOf(trackersEndMarker);
if (trackersStartIdx === -1 || trackersEndIdx === -1) throw new Error('Trackers boundaries not found');
const trackersPart = origHtml.slice(trackersStartMarker, trackersEndIdx).trim();

// Extract Rules and Footer Modals (Segment F)
const restOfDoc = origHtml.slice(trackersEndIdx);

console.log('Successfully extracted all segments!');

// Construct the new layout
const newHtml = `${headerPart}

    <style>
      /* ODEON Stage 7 Accordion & Hero Styles */
      .hero-prediction-section {
        margin-top: var(--space-md);
        margin-bottom: 20px;
      }
      .odeon-accordions-group details {
        transition: all 0.2s ease-in-out;
      }
      .odeon-accordions-group summary {
        list-style: none;
        cursor: pointer;
      }
      .odeon-accordions-group summary::-webkit-details-marker {
        display: none;
      }
      .odeon-accordions-group details[open] .accordion-arrow {
        transform: rotate(180deg);
      }
      .odeon-accordion-header:hover {
        background: rgba(51, 65, 85, 0.75) !important;
      }
      .secondary-tools-details summary::-webkit-details-marker {
        display: none;
      }
      .secondary-tools-details[open] .tools-arrow {
        transform: rotate(180deg);
      }
    </style>

    <!-- ============================================== -->
    <!-- HERO SECTION: החיזוי להגרלה הבאה בגדול + שעת סף + כפתור הקפאה -->
    <!-- ============================================== -->
    <section id="hero-prediction-section" class="hero-prediction-section" aria-label="חיזוי להגרלה הבאה">
      <div id="draw8-predictor-mount" class="draw8-predictor-wrapper">
        <!-- Rendered dynamically by renderDraw8Predictor() -->
      </div>
    </section>

    <!-- ============================================== -->
    <!-- 4 ACCORDION BARS: מכווצים כברירת מחדל, שורת סיכום אחת במצב סגור -->
    <!-- ============================================== -->
    <div class="odeon-accordions-group" style="display: flex; flex-direction: column; gap: 10px; margin-bottom: 22px;">
      
      <!-- אקורדיון 1: מדדי הפגיעות -->
      <details class="odeon-accordion-item" id="acc-item-metrics" style="background: rgba(15, 23, 42, 0.75); border: 1px solid rgba(56, 189, 248, 0.35); border-radius: 10px; overflow: hidden;">
        <summary class="odeon-accordion-header" style="padding: 12px 18px; cursor: pointer; display: flex; justify-content: space-between; align-items: center; list-style: none; user-select: none; font-size: 0.86rem; font-weight: 700; color: #f1f5f9; background: rgba(30, 41, 59, 0.6);">
          <div style="display: flex; align-items: center; gap: 10px;">
            <span id="acc-bar-metrics-summary">🎯 מדדי פגיעות: הקפאות: 0/100 יעד | פגיעות Top-1: 0/61 (0.0% מול 12.5%) | Top-2: 0/0 (0.0% מול 25.0%) | שלב איסוף פיילוט</span>
          </div>
          <span class="accordion-arrow" style="font-size: 0.8rem; color: #38bdf8; transition: transform 0.2s ease;">▼ לחץ להרחבה</span>
        </summary>
        <div class="odeon-accordion-body" style="padding: 16px 18px; border-top: 1px solid rgba(255, 255, 255, 0.08); background: rgba(15, 23, 42, 0.95);">
          ${pilotMetricsPart}
        </div>
      </details>

      <!-- אקורדיון 2: הסימולציה הכספית -->
      <details class="odeon-accordion-item" id="acc-item-financial" style="background: rgba(15, 23, 42, 0.75); border: 1px solid rgba(16, 185, 129, 0.35); border-radius: 10px; overflow: hidden;">
        <summary class="odeon-accordion-header" style="padding: 12px 18px; cursor: pointer; display: flex; justify-content: space-between; align-items: center; list-style: none; user-select: none; font-size: 0.86rem; font-weight: 700; color: #f1f5f9; background: rgba(30, 41, 59, 0.6);">
          <div style="display: flex; align-items: center; gap: 10px;">
            <span id="acc-bar-financial-summary">💰 סימולציה כספית: 0 הגרלות פיילוט הוכרעו | הימור 5 ₪: נטו 0.00 ₪ | הימור 10 ₪: נטו 0.00 ₪</span>
          </div>
          <span class="accordion-arrow" style="font-size: 0.8rem; color: #34d399; transition: transform 0.2s ease;">▼ לחץ להרחבה</span>
        </summary>
        <div class="odeon-accordion-body" style="padding: 16px 18px; border-top: 1px solid rgba(255, 255, 255, 0.08); background: rgba(15, 23, 42, 0.95);">
          ${finSimPart}
        </div>
      </details>

      <!-- אקורדיון 3: יומן ההקפאות -->
      <details class="odeon-accordion-item" id="acc-item-ledger" style="background: rgba(15, 23, 42, 0.75); border: 1px solid rgba(99, 102, 241, 0.35); border-radius: 10px; overflow: hidden;">
        <summary class="odeon-accordion-header" style="padding: 12px 18px; cursor: pointer; display: flex; justify-content: space-between; align-items: center; list-style: none; user-select: none; font-size: 0.86rem; font-weight: 700; color: #f1f5f9; background: rgba(30, 41, 59, 0.6);">
          <div style="display: flex; align-items: center; gap: 10px;">
            <span id="acc-bar-ledger-summary">🔒 יומן ההקפאות: 0 רשומות חתומות | אימות SHA-256 פעיל | המבחן מתחיל מ-0</span>
          </div>
          <span class="accordion-arrow" style="font-size: 0.8rem; color: #818cf8; transition: transform 0.2s ease;">▼ לחץ להרחבה</span>
        </summary>
        <div class="odeon-accordion-body" style="padding: 16px 18px; border-top: 1px solid rgba(255, 255, 255, 0.08); background: rgba(15, 23, 42, 0.95);">
          ${ledgerTablePart}
        </div>
      </details>

      <!-- אקורדיון 4: תוצאות Walk-Forward -->
      <details class="odeon-accordion-item" id="acc-item-walkforward" style="background: rgba(15, 23, 42, 0.75); border: 1px solid rgba(234, 179, 8, 0.35); border-radius: 10px; overflow: hidden;">
        <summary class="odeon-accordion-header" style="padding: 12px 18px; cursor: pointer; display: flex; justify-content: space-between; align-items: center; list-style: none; user-select: none; font-size: 0.86rem; font-weight: 700; color: #f1f5f9; background: rgba(30, 41, 59, 0.6);">
          <div style="display: flex; align-items: center; gap: 10px;">
            <span id="acc-bar-wf-summary">📈 תוצאות Walk-Forward (30 יום): Top-1: 36.7% | Top-2: 25.8% | סך משולב: 62.5% | 9/30 ימי זכייה</span>
          </div>
          <span class="accordion-arrow" style="font-size: 0.8rem; color: #facc15; transition: transform 0.2s ease;">▼ לחץ להרחבה</span>
        </summary>
        <div class="odeon-accordion-body" style="padding: 16px 18px; border-top: 1px solid rgba(255, 255, 255, 0.08); background: rgba(15, 23, 42, 0.95);">
          ${perfHistoryPart}
        </div>
      </details>

    </div>

    <!-- ============================================== -->
    <!-- SECTION: מסך אמת מול חיזוי של היום הנבחר -->
    <!-- ============================================== -->
    <section class="table-container truth-vs-prediction-section" id="truth-vs-prediction-section" style="margin-top: 14px; margin-bottom: 24px;" aria-labelledby="truth-prediction-title">
      ${truthHeaderPart}
      <div style="margin-top: 14px;">
        ${drawsContainerPart}
      </div>
    </section>

    <!-- ============================================== -->
    <!-- SECONDARY RESEARCH TOOLS (מקופל כברירת מחדל) -->
    <!-- ============================================== -->
    <details class="secondary-tools-details" style="background: rgba(15, 23, 42, 0.5); border: 1px dashed rgba(148, 163, 184, 0.25); border-radius: 12px; padding: 14px 18px; margin-top: 24px; margin-bottom: 24px;">
      <summary style="cursor: pointer; font-size: 0.88rem; font-weight: 700; color: #94a3b8; list-style: none; display: flex; justify-content: space-between; align-items: center; user-select: none;">
        <div style="display: flex; align-items: center; gap: 8px;">
          <span>🔧</span>
          <span>כלי מחקר וניתוח מעמיקים: ציר 6 הגרלות קודמות, מטריצת 4 סדרות (Edge), קורלציית תאומים וכיול משקולות</span>
        </div>
        <span class="tools-arrow" style="font-size: 0.78rem; color: #64748b; transition: transform 0.2s ease;">▼ לחץ להצגת כלי ניתוח</span>
      </summary>
      <div style="margin-top: 18px; display: flex; flex-direction: column; gap: 20px;">
        ${timelinePart}
        ${mainGridPart}
        ${trackersPart}
      </div>
    </details>

${restOfDoc}`;

fs.writeFileSync('public/odeon/dashboard-view.html', newHtml, 'utf-8');
console.log('Successfully wrote updated public/odeon/dashboard-view.html!');

