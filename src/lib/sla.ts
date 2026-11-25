/**
 * Public SLA: 2 Israeli business days, excluding Saturdays and holidays.
 * Friday counts as a business day. Oded, 2026-09-14 — not “יום עסקים אחד” / 24h.
 */

export const SLA_BUSINESS_DAYS = 2;

export const SLA_REPLY_SHORT = "מענה מהיר – עד 2 ימי עסקים (לרוב מהיר יותר, לא כולל שבתות וחגים)";

export const SLA_BADGE_WITH_ODED = `עיבוד אוטומטי · ${SLA_REPLY_SHORT}`;

export const SLA_DELIVERY_LINE = "התוצר למייל — מענה מהיר, עד 2 ימי עסקים (לרוב מהיר יותר, לא כולל שבתות וחגים) — אחרי עיבוד אוטומטי ובדיקות איכות אוטומטיות.";
/** Automated services (legal drafts, GoReady, Driver Shield, claims, Right Timing). CV work stays on SLA_DELIVERY_LINE. */
export const SLA_DELIVERY_LINE_AI =
  "התוצר יישלח למייל — מענה מהיר, עד 2 ימי עסקים (לרוב מהיר יותר, לא כולל שבתות וחגים) – לאחר עיבוד, הצלבת נתונים וניתוח מעמיק באמצעות מערכות ה-AI המתקדמות ביותר.";

export const SLA_RECEIVED_OK = "קיבלנו. צוות על האספלט יחזור אליכם במענה מהיר – עד 2 ימי עסקים (לרוב מהיר יותר, לא כולל שבתות וחגים).";

export const SLA_EMAIL_PAREN = "עד 2 ימי עסקים, לרוב מהיר יותר (לא כולל שבתות וחגים)";

/** Major public holidays (Gregorian, Asia/Jerusalem). Update yearly. */
const ISRAEL_PUBLIC_HOLIDAYS = new Set([
  // 2026
  "2026-04-02",
  "2026-04-08",
  "2026-04-22",
  "2026-05-22",
  "2026-09-12",
  "2026-09-13",
  "2026-09-21",
  "2026-09-26",
  "2026-10-03",
  // 2027
  "2027-03-23",
  "2027-03-29",
  "2027-04-12",
  "2027-05-12",
  "2027-10-02",
  "2027-10-03",
  "2027-10-11",
  "2027-10-16",
  "2027-10-23",
]);

const JERUSALEM = "Asia/Jerusalem";

function jerusalemYmd(d: Date): { ymd: string; weekday: number } {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: JERUSALEM,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    weekday: "short",
  }).formatToParts(d);
  const map: Record<string, string> = {};
  for (const p of parts) {
    if (p.type !== "literal") map[p.type] = p.value;
  }
  const weekdayName = map.weekday;
  const weekday =
    weekdayName === "Sat" ? 6 : weekdayName === "Sun" ? 0 : weekdayName === "Mon" ? 1 : weekdayName === "Tue" ? 2 : weekdayName === "Wed" ? 3 : weekdayName === "Thu" ? 4 : 5;
  return { ymd: `${map.year}-${map.month}-${map.day}`, weekday };
}

export function isIsraeliNonWorkingDay(d: Date): boolean {
  const { ymd, weekday } = jerusalemYmd(d);
  return weekday === 6 || ISRAEL_PUBLIC_HOLIDAYS.has(ymd);
}

function addCalendarDays(d: Date, n: number): Date {
  const next = new Date(d.getTime());
  next.setUTCDate(next.getUTCDate() + n);
  return next;
}

/** Deadline after `days` Israeli business days (Sat + holidays skipped). */
export function addIsraeliBusinessDays(from: Date, days: number = SLA_BUSINESS_DAYS): Date {
  let cursor = new Date(from.getTime());
  while (isIsraeliNonWorkingDay(cursor)) {
    cursor = addCalendarDays(cursor, 1);
  }
  let added = 0;
  while (added < days) {
    cursor = addCalendarDays(cursor, 1);
    if (!isIsraeliNonWorkingDay(cursor)) added += 1;
  }
  return cursor;
}

export interface SlaDeadlineResult {
  deadline: Date;
  formattedDeadlineHebrew: string;
  isWeekendSubmission: boolean;
}

export function calculateSlaDeadline(submissionDate: Date = new Date()): SlaDeadlineResult {
  const startParts = jerusalemYmd(submissionDate);
  const isWeekendSubmission = startParts.weekday === 6 || ISRAEL_PUBLIC_HOLIDAYS.has(startParts.ymd);
  const deadline = addIsraeliBusinessDays(submissionDate, SLA_BUSINESS_DAYS);
  const { weekday } = jerusalemYmd(deadline);
  const dayNames = ["ראשון", "שני", "שלישי", "רביעי", "חמישי", "שישי", "שבת"];
  const heDate = new Intl.DateTimeFormat("he-IL", {
    timeZone: JERUSALEM,
    day: "numeric",
    month: "numeric",
    year: "numeric",
  }).format(deadline);
  return {
    deadline,
    formattedDeadlineHebrew: `יום ${dayNames[weekday]}, ${heDate}`,
    isWeekendSubmission,
  };
}
