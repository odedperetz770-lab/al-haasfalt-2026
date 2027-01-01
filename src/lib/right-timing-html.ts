import { shell, escapeHtml, renderIntakeGeneratedPair } from "./admin-shell";
import type { RightTimingRequestRow } from "./right-timing-db";
import type { NatalPositions, TimingVerdict } from "./astrology-engine";
import { dmy, describeTransitAspect, scoreTransitAspect, type RankedWindow, type TransitAspect } from "./natal-aspects";
import { knowledgeAppendixHtml } from "./knowledge-report";
import { renderTimingReportBlock } from "./timing-report-view";
import type { HebrewLayer } from "./hebrew-calendar";
import { RIGHT_TIMING_BRAND } from "../data/right-timing-brand";
import {
  getZodiacCareerProfile,
  getZodiacActionGuidance,
  type ZodiacCareerProfile,
} from "./zodiac-career-matrix";

interface RightTimingReportOutput {
  natal?: NatalPositions | null;
  timingVerdict: TimingVerdict;
  birthCityName?: string;
  engine?: string;
  transits?: { jupiterSign?: string; saturnSign?: string; mercuryRetrograde?: boolean };
  aiSource?: string;
  selectedZodiacSign?: string;
  targetAction?: string;
  /** Windows ranked by rules + natal-transit aspects (natal-aspects.ts), stored by the worker next to timingVerdict. */
  rankedWindows?: RankedWindow[];
  /** Transits to the natal chart for the asked range (natal-aspects.ts). */
  transitAspects?: TransitAspect[];
  /** Rule-based windows (timing-rules.ts), computed after payment. */
  timingReport?: Parameters<typeof renderTimingReportBlock>[0];
  hebrewLayer?: HebrewLayer | null;
  motherName?: string;
  aiDiagnosis?: {
    timeReading?: Array<{ when: string; sky?: string; use: string }>;
    questionsToAsk?: string[];
    openingLine?: string;
    astrologicalAnalysis?: string;
    hebrewLayerNote?: string;
    dilemmaSummary?: string;
    careerVerdict?: string;
    reasonedRecommendation?: string;
    whatCouldChangeIt?: string;
    optionsComparison?: Array<{ option: string; pros: string; risks: string; fit: string }>;
    factsAssumptionsMissing?: { facts?: string[]; assumptions?: string[]; missingInfo?: string[] };
    firstStep?: string;
    plan14Days?: string[];
    checkpoint?: string;
    actionSteps?: string[];
    practicalRecommendation?: string;
    nowSuitable?: string;
    nextWindow?: string;
    changeReadinessIndex?: number;
    source?: string;
    zodiacProfile?: ZodiacCareerProfile;
    zodiacActionGuidance?: string;
  } | null;
}

function hasNatal(output: RightTimingReportOutput): output is RightTimingReportOutput & { natal: NatalPositions } {
  return Boolean(output.natal && output.natal.sunSign);
}

const fmtScore = (n: number) => (n > 0 ? "+" + n : String(n));

/** "חלונות הזמן המומלצים": the ranked windows as stored (dates, score, reasons). Empty when nothing is stored. */
export function renderRankedWindowsSection(windows: RankedWindow[] | undefined): string {
  if (!Array.isArray(windows) || !windows.length) return "";
  const items = windows
    .map((w, i) => `<li class="rt-rank-item">
        <strong>${i + 1}. ${escapeHtml(dmy(w.start))} עד ${escapeHtml(dmy(w.end))}</strong>
        <span class="rt-rank-score">ציון ${escapeHtml(fmtScore(w.score))}</span>
        ${Array.isArray(w.reasons) && w.reasons.length ? `<ul>${w.reasons.map((r) => `<li>${escapeHtml(r)}</li>`).join("")}</ul>` : ""}
      </li>`)
    .join("");
  return `<div class="rt-card rt-ranked">
    <h3 style="margin:0 0 8px;font-size:1.05rem;">חלונות הזמן המומלצים</h3>
    <ol class="rt-rank-list">${items}</ol>
    <p class="muted" style="font-size:0.8rem;margin:0;">הציון הוא כלל אצבע מסורתי שמחושב מהתאריכים, לא תחזית.</p>
  </div>`;
}

/** "היבטי המעבר המרכזיים": the 10 transit aspects with the largest absolute score. */
export function renderTransitAspectsSection(aspects: TransitAspect[] | undefined): string {
  if (!Array.isArray(aspects) || !aspects.length) return "";
  const top = aspects
    .map((a) => ({ a, score: scoreTransitAspect(a) }))
    .sort((x, y) => Math.abs(y.score) - Math.abs(x.score))
    .slice(0, 10);
  const items = top
    .map(({ a, score }) => `<li class="rt-rank-item">${escapeHtml(describeTransitAspect(a))}${score !== 0 ? ` <span class="rt-rank-score">ציון ${escapeHtml(fmtScore(score))}</span>` : ""}</li>`)
    .join("");
  return `<div class="rt-card rt-ranked">
    <h3 style="margin:0 0 8px;font-size:1.05rem;">היבטי המעבר המרכזיים</h3>
    <ul class="rt-rank-list">${items}</ul>
  </div>`;
}

/** 3.3: "ההחלטה שלך בעמוד אחד" — first block in report & email (olive palette, no extra AI call). */
export function renderOnePageSummary(output: RightTimingReportOutput, customerQuestion?: string): string {
  const ai = output.aiDiagnosis;
  const q = (customerQuestion || ai?.dilemmaSummary || "").trim();
  const verdict = (ai?.careerVerdict || output.timingVerdict?.verdictLabel || "").trim();
  const firstStep = (ai?.firstStep || ai?.actionSteps?.[0] || "").trim();
  const tr = output.timingReport as {
    windows?: Array<{ start: string; end: string }>;
    avoid?: Array<{ start: string; end: string; text: string }>;
  } | undefined;
  const top3 = (tr?.windows ?? []).slice(0, 3);
  const firstAvoid = tr?.avoid?.[0];
  const fmtHeDate = (iso: string) =>
    new Intl.DateTimeFormat("he-IL", { timeZone: "Asia/Jerusalem", weekday: "short", day: "numeric", month: "numeric", hour: "2-digit", minute: "2-digit", hour12: false }).format(new Date(iso));
  const fmtShort = (iso: string) =>
    new Intl.DateTimeFormat("he-IL", { timeZone: "Asia/Jerusalem", day: "numeric", month: "numeric", year: "numeric" }).format(new Date(iso));

  if (!q && !verdict && !top3.length && !firstStep) return "";
  return `<section class="rt-card rt-one-page" style="background:#EEF0E6;border:2px solid #5B6B3A;border-radius:12px;padding:18px 20px;margin-bottom:18px;color:#1F2415;">
    <p style="margin:0 0 4px;font-size:12px;font-weight:800;color:#5B6B3A;">${escapeHtml(RIGHT_TIMING_BRAND.name)} · סיכום בעמוד אחד</p>
    <h2 style="margin:0 0 12px;font-size:1.25rem;font-weight:900;color:#1F2415;">ההחלטה שלך בעמוד אחד</h2>
    ${q ? `<p style="margin:0 0 8px;font-size:0.95rem;"><strong>השאלה שלך:</strong> ${escapeHtml(q.slice(0, 260))}</p>` : ""}
    ${verdict ? `<p style="margin:0 0 10px;padding:10px 12px;background:#FFFFFF;border-right:4px solid #5B6B3A;border-radius:8px;font-size:0.98rem;"><strong>הכיוון המומלץ:</strong> ${escapeHtml(verdict)}</p>` : ""}
    ${top3.length ? `<div style="margin:0 0 10px;"><strong>${top3.length === 1 ? "חלון הזמן הראשון" : `${top3.length} חלונות הזמן הראשונים`}:</strong><ol style="margin:4px 0 0;padding-right:20px;line-height:1.6;">${top3.map((w) => `<li>${escapeHtml(fmtHeDate(w.start))}</li>`).join("")}</ol></div>` : ""}
    ${firstAvoid ? `<p style="margin:0 0 10px;font-size:0.9rem;color:#3F4A28;"><strong>תקופה ראשונה להימנע ממנה:</strong> ${escapeHtml(fmtShort(firstAvoid.start))}–${escapeHtml(fmtShort(firstAvoid.end))} (${escapeHtml(firstAvoid.text)})</p>` : ""}
    ${firstStep ? `<p style="margin:0;padding:10px 12px;background:#3F4A28;color:#FFFFFF;border-radius:8px;font-size:0.95rem;"><strong>הצעד הראשון למחר בבוקר:</strong> ${escapeHtml(firstStep)}</p>` : ""}
  </section>`;
}

/** 27.12.2026: the time first, then the customer in relation to it. Every window says what to do in it. */
export function renderTimeReading(output: RightTimingReportOutput): string {
  const ai = output.aiDiagnosis;
  const windows = ai?.timeReading ?? [];
  const you = hasNatal(output) ? (ai?.astrologicalAnalysis || "").trim() : "";
  if (!windows.length && !you) return "";
  return `<section class="rt-card" style="background:#FFFFFF;border:1px solid #C8D0B4;border-radius:12px;padding:18px 20px;margin-bottom:18px;color:#1F2415;">
    ${windows.length ? `<h2 style="margin:0 0 10px;font-size:1.2rem;font-weight:900;color:#3F4A28;">הזמן: מה לעשות בכל חלון</h2>
    ${windows.map((w) => `<div style="margin:0 0 10px;padding:12px 14px;background:#EEF0E6;border-radius:8px;">
      <p style="margin:0 0 4px;font-weight:900;color:#3F4A28;">${escapeHtml(w.when)}</p>
      <p style="margin:0 0 4px;font-size:1rem;line-height:1.6;"><strong>${escapeHtml(w.use)}</strong></p>
      ${w.sky ? `<p style="margin:0;font-size:0.92rem;line-height:1.55;">${escapeHtml(w.sky)}</p>` : ""}
    </div>`).join("")}` : ""}
    ${you ? `<h2 style="margin:14px 0 8px;font-size:1.2rem;font-weight:900;color:#3F4A28;">את/ה ביחס לזמן</h2>
    <p style="margin:0;font-size:1rem;line-height:1.7;">${escapeHtml(you)}</p>` : ""}
  </section>`;
}

/** The questions to ask before deciding, and one ready opening sentence. */
export function renderQuestions(output: RightTimingReportOutput): string {
  const ai = output.aiDiagnosis;
  const qs = ai?.questionsToAsk ?? [];
  if (!qs.length && !ai?.openingLine) return "";
  return `<section class="rt-card" style="background:#FAFBF7;border:1px solid #C8D0B4;border-radius:12px;padding:18px 20px;margin-bottom:18px;color:#1F2415;">
    ${qs.length ? `<h2 style="margin:0 0 8px;font-size:1.2rem;font-weight:900;color:#3F4A28;">מה לשאול לפני שמחליטים</h2>
    <ul style="margin:0;padding-right:20px;line-height:1.7;">${qs.map((q) => `<li>${escapeHtml(q)}</li>`).join("")}</ul>` : ""}
    ${ai?.openingLine ? `<p style="margin:12px 0 0;padding:10px 12px;background:#EEF0E6;border-radius:8px;"><strong>משפט פתיחה מוכן:</strong> ${escapeHtml(ai.openingLine)}</p>` : ""}
  </section>`;
}

/** 3.2: "השכבה העברית" — Hebrew date, Sefer Yetzirah month sign, gematria, optional mother's name. */
export function renderHebrewLayerSection(output: RightTimingReportOutput): string {
  const hl = output.hebrewLayer;
  const note = output.aiDiagnosis?.hebrewLayerNote;
  if (!hl && !note) return "";
  return `<div class="rt-card" style="background:#FAFBF7;border:1px solid #C8D0B4;border-right:4px solid #5B6B3A;border-radius:12px;padding:16px 18px;margin-top:1rem;">
    <h3 style="margin:0 0 8px;font-size:1.05rem;color:#3F4A28;font-weight:800;">השכבה העברית (מסורת פרשנית)</h3>
    ${hl ? `<div class="rt-grid">
      ${hl.hebrewDob?.formatted ? `<div><span>תאריך לידה עברי</span><strong>${escapeHtml(hl.hebrewDob.formatted)}</strong></div>` : ""}
      ${hl.hebrewDob?.monthSign ? `<div><span>מזל החודש (ספר יצירה)</span><strong>${escapeHtml(hl.hebrewDob.monthSign)}</strong></div>` : ""}
      ${hl.nameGematria?.standard ? `<div><span>גימטריית השם</span><strong>${hl.nameGematria.standard} (מצומצם: ${hl.nameGematria.reduced})</strong></div>` : ""}
      ${output.motherName ? `<div><span>שם האם</span><strong>${escapeHtml(output.motherName)}${hl.motherGematria?.standard ? ` (${hl.motherGematria.standard})` : ""}</strong></div>` : ""}
    </div>` : ""}
    ${note ? `<p style="margin:8px 0 0;font-size:0.92rem;line-height:1.6;color:#2B331B;">${escapeHtml(note)}</p>` : ""}
    <p class="muted" style="font-size:0.8rem;margin:8px 0 0;">השכבה העברית מוצגת כמסורת פרשנית משלימה בלבד ואינה קובעת את ההמלצה המעשית.</p>
  </div>`;
}

function renderReport(output: RightTimingReportOutput, customerQuestion?: string, forCustomer = false): string {
  const { timingVerdict } = output;
  const verdictClass = timingVerdict.verdict === "favorable" ? "rt-good" : timingVerdict.verdict === "challenging" ? "rt-wait" : "rt-neutral";
  const verdictIcon = timingVerdict.verdict === "favorable" ? "✅" : timingVerdict.verdict === "challenging" ? "⏳" : "➖";
  const ai = output.aiDiagnosis;
  const transits = output.transits;

  const natalBlock = hasNatal(output)
    ? `<div class="rt-grid">
    <div><span>מזל חמה</span><strong>${escapeHtml(output.natal.sunSign)}</strong></div>
    <div><span>מזל ירח</span><strong>${escapeHtml(output.natal.moonSign)}</strong></div>
    <div><span>עיר לידה</span><strong>${escapeHtml(output.birthCityName || "")}</strong></div>
    <div><span>כוכב חמה</span><strong>${escapeHtml(output.natal.mercurySign)}</strong></div>
    <div><span>נוגה</span><strong>${escapeHtml(output.natal.venusSign)}</strong></div>
    <div><span>מאדים</span><strong>${escapeHtml(output.natal.marsSign)}</strong></div>
  </div>
  ${transits ? `<p class="muted" style="font-size:0.85rem;">מעברים כעת: צדק ב${escapeHtml(transits.jupiterSign || "")} · שבתאי ב${escapeHtml(transits.saturnSign || "")}${transits.mercuryRetrograde ? " · כוכב חמה בנסיגה גיאוצנטרית" : ""}.</p>` : ""}
  ${output.natal.angles ? `<div class="rt-grid">
    <div><span>אופק (עולה)</span><strong>${escapeHtml(output.natal.angles.ascendant.sign)} ${output.natal.angles.ascendant.degree}°</strong></div>
    <div><span>אמצע השמיים (MC)</span><strong>${escapeHtml(output.natal.angles.midheaven.sign)} ${output.natal.angles.midheaven.degree}°</strong></div>
    <div><span>שיטת בתים</span><strong>פלצידוס</strong></div>
  </div>` : `<p class="muted" style="font-size:0.85rem;">שעת לידה לא הוזנה — לכן אין אופק, אמצע שמיים ובתים (הם זזים כמזל שלם כל כשעתיים).</p>`}
  ${output.natal.planets?.length ? `<table style="width:100%;border-collapse:collapse;font-size:0.9rem;margin-top:0.5rem">
    <thead><tr><th style="text-align:right;padding:4px">גוף</th><th style="text-align:right;padding:4px">מזל</th><th style="text-align:right;padding:4px">מעלה</th>${output.natal.angles ? `<th style="text-align:right;padding:4px">בית</th>` : ""}</tr></thead>
    <tbody>${output.natal.planets.map((pl) => `<tr style="border-top:1px solid #e2e8f0"><td style="padding:4px">${escapeHtml(pl.nameHe)}</td><td style="padding:4px">${escapeHtml(pl.sign)}</td><td style="padding:4px">${pl.degree}°</td>${output.natal.angles ? `<td style="padding:4px">${pl.house ?? ""}</td>` : ""}</tr>`).join("")}</tbody>
  </table>` : ""}
  <p class="muted" style="font-size:0.8rem;">חישוב אסטרונומי מקומי (astronomy-engine): מיקומי השמש עד פלוטו, ומעברים עכשוויים. שעת הלידה הומרה לפי שעון ישראל ההיסטורי (כולל שעון קיץ). אופק, אמצע שמיים ובתי פלצידוס מחושבים לפי קואורדינטות עיר הלידה. מפת הלידה היא סעיף מרכזי בדוח; אסטרולוגיה היא מסורת פרשנית, לא מדע מוכח.</p>`
    : "";

  const activeSign = hasNatal(output) ? (output.selectedZodiacSign || output.natal?.sunSign || "") : "";
  const profile = hasNatal(output) ? (ai?.zodiacProfile || (activeSign ? getZodiacCareerProfile(activeSign) : undefined)) : undefined;
  const actionGuidance = hasNatal(output) ? (ai?.zodiacActionGuidance || (activeSign ? getZodiacActionGuidance(activeSign, output.targetAction) : undefined)) : undefined;

  const zodiacBlock = profile
    ? `<div class="rt-card rt-zodiac-profile">
    <div class="rt-profile-header">
      <div>
        <span class="rt-badge-element">יסוד ה${escapeHtml(profile.element)}</span>
        <h3 style="margin:0.35rem 0 0; font-size:1.15rem; color:#0f172a; font-weight:800;">
          פרופיל סוכן וארכיטיפ: מזל ${escapeHtml(profile.sign_he)} (${escapeHtml(profile.sign_en)})
        </h3>
        <p style="margin:0.25rem 0 0; font-size:0.95rem; font-weight:700; color:#b45309;">
          ${escapeHtml(profile.sales_archetype)}
        </p>
      </div>
    </div>
    <p style="margin:0.75rem 0 0.5rem; font-size:0.88rem; line-height:1.6; color:#334155;">
      <strong>סגנון מכירה בשטח:</strong> ${escapeHtml(profile.sales_style)}
    </p>
    <div class="rt-profile-cols">
      <div>
        <h4 style="margin:0 0 0.4rem; font-size:0.82rem; color:#065f46; font-weight:700;">✓ חוזקות שטח מובילות:</h4>
        <ul>
          ${profile.strengths.map((s) => `<li>${escapeHtml(s)}</li>`).join("")}
        </ul>
      </div>
      <div>
        <h4 style="margin:0 0 0.4rem; font-size:0.82rem; color:#9a3412; font-weight:700;">⚡ נקודות עיוורון מסחריות:</h4>
        <ul>
          ${profile.blindspots.map((b) => `<li>${escapeHtml(b)}</li>`).join("")}
        </ul>
      </div>
    </div>
    <div class="rt-profile-meta">
      <div><strong>ענפים אידיאליים:</strong> ${escapeHtml(profile.ideal_sectors)}</div>
      <div><strong>מבנה תגמול מועדף:</strong> ${escapeHtml(profile.compensation_preference)}</div>
    </div>
    ${actionGuidance ? `
    <div class="rt-action-guidance">
      <strong>המלצה ממוקדת למהלך שעל הפרק:</strong> ${escapeHtml(actionGuidance)}
    </div>` : ""}
  </div>`
    : "";

  const aiSource = output.aiSource || ai?.source || (ai ? "unknown" : "none");
  const sourceLabel =
    aiSource === "claude"
      ? "Claude על הדילמה שהוזנה"
      : aiSource === "gemini"
        ? "Gemini על הדילמה שהוזנה"
        : aiSource === "rule-based" || aiSource === "season-fallback"
          ? "מבוסס כללים (גיבוי מובנה — ללא הפקת AI)"
          : ai
            ? "מקור לא סומן"
            : "אין טקסט אישי (הכתיבה האוטומטית לא הצליחה)";

  const optionsHtml = ai?.optionsComparison?.length
    ? `<div style="margin:12px 0;">
        <p style="font-weight:800;margin:0 0 8px;">השוואת אפשרויות:</p>
        <div style="display:grid;gap:8px;">
          ${ai.optionsComparison
      .map(
        (o) => `<div style="border:1px solid #cbd5e1;border-radius:10px;padding:10px 12px;background:#fff;">
                <p style="margin:0 0 4px;font-weight:800;color:#0f172a;">${escapeHtml(o.option)}</p>
                ${o.pros ? `<p style="margin:0 0 3px;font-size:0.9rem;"><strong>יתרונות:</strong> ${escapeHtml(o.pros)}</p>` : ""}
                ${o.risks ? `<p style="margin:0 0 3px;font-size:0.9rem;"><strong>סיכונים:</strong> ${escapeHtml(o.risks)}</p>` : ""}
                ${o.fit ? `<p style="margin:0;font-size:0.9rem;"><strong>התאמה לעדיפות:</strong> ${escapeHtml(o.fit)}</p>` : ""}
              </div>`,
      )
      .join("")}
        </div>
      </div>`
    : "";

  const fam = ai?.factsAssumptionsMissing;
  const famHtml = fam
    ? `<div style="margin:12px 0;display:grid;gap:8px;">
        ${fam.facts?.length ? `<div style="border:1px solid #cbd5e1;border-radius:10px;padding:10px;background:#fff;"><strong>עובדות מהנתונים:</strong><ul style="margin:4px 0 0;padding-right:18px;">${fam.facts.map((x) => `<li>${escapeHtml(x)}</li>`).join("")}</ul></div>` : ""}
        ${fam.assumptions?.length ? `<div style="border:1px solid #cbd5e1;border-radius:10px;padding:10px;background:#fff;"><strong>הנחות לבדיקה:</strong><ul style="margin:4px 0 0;padding-right:18px;">${fam.assumptions.map((x) => `<li>${escapeHtml(x)}</li>`).join("")}</ul></div>` : ""}
        ${fam.missingInfo?.length ? `<div style="border:1px solid #cbd5e1;border-radius:10px;padding:10px;background:#fff;"><strong>מידע חסר שמומלץ לברר:</strong><ul style="margin:4px 0 0;padding-right:18px;">${fam.missingInfo.map((x) => `<li>${escapeHtml(x)}</li>`).join("")}</ul></div>` : ""}
      </div>`
    : "";

  const planList = ai?.plan14Days?.length ? ai.plan14Days : ai?.actionSteps || [];
  // For the customer the direction and the first step are in the one-page summary above, so they are not said again here.
  const stepsHtml = planList.length || ai?.firstStep
    ? `<div style="margin:12px 0;">
        ${ai?.firstStep && !forCustomer ? `<p style="margin:0 0 6px;"><strong>צעד ראשון (48 שעות הקרובות):</strong> ${escapeHtml(ai.firstStep)}</p>` : ""}
        ${planList.length ? `<p style="font-weight:800;margin:0 0 6px;">תוכנית ל־14 הימים הקרובים:</p><ol style="margin:0;padding-right:1.25rem;line-height:1.6;">${planList.map((s) => `<li>${escapeHtml(s)}</li>`).join("")}</ol>` : ""}
        ${ai?.checkpoint ? `<p style="margin:8px 0 0;"><strong>נקודת בדיקה:</strong> ${escapeHtml(ai.checkpoint)}</p>` : ""}
      </div>`
    : "";

  const aiBlock = ai
    ? `<div class="rt-verdict rt-neutral">
      <h2 style="margin:0 0 10px;font-size:1.2rem;font-weight:900;color:#3F4A28;">ההתלבטות עצמה: האפשרויות וההמלצה</h2>
      ${forCustomer ? "" : `<p class="muted" style="font-size:0.8rem">${escapeHtml(sourceLabel)}</p>`}
      ${ai.dilemmaSummary ? `<p><strong>סיכום הדילמה:</strong> ${escapeHtml(ai.dilemmaSummary)}</p>` : ""}
      ${ai.careerVerdict && !forCustomer ? `<p><strong>כיוון מומלץ:</strong> ${escapeHtml(ai.careerVerdict)}</p>` : ""}
      ${optionsHtml}
      ${famHtml}
      ${ai.reasonedRecommendation ? `<p><strong>המלצה מנומקת ומותנית:</strong> ${escapeHtml(ai.reasonedRecommendation)}</p>` : ""}
      ${ai.whatCouldChangeIt ? `<p><strong>מה עשוי לשנות את ההמלצה:</strong> ${escapeHtml(ai.whatCouldChangeIt)}</p>` : ""}
      ${stepsHtml || (ai.practicalRecommendation ? `<p><strong>צעדים לביצוע:</strong> ${escapeHtml(ai.practicalRecommendation)}</p>` : "")}
    </div>`
    : `<p class="muted">הדוח בהפקה.</p>`;

  const optionalAppendixSection = hasNatal(output)
    ? `<div class="rt-card" style="border-color:#d6d3d1;background:#fafaf9;margin-top:1rem;">
        <h3 style="margin:0 0 8px;font-size:1rem;">מפת הלידה והמעברים של הלקוח</h3>
        <div class="rt-verdict ${verdictClass}">
          <strong>${verdictIcon} ${escapeHtml(timingVerdict?.verdictLabel || "מבט פרשני משלים")}</strong>
          ${timingVerdict?.explanationHebrew ? `<p>${escapeHtml(timingVerdict.explanationHebrew)}</p>` : ""}
          ${timingVerdict?.nextWindowHint ? `<p><strong>החלון הבא:</strong> ${escapeHtml(timingVerdict.nextWindowHint)}</p>` : ""}
        </div>
        ${zodiacBlock}
        ${natalBlock}
      </div>`
    : "";

  return `<div class="rt-report">
    ${renderOnePageSummary(output, customerQuestion)}
    ${renderTimeReading(output)}
    ${aiBlock}
    ${renderQuestions(output)}
    ${output.timingReport ? renderTimingReportBlock(output.timingReport) : ""}
    ${renderRankedWindowsSection(output.rankedWindows)}
    ${renderTransitAspectsSection(output.transitAspects)}
    ${renderHebrewLayerSection(output)}
    ${optionalAppendixSection}
    ${knowledgeAppendixHtml("right-timing")}
  </div>`;
}

const RT_STYLE = `
<style>
  .rt-card { background:#ffffff; border:1px solid #e2e8f0; border-radius:12px; padding:1.25rem; margin-bottom:1rem; overflow-wrap:anywhere; word-break:break-word; }
  .rt-zodiac-profile { background:#fffdf5; border:1px solid #fde68a; box-shadow:0 1px 2px 0 rgba(0, 0, 0, 0.04); }
  .rt-profile-header { display:flex; justify-content:space-between; align-items:flex-start; flex-wrap:wrap; gap:0.5rem; margin-bottom:0.5rem; }
  .rt-badge-element { display:inline-block; font-size:0.75rem; font-weight:700; color:#92400e; background:#fef3c7; border:1px solid #fde68a; padding:0.2rem 0.6rem; border-radius:9999px; }
  .rt-profile-cols { display:grid; grid-template-columns:1fr 1fr; gap:1rem; margin-top:0.75rem; padding-top:0.75rem; border-top:1px solid #fde68a; }
  @media (max-width: 640px) { .rt-profile-cols { grid-template-columns:1fr; } }
  .rt-profile-cols ul { margin:0; padding-right:1.25rem; font-size:0.84rem; color:#334155; line-height:1.55; }
  .rt-profile-meta { margin-top:0.75rem; padding-top:0.75rem; border-top:1px solid #fde68a; font-size:0.84rem; color:#475569; display:flex; flex-direction:column; gap:0.25rem; }
  .rt-action-guidance { margin-top:0.75rem; padding:0.75rem; background:#fef3c7; border-radius:8px; font-size:0.84rem; color:#78350f; font-weight:500; border:1px solid #fde68a; line-height:1.5; }
  .rt-verdict { padding:1rem; border-radius:10px; margin-bottom:1rem; }
  .rt-verdict.rt-good { background:#f0fdf4; border:1px solid #bbf7d0; }
  .rt-verdict.rt-wait { background:#fffbeb; border:1px solid #fde68a; }
  .rt-verdict.rt-neutral { background:#f8fafc; border:1px solid #e2e8f0; }
  .rt-grid { display:grid; grid-template-columns:repeat(3,1fr); gap:0.75rem; margin-bottom:1rem; }
  .rt-grid div { background:#f8fafc; border:1px solid rgba(10,25,47,0.08); border-radius:8px; padding:0.75rem; text-align:center; }
  .rt-timing ol.rt-windows { padding-right:1.25rem; margin:0.5rem 0 1rem; }
  .rt-timing ol.rt-windows > li { margin-bottom:0.6rem; }
  .rt-timing ol.rt-windows ul { margin:0.25rem 0 0; padding-right:1.1rem; font-size:0.9rem; color:#334155; }
  .rt-ranked { background:#F7F7F8; border:1px solid #e2e8f0; }
  .rt-rank-list { margin:0 0 0.75rem; padding:0; list-style:none; display:grid; gap:0.5rem; }
  .rt-rank-item { background:#ffffff; border:1px solid #e2e8f0; border-radius:10px; padding:0.6rem 0.8rem; font-size:0.92rem; color:#24282C; line-height:1.6; }
  .rt-rank-item ul { margin:0.25rem 0 0; padding-right:1.1rem; font-size:0.86rem; color:#334155; }
  .rt-rank-score { display:inline-block; font-size:0.75rem; font-weight:700; color:#1F5FBF; background:#eef3fb; border-radius:9999px; padding:0.05rem 0.55rem; margin-inline-start:0.4rem; }
  .rt-grid span { display:block; font-size:0.75rem; color:#6b7280; }
</style>`;

export function renderRightTimingAdminDetail(row: RightTimingRequestRow): string {
  const output = JSON.parse(row.computed_output_json) as RightTimingReportOutput;
  const birthLine = row.gregorian_dob
    ? `<p class="muted">תאריך לידה: ${escapeHtml(row.gregorian_dob)}${row.birth_time ? ` בשעה ${escapeHtml(row.birth_time)}` : ""}</p>`
    : "";
  const body = `
    <p><a href="/admin/requests/${row.service_request_id}">&larr; חזרה לבקשה</a></p>
    <div class="card">
      <h1 style="margin-top:0">${RIGHT_TIMING_BRAND.name} - ${escapeHtml(row.customer_full_name)}</h1>
      <p class="muted">${escapeHtml(row.contact_phone)}${row.contact_email ? " · " + escapeHtml(row.contact_email) : ""}</p>
      ${birthLine}
      <span class="badge">${escapeHtml(row.status)}</span>
    </div>
    ${renderIntakeGeneratedPair(
    `<p>${escapeHtml(row.dilemma_context)}</p>`,
    `${RT_STYLE}${renderReport(output, row.dilemma_context)}`,
  )}
    ${row.status === "PAID" ? `
    <div class="card">
      <form method="POST" action="/admin/right-timing/${row.id}/approve" onsubmit="return confirm('לשלוח את הדוח ללקוח?');">
        <button type="submit" style="background:#059669; color:#fff">אישור הדוח ושליחה ללקוח</button>
      </form>
    </div>` : `<p class="muted">ממתין לתשלום מהלקוח לפני שניתן לאשר ולשלוח.</p>`}
  `;
  return shell(`${RIGHT_TIMING_BRAND.name} - ${row.customer_full_name}`, body, `אספלט - ${RIGHT_TIMING_BRAND.name}`);
}

export function renderRightTimingPendingPage(): string {
  return shell(
    "הדוח בהכנה",
    `<div class="card"><h1 style="margin-top:0">הדוח עדיין בהכנה</h1><p>הדוח מחושב ונכתב אוטומטית ועובר בדיקות איכות לפני שליחתו. תקבל/י עדכון במייל ברגע שיהיה מוכן.</p></div>`,
    `אספלט - ${RIGHT_TIMING_BRAND.name}`,
  );
}

export function renderRightTimingDeliveryPage(row: RightTimingRequestRow): string {
  const output = JSON.parse(row.computed_output_json) as RightTimingReportOutput;
  const body = `
    <div class="card">
      <h1 style="margin-top:0">הדוח שלך מוכן</h1>
      <p class="muted">שלום ${escapeHtml(row.customer_full_name)},</p>
    </div>
    ${RT_STYLE}${renderReport(output, row.dilemma_context, true)}
  `;
  return shell(`${RIGHT_TIMING_BRAND.name} - ${row.customer_full_name}`, body, `אספלט - ${RIGHT_TIMING_BRAND.name}`);
}
