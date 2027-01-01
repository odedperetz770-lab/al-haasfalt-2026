/**
 * The rule-based timing report (timing-rules.ts) inside the "right timing"
 * service: what the customer asked for, how it is stored, how it is shown,
 * and the short summary handed to the AI so its text matches the computed dates.
 */
import { DECISION_HE, buildTimingReport, type DecisionType, type TimingReport } from "./timing-rules";
import { tableSky } from "./timing-sky-table";

export interface TimingAsk {
  decision: DecisionType;
  /** "YYYY-MM-DD", Israel dates, inclusive. */
  from: string;
  to: string;
  excludedWeekdays?: number[];
  /** True when the user's real deadline (rangeTo) is fewer than 7 days away. */
  narrowRange?: boolean;
}

const DAY = 86400_000;

/** The "move on the table" choices of the right-timing form → decision type of the rules. */
const TARGET_ACTION_DECISION: Record<string, DecisionType> = {
  sign_contract: "contract",
  negotiation: "contract",
  job_change: "job",
  raise: "job",
  resignation: "job",
  business_move: "business",
  new_route: "launch",
  other: "other",
};
const ymd = (d: Date) => new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Jerusalem" }).format(d);

/** Validates the request; anything missing or out of range falls back to "the next 60 days" and the decision of the chosen move. */
export function parseTimingAsk(body: Record<string, unknown>, now = new Date()): TimingAsk {
  const today = ymd(now);
  const fromAction = typeof body.targetAction === "string" ? TARGET_ACTION_DECISION[body.targetAction] : undefined;
  const decision = (typeof body.decisionType === "string" && body.decisionType in DECISION_HE ? body.decisionType : fromAction ?? "other") as DecisionType;
  const okDate = (v: unknown) => (typeof v === "string" && /^\d{4}-\d{2}-\d{2}$/.test(v) ? v : "");
  let from = okDate(body.rangeFrom) || today;
  if (from < today) from = today;
  const maxTo = ymd(new Date(new Date(`${from}T12:00:00Z`).getTime() + 90 * DAY));
  const minTo = ymd(new Date(new Date(`${from}T12:00:00Z`).getTime() + 7 * DAY));
  const explicitTo = okDate(body.rangeTo);
  let to = explicitTo || ymd(new Date(new Date(`${from}T12:00:00Z`).getTime() + 60 * DAY));
  let narrowRange = false;
  if (to > maxTo) to = maxTo;
  if (explicitTo && to >= from && to < minTo) {
    // 3.1: Respect real near deadlines instead of extending past them to 7 days.
    narrowRange = true;
  } else if (to < minTo) {
    to = minTo;
  }
  const excludedWeekdays = Array.isArray(body.excludedWeekdays)
    ? [...new Set(body.excludedWeekdays.map(Number).filter((n) => Number.isInteger(n) && n >= 0 && n <= 6))]
    : [];
  return { decision, from, to, excludedWeekdays: excludedWeekdays.length < 7 ? excludedWeekdays : [], ...(narrowRange ? { narrowRange: true } : {}) };
}

/** Israel midnight of a "YYYY-MM-DD" date as an instant (start) and the next midnight (end). */
function israelDayBounds(from: string, to: string): { start: Date; end: Date } {
  const start = new Date(`${from}T00:00:00+03:00`);
  const end = new Date(`${to}T00:00:00+03:00`);
  // A 1-hour DST offset only moves the edge outside the 08:00–20:00 slots.
  return { start, end };
}

/** Computed only after payment (from runRightTimingAnalysis). Cheap: the sky comes from the precomputed table. */
export function computeTimingReport(ask: TimingAsk, question: string, natalSunLongitude?: number): TimingReport & { narrowRange?: boolean } {
  const { start, end } = israelDayBounds(ask.from, ask.to);
  const report = buildTimingReport({ decision: ask.decision, question, from: start, to: end, excludedWeekdays: ask.excludedWeekdays, natalSunLongitude }, tableSky);
  return ask.narrowRange ? { ...report, narrowRange: true } : report;
}

type Stored = Omit<TimingReport, "windows" | "avoid"> & {
  windows: Array<{ start: string; end: string; score: number; reasons: TimingReport["windows"][number]["reasons"] }>;
  avoid: Array<{ start: string; end: string; rule: string; text: string }>;
};

const he = (iso: string, opts: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat("he-IL", { timeZone: "Asia/Jerusalem", ...opts }).format(new Date(iso));
const dayLabel = (iso: string) => he(iso, { weekday: "long", day: "numeric", month: "long" });
const hour = (iso: string) => he(iso, { hour: "2-digit", minute: "2-digit", hour12: false });
const dateShort = (iso: string) => he(iso, { day: "numeric", month: "numeric", year: "numeric" });

/** "10.1.2027–1.4.2027". When a recommended window is on the day the period starts, the hour is added, so the two dates do not contradict each other. */
export function avoidRange(a: { start: string; end: string }, windows: Array<{ start: string }> = []): string {
  const sameDay = windows.some((w) => dateShort(w.start) === dateShort(a.start));
  return `${dateShort(a.start)}${sameDay ? ` (${hour(a.start)})` : ""}–${dateShort(a.end)}`;
}

/** A few lines for the AI prompt: the computed windows and periods, so the text never invents dates. */
export function timingReportForPrompt(r: TimingReport | Stored): string {
  const s = JSON.parse(JSON.stringify(r)) as Stored;
  const lines = [
    `חלונות הזמן שחושבו לפי הכללים (${s.decisionHe}). בשדה "nextWindow" להשתמש רק בתאריכים האלה:`,
    ...s.windows.map((w) => `- ${dayLabel(w.start)}, ${hour(w.start)}–${hour(w.end)}`),
    ...(s.windows.length ? [] : ["- לא נמצא חלון מתאים בטווח שנבחר."]),
    "תקופות שעדיף להימנע מהן:",
    ...s.avoid.map((a) => `- ${avoidRange(a, s.windows)}: ${a.text}`),
  ];
  return lines.join("\n");
}

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

/** The title says how many windows there really are. */
export const windowsTitle = (n: number): string => (n === 1 ? "חלון זמן מומלץ" : n > 1 ? `${n} חלונות זמן מומלצים` : "חלונות זמן מומלצים");

/** The windows and the periods to avoid for the delivery email: inline styles only, mail clients drop classes. */
export function timingReportEmailHtml(r: TimingReport | Stored): string {
  const s = JSON.parse(JSON.stringify(r)) as Stored;
  const title = (t: string) => `<p style="margin:0 0 6px;font-weight:800;">${esc(t)}</p>`;
  const list = (items: string[]) => `<ul style="margin:0 0 14px;padding-right:20px;">${items.map((i) => `<li style="margin:0 0 6px;">${i}</li>`).join("")}</ul>`;
  const note = (t: string) => `<p style="margin:0 0 6px;font-size:13px;color:#64748b;">${esc(t)}</p>`;
  const windows = s.windows.length
    ? list(s.windows.map((w) => `<strong>${esc(dayLabel(w.start))}, ${esc(hour(w.start))}–${esc(hour(w.end))}</strong><br/>${w.reasons.filter((x) => x.points > 0).map((x) => esc(x.text)).join(" ")}`))
    : note("בטווח שבחרת לא נמצא חלון שעומד בכל הכללים. אפשר להרחיב את הטווח.");
  const avoid = s.avoid.length
    ? list(s.avoid.map((a) => `<strong>${esc(avoidRange(a, s.windows))}:</strong> ${esc(a.text)}`))
    : note("אין בטווח שבחרת תקופה ארוכה שעדיף להימנע ממנה.");
  const narrowNote = (s as { narrowRange?: boolean }).narrowRange
    ? note("המועד שהזנתם קרוב (פחות מ-7 ימים) — ולכן טווח הבחירה מצומצם עד למועד ההחלטה עצמו.")
    : "";
  return [
    narrowNote,
    title(`${windowsTitle(s.windows.length)} ל${s.decisionHe}`),
    windows,
    title("תקופות שעדיף להימנע מהן"),
    avoid,
    note(s.vocSummary),
    note("שבת ויום שישי אחרי הצהריים לא נכללים בהמלצות."),
    note(s.disclaimer),
  ].join("");
}

export function renderTimingReportBlock(r: TimingReport | Stored): string {
  const s = JSON.parse(JSON.stringify(r)) as Stored;
  const windows = s.windows.length
    ? `<ol class="rt-windows">${s.windows
        .map(
          (w) => `<li><strong>${esc(dayLabel(w.start))}, ${esc(hour(w.start))}–${esc(hour(w.end))}</strong>
          <ul>${w.reasons.filter((x) => x.points > 0).map((x) => `<li>${esc(x.text)}</li>`).join("")}</ul></li>`,
        )
        .join("")}</ol>`
    : `<p>בטווח שבחרת לא נמצא חלון שעומד בכל הכללים. אפשר להרחיב את הטווח.</p>`;
  const avoid = s.avoid.length
    ? `<ul>${s.avoid.map((a) => `<li><strong>${esc(avoidRange(a, s.windows))}:</strong> ${esc(a.text)}</li>`).join("")}</ul>`
    : `<p>אין בטווח שבחרת תקופה ארוכה שעדיף להימנע ממנה.</p>`;
  const narrowBanner = (s as { narrowRange?: boolean }).narrowRange
    ? `<p style="background:#EEF0E6;border-right:4px solid #5B6B3A;padding:8px 12px;border-radius:6px;font-size:0.88rem;margin:0 0 10px;">המועד שהזנתם קרוב (פחות מ-7 ימים) — ולכן טווח הבחירה מצומצם עד למועד ההחלטה עצמו.</p>`
    : "";
  return `<div class="rt-card rt-timing">
    ${narrowBanner}
    <h3 style="margin-top:0">${windowsTitle(s.windows.length)} ל${esc(s.decisionHe)}</h3>
    ${windows}
    <h4>תקופות שעדיף להימנע מהן</h4>
    ${avoid}
    <p class="muted" style="font-size:0.85rem">${esc(s.vocSummary)}</p>
    <p class="muted" style="font-size:0.85rem">שבת ויום שישי אחרי הצהריים לא נכללים בהמלצות.</p>
    ${s.personal ? "" : `<p class="muted" style="font-size:0.85rem">הדוח כללי: הוא לא משתמש במזל שלך.</p>`}
    <details><summary>מה המונחים אומרים</summary><ul>${s.glossary.map(([t, d]) => `<li><strong>${esc(t)}</strong> (${esc(d)})</li>`).join("")}</ul></details>
    <p class="muted" style="font-size:0.8rem">${esc(s.disclaimer)}</p>
  </div>`;
}
