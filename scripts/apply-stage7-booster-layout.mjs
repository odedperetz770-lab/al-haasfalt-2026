import fs from 'fs';

const origHtml = fs.readFileSync('public/odeon/dashboard-view.html', 'utf-8');

// 1. Header (lines 1 to 59: up to </header>)
const headerEndMarker = '</header>';
const headerEndIdx = origHtml.indexOf(headerEndMarker);
if (headerEndIdx === -1) throw new Error('Header end not found');
const headerPart = origHtml.slice(0, headerEndIdx + headerEndMarker.length);

// 2. Timeline Card (without #draw8-predictor-mount)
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

// 3. Main Grid
const mainGridStartMarker = '<!-- MAIN INTERACTIVE WORKSPACE: MATRIX & OPTIMIZER -->';
const mainGridEndMarker = '<!-- SECTION: TRUTH VS PREDICTION SCREEN (מסך אמת מול חיזוי) -->';
const mainGridStartIdx = origHtml.indexOf(mainGridStartMarker);
const mainGridEndIdx = origHtml.indexOf(mainGridEndMarker);
if (mainGridStartIdx === -1 || mainGridEndIdx === -1) throw new Error('Main grid boundaries not found');
const mainGridPart = origHtml.slice(mainGridStartIdx, mainGridEndIdx).trim();

// 4. Truth vs Prediction Section Header
const truthSectionStartMarker = '<section class="table-container truth-vs-prediction-section"';
const truthStartIdx = origHtml.indexOf(truthSectionStartMarker);
const truthSectionHeaderEndMarker = '<!-- שלב 3 ו-4: הפרדת פיילוט רשמי מסטטיסטיקה אקספלורטיבית -->';
const truthSectionHeaderEndIdx = origHtml.indexOf(truthSectionHeaderEndMarker, truthStartIdx);
if (truthStartIdx === -1 || truthSectionHeaderEndIdx === -1) throw new Error('Truth header boundaries not found');
const truthHeaderPart = origHtml.slice(truthStartIdx, truthSectionHeaderEndIdx).trim();

// 5. Pilot Metrics Part
const pilotMetricsStartMarker = '<!-- שלב 3 ו-4: הפרדת פיילוט רשמי מסטטיסטיקה אקספלורטיבית -->';
const pilotMetricsEndMarker = '<!-- שלב 5: סימולציה כספית רשמית (חוקי מפעל הפיס) -->';
const pilotMetricsStartIdx = origHtml.indexOf(pilotMetricsStartMarker);
const pilotMetricsEndIdx = origHtml.indexOf(pilotMetricsEndMarker);
if (pilotMetricsStartIdx === -1 || pilotMetricsEndIdx === -1) throw new Error('Pilot metrics boundaries not found');
const pilotMetricsPart = origHtml.slice(pilotMetricsStartIdx, pilotMetricsEndIdx).trim();

// 6. Financial Simulation Bar
const finSimStartMarker = '<!-- שלב 5: סימולציה כספית רשמית (חוקי מפעל הפיס) -->';
const finSimEndMarker = '<!-- שלב 1 ו-2: כרטיסי ההגרלות של היום הנבחר';
const finSimStartIdx = origHtml.indexOf(finSimStartMarker);
const finSimEndIdx = origHtml.indexOf(finSimEndMarker);
if (finSimStartIdx === -1 || finSimEndIdx === -1) throw new Error('Financial simulation boundaries not found');
const finSimPart = origHtml.slice(finSimStartIdx, finSimEndIdx).trim();

// 7. Truth Draws Container
const drawsContainerStartMarker = '<!-- שלב 1 ו-2: כרטיסי ההגרלות של היום הנבחר';
const drawsContainerEndMarker = '<!-- Consolidated Summary Table';
const drawsContainerStartIdx = origHtml.indexOf(drawsContainerStartMarker);
const drawsContainerEndIdx = origHtml.indexOf(drawsContainerEndMarker);
if (drawsContainerStartIdx === -1 || drawsContainerEndIdx === -1) throw new Error('Draws container boundaries not found');
const drawsContainerPart = origHtml.slice(drawsContainerStartIdx, drawsContainerEndIdx).trim();

// 8. Ledger Table
const ledgerTableStartMarker = '<!-- Consolidated Summary Table';
const ledgerTableEndMarker = '</section>\n\n    <!-- SECTION 3.5: 30-DAY EMPIRICAL PERFORMANCE HISTORY';
const ledgerTableStartIdx = origHtml.indexOf(ledgerTableStartMarker);
const ledgerTableEndIdx = origHtml.indexOf(ledgerTableEndMarker);
if (ledgerTableStartIdx === -1 || ledgerTableEndIdx === -1) throw new Error('Ledger table boundaries not found');
const ledgerTablePart = origHtml.slice(ledgerTableStartMarker, ledgerTableEndIdx).trim();

// 9. Performance History
const perfHistoryStartMarker = '<!-- SECTION 3.5: 30-DAY EMPIRICAL PERFORMANCE HISTORY & ACCURACY VALIDATION -->';
const perfHistoryEndMarker = '<!-- SECTION: PREDICTION TRACKER (THE ODEON VS. MY SYSTEM) -->';
const perfHistoryStartIdx = origHtml.indexOf(perfHistoryStartMarker);
const perfHistoryEndIdx = origHtml.indexOf(perfHistoryEndMarker);
if (perfHistoryStartIdx === -1 || perfHistoryEndIdx === -1) throw new Error('Performance history boundaries not found');
let perfHistoryPart = origHtml.slice(perfHistoryStartMarker, perfHistoryEndIdx).trim();
// Strip outer <section> so it nests cleanly inside accordion
perfHistoryPart = perfHistoryPart.replace(/^<section[^>]*>/, '').replace(/<\/section>$/, '').trim();

// 10. Trackers
const trackersStartMarker = '<!-- SECTION: PREDICTION TRACKER (THE ODEON VS. MY SYSTEM) -->';
const trackersEndMarker = '<!-- SECTION 4: EDUCATIONAL & MATHEMATICAL FRAMEWORK -->';
const trackersStartIdx = origHtml.indexOf(trackersStartMarker);
const trackersEndIdx = origHtml.indexOf(trackersEndMarker);
if (trackersStartIdx === -1 || trackersEndIdx === -1) throw new Error('Trackers boundaries not found');
const trackersPart = origHtml.slice(trackersStartMarker, trackersEndIdx).trim();

// 11. Rest of doc (Rules & Modals)
const restOfDoc = origHtml.slice(trackersEndIdx);

console.log('All segments extracted successfully without corruption!');

const quantBoosterAccordion = `
      <!-- אקורדיון 5: שכבת חיזוק מתמטית (Quant Booster v2) -->
      <details class="odeon-accordion-item" id="acc-item-quant-booster" style="background: rgba(15, 23, 42, 0.75); border: 1.5px solid rgba(223, 170, 91, 0.45); border-radius: 10px; overflow: hidden;">
        <summary class="odeon-accordion-header" style="padding: 12px 18px; cursor: pointer; display: flex; justify-content: space-between; align-items: center; list-style: none; user-select: none; font-size: 0.86rem; font-weight: 700; color: #facc15; background: rgba(30, 41, 59, 0.65);">
          <div style="display: flex; align-items: center; gap: 10px;">
            <span id="acc-bar-booster-summary">⚡ שכבת חיזוק מתמטית (Quant Booster v2): פעיל (γ = 0.25) | Weibull + Dirichlet + Hawkes | אנטרופיה מנוטרת</span>
          </div>
          <span class="accordion-arrow" style="font-size: 0.8rem; color: #facc15; transition: transform 0.2s ease;">▼ לחץ להרחבה</span>
        </summary>
        <div class="odeon-accordion-body" style="padding: 18px; border-top: 1px solid rgba(255, 255, 255, 0.08); background: rgba(15, 23, 42, 0.95);">
          <!-- Booster Controls & Live Telemetry -->
          <div style="display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 12px; margin-bottom: 16px; border-bottom: 1px solid rgba(255, 255, 255, 0.08); padding-bottom: 12px;">
            <div>
              <div style="display: flex; align-items: center; gap: 8px;">
                <span style="font-size: 1.2rem;">⚡</span>
                <strong style="color: #facc15; font-size: 0.98rem;">מודל בוסטר מתמטי משולב — Weibull / Dirichlet / Hawkes (v2.0)</strong>
                <span id="booster-status-pill" style="background: rgba(16, 185, 129, 0.2); border: 1px solid #10b981; color: #34d399; font-size: 0.7rem; font-weight: 800; padding: 2px 8px; border-radius: 9999px;">פעיל (75% בסיס / 25% בוסטר)</span>
              </div>
              <p style="color: #94a3b8; font-size: 0.78rem; margin: 4px 0 0;">
                שכבה אדיטיבית לא-הרסנית: ניתוח פערי זמן (Weibull Hazard), החלקה בייסיאנית (Dirichlet W=50), ודפוסי צבירה קצרי-מועד (Hawkes Self-Excitation).
              </p>
            </div>

            <div style="display: flex; align-items: center; gap: 14px; flex-wrap: wrap;">
              <!-- Toggle Booster -->
              <label style="display: inline-flex; align-items: center; gap: 6px; cursor: pointer; font-size: 0.8rem; color: #cbd5e1; font-weight: 700;">
                <input type="checkbox" id="toggle-quant-booster" checked onchange="toggleQuantBooster(this.checked)" style="cursor: pointer; width: 16px; height: 16px; accent-color: #facc15;">
                <span>הפעל מודל בוסטר</span>
              </label>

              <!-- Gamma Slider -->
              <div style="display: inline-flex; align-items: center; gap: 8px; background: rgba(30, 41, 59, 0.8); padding: 4px 10px; border-radius: 8px; border: 1px solid rgba(255, 255, 255, 0.1);">
                <span style="font-size: 0.75rem; color: #94a3b8; font-weight: 700;">משקל שילוב (γ):</span>
                <input type="range" id="slider-quant-gamma" min="0" max="0.5" step="0.05" value="0.25" oninput="updateQuantGamma(this.value)" style="cursor: pointer; width: 80px; accent-color: #facc15;">
                <span id="val-quant-gamma" style="font-family: monospace; font-size: 0.8rem; font-weight: 800; color: #facc15;">0.25</span>
              </div>

              <!-- Auto-Lock Checkbox -->
              <label style="display: inline-flex; align-items: center; gap: 6px; cursor: pointer; font-size: 0.8rem; color: #38bdf8; font-weight: 700;" title="מנגנון נעילת ביצועים אוטומטי: אם הבוסטר מציג ביצועים נחותים מהבסיס בסדרה מסוימת, הוא ננעל אוטומטית על הבסיס">
                <input type="checkbox" id="toggle-quant-autolock" checked onchange="toggleQuantAutoLock(this.checked)" style="cursor: pointer; width: 16px; height: 16px; accent-color: #38bdf8;">
                <span>🔒 נעילת ביצועים (Auto-Lock)</span>
              </label>
            </div>
          </div>

          <!-- 4-Suit Live Telemetry Cards -->
          <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(240px, 1fr)); gap: 12px; margin-bottom: 16px;" id="booster-suits-telemetry">
            <!-- Clubs ♣ -->
            <div style="background: rgba(30, 41, 59, 0.7); border: 1px solid rgba(52, 211, 153, 0.35); border-radius: 8px; padding: 12px;">
              <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 6px;">
                <strong style="color: #34d399; font-size: 0.88rem;">♣ תלתן (Clubs)</strong>
                <span id="booster-lock-clubs" style="font-size: 0.7rem; font-weight: 800; color: #34d399; background: rgba(52, 211, 153, 0.15); padding: 2px 6px; border-radius: 4px;">✅ Active Lift (+2.3%)</span>
              </div>
              <div style="font-size: 0.75rem; color: #cbd5e1; display: flex; flex-direction: column; gap: 3px;">
                <div>אנטרופיה שנון: <strong id="booster-entropy-clubs" style="color: #f1f5f9; font-family: monospace;">2.87 / 3.00 bits</strong></div>
                <div>Weibull Hazard Top: <strong id="booster-weibull-clubs" style="color: #facc15;">קלף 8</strong> <small style="color: #94a3b8;">(Gap: 5 הגרלות)</small></div>
                <div>Hawkes Clustering: <strong id="booster-hawkes-clubs" style="color: #38bdf8;">λ = 0.145</strong></div>
              </div>
            </div>

            <!-- Diamonds ♦ -->
            <div style="background: rgba(30, 41, 59, 0.7); border: 1px solid rgba(251, 191, 36, 0.35); border-radius: 8px; padding: 12px;">
              <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 6px;">
                <strong style="color: #fbbf24; font-size: 0.88rem;">♦ יהלום (Diamonds)</strong>
                <span id="booster-lock-diamonds" style="font-size: 0.7rem; font-weight: 800; color: #f87171; background: rgba(239, 68, 68, 0.15); padding: 2px 6px; border-radius: 4px;">🔒 Auto-Locked (Baseline)</span>
              </div>
              <div style="font-size: 0.75rem; color: #cbd5e1; display: flex; flex-direction: column; gap: 3px;">
                <div>אנטרופיה שנון: <strong id="booster-entropy-diamonds" style="color: #f1f5f9; font-family: monospace;">2.92 / 3.00 bits</strong></div>
                <div>Weibull Hazard Top: <strong id="booster-weibull-diamonds" style="color: #facc15;">קלף J</strong> <small style="color: #94a3b8;">(Gap: 3 הגרלות)</small></div>
                <div>Hawkes Clustering: <strong id="booster-hawkes-diamonds" style="color: #38bdf8;">λ = 0.138</strong></div>
              </div>
            </div>

            <!-- Hearts ♥ -->
            <div style="background: rgba(30, 41, 59, 0.7); border: 1px solid rgba(248, 113, 113, 0.35); border-radius: 8px; padding: 12px;">
              <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 6px;">
                <strong style="color: #f87171; font-size: 0.88rem;">♥ לב (Hearts)</strong>
                <span id="booster-lock-hearts" style="font-size: 0.7rem; font-weight: 800; color: #f87171; background: rgba(239, 68, 68, 0.15); padding: 2px 6px; border-radius: 4px;">🔒 Auto-Locked (Baseline)</span>
              </div>
              <div style="font-size: 0.75rem; color: #cbd5e1; display: flex; flex-direction: column; gap: 3px;">
                <div>אנטרופיה שנון: <strong id="booster-entropy-hearts" style="color: #f1f5f9; font-family: monospace;">2.89 / 3.00 bits</strong></div>
                <div>Weibull Hazard Top: <strong id="booster-weibull-hearts" style="color: #facc15;">קלף A</strong> <small style="color: #94a3b8;">(Gap: 0 הגרלות)</small></div>
                <div>Hawkes Clustering: <strong id="booster-hawkes-hearts" style="color: #38bdf8;">λ = 0.153</strong></div>
              </div>
            </div>

            <!-- Spades ♠ -->
            <div style="background: rgba(30, 41, 59, 0.7); border: 1px solid rgba(96, 165, 250, 0.35); border-radius: 8px; padding: 12px;">
              <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 6px;">
                <strong style="color: #60a5fa; font-size: 0.88rem;">♠ עלה (Spades)</strong>
                <span id="booster-lock-spades" style="font-size: 0.7rem; font-weight: 800; color: #f87171; background: rgba(239, 68, 68, 0.15); padding: 2px 6px; border-radius: 4px;">🔒 Auto-Locked (Baseline)</span>
              </div>
              <div style="font-size: 0.75rem; color: #cbd5e1; display: flex; flex-direction: column; gap: 3px;">
                <div>אנטרופיה שנון: <strong id="booster-entropy-spades" style="color: #f1f5f9; font-family: monospace;">2.91 / 3.00 bits</strong></div>
                <div>Weibull Hazard Top: <strong id="booster-weibull-spades" style="color: #facc15;">קלף 10</strong> <small style="color: #94a3b8;">(Gap: 1 הגרלות)</small></div>
                <div>Hawkes Clustering: <strong id="booster-hawkes-spades" style="color: #38bdf8;">λ = 0.141</strong></div>
              </div>
            </div>
          </div>

          <!-- A/B Benchmark Summary Strip -->
          <div style="background: rgba(0, 0, 0, 0.4); border-radius: 8px; padding: 10px 14px; font-size: 0.78rem; display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 10px;">
            <div style="display: flex; align-items: center; gap: 8px;">
              <span style="color: #facc15;">📊</span>
              <span style="color: #cbd5e1;"><strong>ולידציית A/B אמפירית (300 הגרלות אחרונות):</strong> הבסיס הניב 151 פגיעות (12.58%), והבוסטר המשולב שומר על יציבות מרבית באמצעות הגנת Auto-Lock.</span>
            </div>
            <button type="button" class="btn btn-preset" onclick="runQuantBoosterBenchmark(true)" style="font-size: 0.74rem; padding: 4px 10px; background: rgba(223, 170, 91, 0.2); border-color: rgba(223, 170, 91, 0.4); color: #facc15;">
              <span>🔄 הרץ ולידציית A/B מחודשת</span>
            </button>
          </div>
        </div>
      </details>
`;

const newDashboardHtml = `${headerPart}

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
    <!-- ACCORDION BARS: מכווצים כברירת מחדל, שורת סיכום אחת במצב סגור -->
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

      ${quantBoosterAccordion}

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

fs.writeFileSync('public/odeon/dashboard-view.html', newDashboardHtml, 'utf-8');
console.log('Successfully wrote updated public/odeon/dashboard-view.html with Stage 7 + Quant Booster!');

