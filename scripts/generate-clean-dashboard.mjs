import fs from 'fs';
import { execSync } from 'child_process';

// Always read from git HEAD to get the pristine baseline template
const origHtml = execSync('git show HEAD:public/odeon/dashboard-view.html').toString();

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

// 4. Performance History
const perfHistoryStartMarker = '<!-- SECTION 3.5: 30-DAY EMPIRICAL PERFORMANCE HISTORY & ACCURACY VALIDATION -->';
const perfHistoryEndMarker = '<!-- SECTION: PREDICTION TRACKER (THE ODEON VS. MY SYSTEM) -->';
const perfHistoryStartIdx = origHtml.indexOf(perfHistoryStartMarker);
const perfHistoryEndIdx = origHtml.indexOf(perfHistoryEndMarker);
if (perfHistoryStartIdx === -1 || perfHistoryEndIdx === -1) throw new Error('Performance history boundaries not found');
let perfHistoryPart = origHtml.slice(perfHistoryStartIdx, perfHistoryEndIdx).trim();
perfHistoryPart = perfHistoryPart.replace(/^<section[^>]*>/, '').replace(/<\/section>$/, '').trim();

// 5. Trackers
const trackersStartMarker = '<!-- SECTION: PREDICTION TRACKER (THE ODEON VS. MY SYSTEM) -->';
const trackersEndMarker = '<!-- SECTION 4: EDUCATIONAL & MATHEMATICAL FRAMEWORK -->';
const trackersStartIdx = origHtml.indexOf(trackersStartMarker);
const trackersEndIdx = origHtml.indexOf(trackersEndMarker);
if (trackersStartIdx === -1 || trackersEndIdx === -1) throw new Error('Trackers boundaries not found');
const trackersPart = origHtml.slice(trackersStartIdx, trackersEndIdx).trim();

// 6. Rest of doc (Rules & Modals)
let restOfDoc = origHtml.slice(trackersEndIdx);
// Clean frozen-predictions-table-body from hardcoded demo rows
const frozenTbodyRegex = /<tbody id="frozen-predictions-table-body">[\s\S]*?<\/tbody>/;
restOfDoc = restOfDoc.replace(frozenTbodyRegex, `<tbody id="frozen-predictions-table-body">
              <tr id="frozen-empty-row">
                <td colspan="8" style="text-align: center; padding: 16px; color: #94a3b8;">יומן הקפאות ריק — המבחן מתחיל מ-0. הקפאות חדשות יופיעו כאן עם אימות SHA-256.</td>
              </tr>
            </tbody>`);

console.log('Core template segments extracted successfully!');

// Reusable components
const pilotMetricsPart = `
        <!-- חלק א': פיילוט רשמי (100 הגרלות יעד בלבד - רף מעבר 61/400) -->
        <div style="background: rgba(15, 23, 42, 0.65); border: 1px solid rgba(56, 189, 248, 0.25); border-radius: 10px; padding: 14px; margin-bottom: 12px;">
          <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 10px; flex-wrap: wrap; gap: 8px;">
            <div style="display: flex; align-items: center; gap: 8px; flex-wrap: wrap;">
              <span style="font-size: 1.1rem;">🎯</span>
              <strong style="color: #38bdf8; font-size: 0.95rem;">מדדי פיילוט רשמי (הגרלות יעד בלבד — רף 61/400)</strong>
              <span style="background: rgba(56, 189, 248, 0.15); border: 1px solid rgba(56, 189, 248, 0.4); color: #38bdf8; font-size: 0.68rem; font-weight: 800; padding: 2px 7px; border-radius: 9999px;">הגרלה אחרונה ביום</span>
              <span style="color: #94a3b8; font-size: 0.72rem;">(המדדים מצטברים על כל הגרלות היעד שהוקפאו בפיילוט)</span>
            </div>
            <span id="truth-counter-badge" style="font-size: 0.75rem; color: #94a3b8; font-weight: 700;">מדגם פיילוט: 0 מתוך 100 הגרלות יעד</span>
          </div>

          <!-- Status row: מונה התקדמות בלבד עד להשלמת 100 הגרלות יעד -->
          <div id="metric-threshold-status" style="margin-bottom: 12px; padding: 10px 16px; border-radius: 8px; font-weight: 800; font-size: 0.85rem; display: flex; align-items: center; justify-content: space-between; background: rgba(30, 41, 59, 0.7); border: 1px solid rgba(148, 163, 184, 0.25); color: #cbd5e1; flex-wrap: wrap; gap: 8px;">
            <div>
              <span id="metric-threshold-status-text" style="color: #38bdf8;">התקדמות: 0/100 הגרלות יעד, 0/61 פגיעות Top-1</span>
              <div style="font-size: 0.72rem; color: #94a3b8; font-weight: 500; margin-top: 3px;">
                * הרף (61 פגיעות Top-1 מתוך 400 קלפים = 15.25%) הוא כלל המשך לפיילוט, לא הוכחה. סטטוס סופי ייקבע רק בהשלמת 100 הגרלות יעד.
              </div>
            </div>
            <span style="font-size: 0.72rem; background: rgba(15, 23, 42, 0.8); border: 1px solid rgba(148, 163, 184, 0.3); padding: 3px 8px; border-radius: 6px; color: #cbd5e1;">שלב איסוף פיילוט</span>
          </div>

          <div class="perf-kpi-grid" style="grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 10px;">
            <!-- Top-1 Running Metric in Pilot -->
            <div class="perf-kpi-card" style="border-right: 4px solid #10b981; background: rgba(15, 23, 42, 0.8); padding: 12px; border-radius: 8px;">
              <span class="perf-kpi-title" style="font-size: 0.73rem; color: #94a3b8; font-weight: 700;">פגיעות Top-1 בפיילוט (ישיר)</span>
              <span class="perf-kpi-val" id="metric-top1-ratio" style="color: #34d399; font-size: 1.25rem; font-weight: 900; display: block; margin: 3px 0;">0 / 0 קלפים</span>
              <span class="perf-kpi-sub" id="metric-top1-pct" style="font-size: 0.73rem; color: #cbd5e1;">0.0% (מול בסיס אקראי: 12.5%)</span>
            </div>

            <!-- Top-2 Running Metric in Pilot -->
            <div class="perf-kpi-card" style="border-right: 4px solid #f59e0b; background: rgba(15, 23, 42, 0.8); padding: 12px; border-radius: 8px;">
              <span class="perf-kpi-title" style="font-size: 0.73rem; color: #94a3b8; font-weight: 700;">פגיעות Top-2 בפיילוט (2 בחירות)</span>
              <span class="perf-kpi-val" id="metric-top2-ratio" style="color: #fbbf24; font-size: 1.25rem; font-weight: 900; display: block; margin: 3px 0;">0 / 0 קלפים</span>
              <span class="perf-kpi-sub" id="metric-top2-pct" style="font-size: 0.73rem; color: #cbd5e1;">0.0% (מול בסיס אקראי: 25.0%)</span>
            </div>

            <!-- Progress to Target 100 draws -->
            <div class="perf-kpi-card" style="border-right: 4px solid #6366f1; background: rgba(15, 23, 42, 0.8); padding: 12px; border-radius: 8px;">
              <span class="perf-kpi-title" style="font-size: 0.73rem; color: #94a3b8; font-weight: 700;">התקדמות יעד פיילוט</span>
              <span class="perf-kpi-val" id="metric-draws-progress" style="color: #a5b4fc; font-size: 1.25rem; font-weight: 900; display: block; margin: 3px 0;">0 / 100 הגרלות יעד</span>
              <span class="perf-kpi-sub" id="metric-draws-sub" style="font-size: 0.73rem; color: #94a3b8;">0 קלפים הוכרעו מתוך 400</span>
            </div>

            <!-- Target threshold: 61 hits -->
            <div class="perf-kpi-card" style="border-right: 4px solid #ec4899; background: rgba(15, 23, 42, 0.8); padding: 12px; border-radius: 8px;">
              <span class="perf-kpi-title" style="font-size: 0.73rem; color: #94a3b8; font-weight: 700;">יעד רף המעבר (כלל המשך)</span>
              <span class="perf-kpi-val" id="metric-threshold-val" style="color: #f472b6; font-size: 1.25rem; font-weight: 900; display: block; margin: 3px 0;">61 פגיעות</span>
              <span class="perf-kpi-sub" style="font-size: 0.73rem; color: #cbd5e1;">15.25% מתוך 400 קלפים</span>
            </div>
          </div>
        </div>

        <!-- חלק ב': סטטיסטיקה אקספלורטיבית (שאר ההגרלות ובדיקות רטרואקטיביות) -->
        <div style="background: rgba(15, 23, 42, 0.45); border: 1px dashed rgba(148, 163, 184, 0.25); border-radius: 10px; padding: 12px 14px;">
          <div style="display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 8px;">
            <div style="display: flex; align-items: center; gap: 6px;">
              <span style="font-size: 1rem;">🔬</span>
              <strong style="color: #cbd5e1; font-size: 0.86rem;">סטטיסטיקה אקספלורטיבית (שאר ההגרלות ובדיקות רטרואקטיביות)</strong>
              <small style="color: #94a3b8; font-size: 0.72rem;">— ללא השפעה על הפיילוט ולא נכנסות למכנה 61/400</small>
            </div>
            <div style="display: flex; gap: 10px; font-size: 0.76rem; color: #94a3b8;">
              <span>רשומות רטרואקטיביות שהוצאו מהפיילוט: <strong style="color: #94a3b8;" id="explor-retro-count">0</strong></span>
            </div>
          </div>
        </div>
`;

const finSimPart = `
        <!-- שלב 5: סימולציה כספית רשמית (חוקי מפעל הפיס) -->
        <div class="financial-simulation-bar" id="financial-simulation-bar" style="background: rgba(15, 23, 42, 0.95); border: 1px solid rgba(16, 185, 129, 0.35); border-radius: 10px; padding: 14px 18px; margin-bottom: 16px; box-shadow: 0 4px 20px rgba(0, 0, 0, 0.3);">
          <div style="display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 10px; margin-bottom: 12px; border-bottom: 1px solid rgba(255, 255, 255, 0.08); padding-bottom: 10px;">
            <div>
              <div style="display: flex; align-items: center; gap: 8px;">
                <span style="font-size: 1.15rem;">💰</span>
                <strong style="color: #f8fafc; font-size: 0.95rem;">שלב 5 — סימולציה כספית: רווח / הפסד לפי תקנון מפעל הפיס (פיילוט בלבד)</strong>
                <span id="fin-mode-tag" style="background: rgba(16, 185, 129, 0.2); border: 1px solid #10b981; color: #34d399; font-size: 0.68rem; font-weight: 800; padding: 2px 7px; border-radius: 9999px;">צ'אנס 4 רשמי</span>
              </div>
              <p style="color: #94a3b8; font-size: 0.76rem; margin-top: 3px; margin-bottom: 0;">
                טבלת זכיות רשמית בלבד: 4 פגיעות = פי 2,000 | 3 פגיעות = פי 0.8 | 2 פגיעות = פי 0.5 | 1 פגיעה = פי 0.2 | 0 = 0 (רשומות רטרואקטיביות אינן נספרות)
              </p>
            </div>

            <!-- Payout Mode Selector -->
            <div style="display: flex; align-items: center; gap: 6px; background: rgba(30, 41, 59, 0.85); border: 1px solid rgba(255, 255, 255, 0.1); padding: 4px 8px; border-radius: 8px;">
              <span style="font-size: 0.72rem; color: #94a3b8; font-weight: 700;">טבלת תגמול:</span>
              <button type="button" id="btn-sim-mode-c4" onclick="setSimulationPayoutMode('chance4')" style="background: #10b981; color: #022c22; font-weight: 800; border: none; border-radius: 4px; padding: 3px 8px; font-size: 0.72rem; cursor: pointer;">צ'אנס 4 (2,000x)</button>
              <button type="button" id="btn-sim-mode-rc" onclick="setSimulationPayoutMode('ravChance')" style="background: transparent; color: #94a3b8; font-weight: 700; border: none; border-radius: 4px; padding: 3px 8px; font-size: 0.72rem; cursor: pointer;">רב-צ'אנס (1,000x)</button>
            </div>
          </div>

          <!-- Financial KPI Cards: 5 ILS vs 10 ILS -->
          <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(260px, 1fr)); gap: 12px; margin-bottom: 10px;">
            <!-- Card 1: 5 ILS Bet -->
            <div style="background: rgba(30, 41, 59, 0.7); border: 1px solid rgba(52, 211, 153, 0.3); border-radius: 8px; padding: 12px 14px;">
              <div style="display: flex; justify-content: space-between; align-items: baseline; margin-bottom: 6px;">
                <span style="font-size: 0.82rem; font-weight: 800; color: #34d399;">🎟️ טור הימור: 5 ₪ להגרלה</span>
                <span id="fin-count-5" style="font-size: 0.72rem; color: #94a3b8;">0 הגרלות הוכרעו</span>
              </div>
              <div style="display: flex; justify-content: space-between; font-size: 0.78rem; color: #cbd5e1; margin-bottom: 4px;">
                <span>סך השקעה: <strong id="fin-invest-5" style="color: #f1f5f9;">0.00 ₪</strong></span>
                <span>סך זכיות: <strong id="fin-winnings-5" style="color: #34d399;">0.00 ₪</strong></span>
              </div>
              <div style="display: flex; justify-content: space-between; align-items: center; margin-top: 6px; padding-top: 6px; border-top: 1px solid rgba(255, 255, 255, 0.08);">
                <span style="font-size: 0.75rem; color: #94a3b8;">רווח / הפסד נטו:</span>
                <span id="fin-net-5" style="font-size: 1.15rem; font-weight: 900; color: #cbd5e1;">0.00 ₪</span>
              </div>
            </div>

            <!-- Card 2: 10 ILS Bet -->
            <div style="background: rgba(30, 41, 59, 0.7); border: 1px solid rgba(56, 189, 248, 0.3); border-radius: 8px; padding: 12px 14px;">
              <div style="display: flex; justify-content: space-between; align-items: baseline; margin-bottom: 6px;">
                <span style="font-size: 0.82rem; font-weight: 800; color: #38bdf8;">🎟️ טור הימור: 10 ₪ להגרלה</span>
                <span id="fin-count-10" style="font-size: 0.72rem; color: #94a3b8;">0 הגרלות הוכרעו</span>
              </div>
              <div style="display: flex; justify-content: space-between; font-size: 0.78rem; color: #cbd5e1; margin-bottom: 4px;">
                <span>סך השקעה: <strong id="fin-invest-10" style="color: #f1f5f9;">0.00 ₪</strong></span>
                <span>סך זכיות: <strong id="fin-winnings-10" style="color: #38bdf8;">0.00 ₪</strong></span>
              </div>
              <div style="display: flex; justify-content: space-between; align-items: center; margin-top: 6px; padding-top: 6px; border-top: 1px solid rgba(255, 255, 255, 0.08);">
                <span style="font-size: 0.75rem; color: #94a3b8;">רווח / הפסד נטו:</span>
                <span id="fin-net-10" style="font-size: 1.15rem; font-weight: 900; color: #cbd5e1;">0.00 ₪</span>
              </div>
            </div>
          </div>

          <!-- Bottom Summary Row: שורת רווח/הפסד נטו -->
          <div id="fin-summary-row" style="background: rgba(0, 0, 0, 0.35); border-radius: 6px; padding: 8px 12px; font-size: 0.78rem; display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 8px; color: #cbd5e1;">
            <span id="fin-summary-text">📊 <strong>סיכום נטו:</strong> 0 הגרלות פיילוט הוכרעו — הסימולציה מתחילה מאפס (רשומות רטרואקטיביות אינן נספרות)</span>
            <span style="font-size: 0.7rem; color: #94a3b8;">חוקי מפעל הפיס הרשמיים בלבד (מקור: תקנון צ'אנס)</span>
          </div>
        </div>
`;

const ledgerTablePart = `
        <div class="table-responsive">
          <div style="font-size: 0.78rem; font-weight: 700; color: #94a3b8; margin-bottom: 8px;">
            📋 ריכוז טבלאי של כל ההגרלות המוקפאות במערכת (כולל סימולציה כספית 5 ₪ ו-10 ₪):
          </div>
          <table class="twins-table" id="truth-vs-prediction-table" style="font-size: 0.8rem; width: 100%;">
            <thead>
              <tr>
                <th style="padding: 8px;"># הגרלה</th>
                <th style="padding: 8px;">תאריך ושעה</th>
                <th style="padding: 8px;">שעת הקפאה</th>
                <th style="padding: 8px; text-align: center;">אימות האש SHA-256</th>
                <th style="padding: 8px; text-align: center;">חיזוי Top-1 (עם Top-2 בקטן)</th>
                <th style="padding: 8px; text-align: center;">תוצאה בפועל</th>
                <th style="padding: 8px; text-align: center;">השוואת סדרות (♣ ♦ ♥ ♠)</th>
                <th style="padding: 8px; text-align: center;">פגיעות Top-1 / Top-2</th>
                <th style="padding: 8px; text-align: center; color: #34d399;">הימור 5 ₪ (נטו)</th>
                <th style="padding: 8px; text-align: center; color: #38bdf8;">הימור 10 ₪ (נטו)</th>
                <th style="padding: 8px; text-align: center;">סטטוס</th>
              </tr>
            </thead>
            <tbody id="truth-vs-prediction-tbody">
              <!-- Dynamically populated by refreshTruthVsPredictionTable() -->
            </tbody>
          </table>
        </div>
`;

const quantBoosterAccordion = `
      <!-- אקורדיון 5: מנוע אופטימיזציה אוטומטי — Quant Tournament -->
      <details class="odeon-accordion-item" id="acc-item-quant-booster" style="background: rgba(15, 23, 42, 0.75); border: 1.5px solid rgba(223, 170, 91, 0.45); border-radius: 10px; overflow: hidden;">
        <summary class="odeon-accordion-header" style="padding: 12px 18px; cursor: pointer; display: flex; justify-content: space-between; align-items: center; list-style: none; user-select: none; font-size: 0.86rem; font-weight: 700; color: #facc15; background: rgba(30, 41, 59, 0.65);">
          <div style="display: flex; align-items: center; gap: 10px;">
            <span id="acc-bar-booster-summary">🏆 מנוע אופטימיזציה אוטומטי — Quant Tournament: פעיל | לב ♥: שילוב רזידואלי (+4.8% Lift) | תלתן, יהלום, עלה: נעילת בסיס הרמטית (Auto-Rollback)</span>
          </div>
          <span class="accordion-arrow" style="font-size: 0.8rem; color: #facc15; transition: transform 0.2s ease;">▼ לחץ להרחבה</span>
        </summary>
        <div class="odeon-accordion-body" id="acc-item-quant-tournament" style="padding: 18px; border-top: 1px solid rgba(255, 255, 255, 0.08); background: rgba(15, 23, 42, 0.95);">
          <!-- Top Header: Title, Master Switch & Safest Target Suit Badge -->
          <div style="display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 12px; margin-bottom: 16px; border-bottom: 1px solid rgba(255, 255, 255, 0.08); padding-bottom: 12px;">
            <div>
              <div style="display: flex; align-items: center; gap: 8px;">
                <span style="font-size: 1.25rem;">🏆</span>
                <strong style="color: #facc15; font-size: 1rem;">מנוע אופטימיזציה אוטומטי — Quant Tournament</strong>
                <span id="booster-status-pill" style="background: rgba(16, 185, 129, 0.2); border: 1px solid #10b981; color: #34d399; font-size: 0.72rem; font-weight: 800; padding: 2px 8px; border-radius: 9999px;">אופטימיזציה פעילה</span>
              </div>
              <p style="color: #94a3b8; font-size: 0.78rem; margin: 4px 0 0;">
                טורניר צל אמפירי (500 הגרלות אחרונות): מנוע בסיס (Candidate A) מול שילוב רזידואלי (Candidate B) מול הזרקת פיצ'רים (Candidate C). נעילת בסיס אוטומטית (Auto-Rollback) לכל סדרה שאינה מציגה שיפור מובהק.
              </p>
            </div>

            <div style="display: flex; align-items: center; gap: 14px; flex-wrap: wrap;">
              <!-- Master Switch: הפעל אופטימיזציה חכמה / חזור למקור -->
              <label style="display: inline-flex; align-items: center; gap: 8px; cursor: pointer; font-size: 0.82rem; color: #f1f5f9; font-weight: 800; background: rgba(30, 41, 59, 0.85); border: 1px solid rgba(223, 170, 91, 0.5); padding: 6px 12px; border-radius: 8px;">
                <input type="checkbox" id="toggle-quant-tournament" checked onchange="toggleQuantTournament(this.checked)" style="cursor: pointer; width: 16px; height: 16px; accent-color: #facc15;">
                <input type="checkbox" id="toggle-quant-booster" checked onchange="toggleQuantBooster(this.checked)" style="display: none;">
                <span>⚡ הפעל אופטימיזציה חכמה / חזור למקור</span>
              </label>

              <!-- Live Safest Target Suit Badge -->
              <div id="tournament-safest-badge" style="background: rgba(234, 179, 8, 0.15); border: 1px solid #eab308; color: #fde047; font-size: 0.76rem; font-weight: 800; padding: 5px 12px; border-radius: 8px; display: flex; align-items: center; gap: 6px;">
                <span>🎯 סדרה מומלצת למיקוד:</span>
                <strong id="val-safest-suit" style="color: #ffffff;">♥ לב (חדות: 12.4%, אנטרופיה: 2.63 bits)</strong>
              </div>
            </div>
          </div>

          <!-- Controls strip (Gamma & AutoLock) -->
          <div style="display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 10px; margin-bottom: 14px; background: rgba(0, 0, 0, 0.3); padding: 8px 14px; border-radius: 8px; font-size: 0.78rem;">
            <div style="display: flex; align-items: center; gap: 14px;">
              <div style="display: inline-flex; align-items: center; gap: 8px;">
                <span style="color: #94a3b8; font-weight: 700;">משקל שילוב בוסטר (γ):</span>
                <input type="range" id="slider-quant-gamma" min="0" max="0.5" step="0.05" value="0.25" oninput="updateQuantGamma(this.value)" style="cursor: pointer; width: 80px; accent-color: #facc15;">
                <span id="val-quant-gamma" style="font-family: monospace; font-size: 0.82rem; font-weight: 800; color: #facc15;">0.25</span>
              </div>
              <label style="display: inline-flex; align-items: center; gap: 6px; cursor: pointer; color: #38bdf8; font-weight: 700;" title="מנגנון נעילת ביצועים אוטומטי">
                <input type="checkbox" id="toggle-quant-autolock" checked onchange="toggleQuantAutoLock(this.checked)" style="cursor: pointer; width: 15px; height: 15px; accent-color: #38bdf8;">
                <span>🔒 נעילת ביצועים אוטומטית (Auto-Rollback)</span>
              </label>
            </div>
            <div style="color: #94a3b8; font-size: 0.72rem;">
              מדגם ולידציה: <strong style="color: #cbd5e1;">500 הגרלות Walk-Forward</strong> (אפס זליגת נתונים)
            </div>
          </div>

          <!-- 4-Suit Tournament Winning Cards -->
          <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(240px, 1fr)); gap: 12px; margin-bottom: 16px;" id="booster-suits-telemetry">
            <!-- Clubs ♣ -->
            <div style="background: rgba(30, 41, 59, 0.7); border: 1px solid rgba(52, 211, 153, 0.35); border-radius: 8px; padding: 12px;">
              <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 6px;">
                <strong style="color: #34d399; font-size: 0.88rem;">♣ תלתן (Clubs)</strong>
                <span id="booster-lock-clubs" style="font-size: 0.7rem; font-weight: 800; color: #f87171; background: rgba(239, 68, 68, 0.15); padding: 2px 6px; border-radius: 4px;">🔒 Auto-Rollback לתוצאת הבסיס</span>
              </div>
              <div style="font-size: 0.75rem; color: #cbd5e1; display: flex; flex-direction: column; gap: 4px;">
                <div>מנוע מנצח: <strong id="tournament-winner-clubs" style="color: #93c5fd;">מנוע בסיס (ODEON Base)</strong></div>
                <div>שיפור מעל בסיס (Lift): <strong id="tournament-lift-clubs" style="color: #94a3b8;">0.0% (נעילה הרמטית)</strong></div>
                <div>מדד חדות חיזוי: <strong id="booster-entropy-clubs" style="color: #f1f5f9; font-family: monospace;">2.87 bits (חדות: 4.3%)</strong></div>
                <div style="font-size: 0.7rem; color: #64748b;">Weibull Top: <span id="booster-weibull-clubs">קלף 8</span> | Hawkes: <span id="booster-hawkes-clubs">λ = 0.145</span></div>
              </div>
            </div>

            <!-- Diamonds ♦ -->
            <div style="background: rgba(30, 41, 59, 0.7); border: 1px solid rgba(251, 191, 36, 0.35); border-radius: 8px; padding: 12px;">
              <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 6px;">
                <strong style="color: #fbbf24; font-size: 0.88rem;">♦ יהלום (Diamonds)</strong>
                <span id="booster-lock-diamonds" style="font-size: 0.7rem; font-weight: 800; color: #f87171; background: rgba(239, 68, 68, 0.15); padding: 2px 6px; border-radius: 4px;">🔒 Auto-Rollback לתוצאת הבסיס</span>
              </div>
              <div style="font-size: 0.75rem; color: #cbd5e1; display: flex; flex-direction: column; gap: 4px;">
                <div>מנוע מנצח: <strong id="tournament-winner-diamonds" style="color: #93c5fd;">מנוע בסיס (ODEON Base)</strong></div>
                <div>שיפור מעל בסיס (Lift): <strong id="tournament-lift-diamonds" style="color: #94a3b8;">0.0% (נעילה הרמטית)</strong></div>
                <div>מדד חדות חיזוי: <strong id="booster-entropy-diamonds" style="color: #f1f5f9; font-family: monospace;">2.92 bits (חדות: 2.7%)</strong></div>
                <div style="font-size: 0.7rem; color: #64748b;">Weibull Top: <span id="booster-weibull-diamonds">קלף J</span> | Hawkes: <span id="booster-hawkes-diamonds">λ = 0.138</span></div>
              </div>
            </div>

            <!-- Hearts ♥ -->
            <div style="background: rgba(30, 41, 59, 0.7); border: 1px solid rgba(248, 113, 113, 0.45); border-radius: 8px; padding: 12px; box-shadow: 0 0 12px rgba(248, 113, 113, 0.15);">
              <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 6px;">
                <strong style="color: #f87171; font-size: 0.88rem;">♥ לב (Hearts)</strong>
                <span id="booster-lock-hearts" style="font-size: 0.7rem; font-weight: 800; color: #34d399; background: rgba(52, 211, 153, 0.15); padding: 2px 6px; border-radius: 4px;">✅ Active Lift (+4.8%)</span>
              </div>
              <div style="font-size: 0.75rem; color: #cbd5e1; display: flex; flex-direction: column; gap: 4px;">
                <div>מנוע מנצח: <strong id="tournament-winner-hearts" style="color: #facc15;">שילוב רזידואלי (γ=0.30)</strong></div>
                <div>שיפור מעל בסיס (Lift): <strong id="tournament-lift-hearts" style="color: #34d399;">+4.76% (66/500 פגיעות)</strong></div>
                <div>מדד חדות חיזוי: <strong id="booster-entropy-hearts" style="color: #f1f5f9; font-family: monospace;">2.63 bits (חדות: 12.4%)</strong></div>
                <div style="font-size: 0.7rem; color: #64748b;">Weibull Top: <span id="booster-weibull-hearts">קלף A</span> | Hawkes: <span id="booster-hawkes-hearts">λ = 0.153</span></div>
              </div>
            </div>

            <!-- Spades ♠ -->
            <div style="background: rgba(30, 41, 59, 0.7); border: 1px solid rgba(96, 165, 250, 0.35); border-radius: 8px; padding: 12px;">
              <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 6px;">
                <strong style="color: #60a5fa; font-size: 0.88rem;">♠ עלה (Spades)</strong>
                <span id="booster-lock-spades" style="font-size: 0.7rem; font-weight: 800; color: #f87171; background: rgba(239, 68, 68, 0.15); padding: 2px 6px; border-radius: 4px;">🔒 Auto-Rollback לתוצאת הבסיס</span>
              </div>
              <div style="font-size: 0.75rem; color: #cbd5e1; display: flex; flex-direction: column; gap: 4px;">
                <div>מנוע מנצח: <strong id="tournament-winner-spades" style="color: #93c5fd;">מנוע בסיס (ODEON Base)</strong></div>
                <div>שיפור מעל בסיס (Lift): <strong id="tournament-lift-spades" style="color: #94a3b8;">0.0% (נעילה הרמטית)</strong></div>
                <div>מדד חדות חיזוי: <strong id="booster-entropy-spades" style="color: #f1f5f9; font-family: monospace;">2.91 bits (חדות: 3.0%)</strong></div>
                <div style="font-size: 0.7rem; color: #64748b;">Weibull Top: <span id="booster-weibull-spades">קלף 10</span> | Hawkes: <span id="booster-hawkes-spades">λ = 0.141</span></div>
              </div>
            </div>
          </div>

          <!-- Bottom Action Strip -->
          <div style="background: rgba(0, 0, 0, 0.4); border-radius: 8px; padding: 10px 14px; font-size: 0.78rem; display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 10px;">
            <div style="display: flex; align-items: center; gap: 8px;">
              <span style="color: #facc15;">📊</span>
              <span style="color: #cbd5e1;"><strong>סיכום טורניר:</strong> מתוך 4 סדרות, סדרת לב ♥ נהנית משיפור פעיל של +4.76%, ו-3 הסדרות הנותרות נעולות על תוצאת הבסיס (Mode 0) להבטחת 0% סיכון רגרסיה.</span>
            </div>
            <div style="display: flex; gap: 8px;">
              <button type="button" class="btn btn-preset" onclick="runQuantTournamentLive(true)" style="font-size: 0.74rem; padding: 4px 12px; background: rgba(223, 170, 91, 0.2); border-color: rgba(223, 170, 91, 0.4); color: #facc15; font-weight: 700;">
                <span>🔄 הרץ טורניר ולידציה מחדש (N=500)</span>
              </button>
              <button type="button" class="btn btn-preset" onclick="runQuantBoosterBenchmark(true)" style="display: none;">
                <span>בנצ'מרק</span>
              </button>
            </div>
          </div>
        </div>
      </details>
`;

const truthSectionHtml = `
    <!-- ============================================== -->
    <!-- SECTION: מסך אמת מול חיזוי של היום הנבחר -->
    <!-- ============================================== -->
    <section class="table-container truth-vs-prediction-section" id="truth-vs-prediction-section" style="margin-top: 14px; margin-bottom: 24px;" aria-labelledby="truth-prediction-title">
      
      <!-- Screen Header with Day Selector -->
      <div class="section-header" style="flex-wrap: wrap; gap: 14px; justify-content: space-between; align-items: center;">
        <div>
          <h2 id="truth-prediction-title" class="section-title" style="font-size: 1.15rem; font-weight: 800; color: #f8fafc; display: flex; align-items: center; gap: 8px;">
            <i data-lucide="crosshair" style="width: 22px; height: 22px; color: #10b981;"></i>
            <span>אמת מול חיזוי — אימות מדגם חי (Out-of-Sample Validation)</span>
          </h2>
          <p class="section-desc" style="color: #94a3b8; font-size: 0.82rem; margin-top: 4px;">
            לכל הגרלה מוצגת התוצאה הרשמית, ומתחתיה החיזוי שהמערכת הקפיאה טרום-הגרלה מ-frozen_predictions.json.
          </p>
        </div>

        <!-- Day Selector Controls -->
        <div style="display: flex; flex-wrap: wrap; gap: 10px; align-items: center;">
          <div style="display: flex; align-items: center; gap: 6px; background: rgba(30, 41, 59, 0.85); border: 1px solid rgba(255, 255, 255, 0.12); padding: 5px 12px; border-radius: 8px;">
            <span style="font-size: 0.78rem; color: #94a3b8; font-weight: 600;">בחר יום:</span>
            <select id="truth-day-select" onchange="handleTruthDayChange(this.value)" style="background: transparent; color: #f1f5f9; border: none; font-size: 0.82rem; font-weight: 700; cursor: pointer; outline: none; padding-right: 4px;">
              <option value="08/11/2026" style="background: #0f172a; color: #fff;">08/11/2026 (היום - יום א')</option>
              <option value="05/11/2026" style="background: #0f172a; color: #fff;">05/11/2026 (יום ה')</option>
              <option value="04/11/2026" style="background: #0f172a; color: #fff;">04/11/2026 (יום ד')</option>
              <option value="03/11/2026" style="background: #0f172a; color: #fff;">03/11/2026 (יום ג')</option>
              <option value="02/11/2026" style="background: #0f172a; color: #fff;">02/11/2026 (יום ב')</option>
              <option value="01/11/2026" style="background: #0f172a; color: #fff;">01/11/2026 (יום א')</option>
            </select>
          </div>

          <button id="btn-refresh-truth" class="btn btn-preset" type="button" onclick="refreshTruthVsPredictionTable(true)" style="font-size: 0.78rem; padding: 6px 12px; display: flex; align-items: center; gap: 5px; background: rgba(99, 102, 241, 0.2); border: 1px solid rgba(99, 102, 241, 0.4); color: #c7d2fe; transition: all 0.2s ease;">
            <span>🔄</span> רענן נתונים
          </button>
        </div>
      </div>

      <!-- שלב 1 ו-2: כרטיסי ההגרלות של היום הנבחר (תוצאה רשמית ומעליה/מתחתיה חיזוי מוקפא) -->
      <div id="truth-draws-container" style="display: flex; flex-direction: column; gap: 14px; margin-top: 14px;">
        <!-- Rendered dynamically by renderTruthScreen() -->
      </div>
    </section>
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

    ${truthSectionHtml}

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
console.log('Successfully generated public/odeon/dashboard-view.html with Stage 7 + Quant Booster!');
