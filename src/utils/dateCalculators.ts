/**
 * Deterministic Statutory Date & Deadline Calculator.
 * Runs purely via deterministic TypeScript date arithmetic.
 * No AI, no non-deterministic logic.
 */

export const DETERMINISTIC_CALC_DISCLAIMER =
  "המועד הקובע הינו המועד הרשמי במזכירות בית המשפט / הרשות בלבד.";

export const STATUTORY_PERIOD_DAYS = {
  SMALL_CLAIMS_DEFENSE: 30,
  MAGISTRATE_FAST_TRACK_DEFENSE: 45,
  TRAFFIC_TICKET_CANCEL_REQUEST: 30,
  TRAFFIC_TICKET_TRIAL_OR_TRANSFER: 90,
  ACCESSIBILITY_PRE_LITIGATION_CURE: 60,
  LABOR_SECTION_11A_MIN_CURE: 7,
  LABOR_SECTION_11A_MAX_CURE: 14,
} as const;

export type StatutoryProcedureKind = keyof typeof STATUTORY_PERIOD_DAYS;

export interface StatutoryCalculationResult {
  startDate: string;
  statutoryDays: number;
  calculatedDeadline: string;
  officialFilingDate: string;
  fellOnWeekend: boolean;
  daysRemaining: number;
  disclaimer: string;
}

const DAY_MS = 86_400_000;

/**
 * Calculates a statutory deadline deterministically.
 * Day of receipt is counted as Day 1.
 * If the resulting deadline falls on Saturday, rolls back to Friday (strict compliance).
 */
export function calculateStatutoryDeadline(
  startIso: string,
  days: number,
  currentIso: string = new Date().toISOString().slice(0, 10)
): StatutoryCalculationResult | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(startIso) || !/^\d{4}-\d{2}-\d{2}$/.test(currentIso)) {
    return null;
  }

  const parseUtc = (s: string) =>
    Date.UTC(+s.slice(0, 4), +s.slice(5, 7) - 1, +s.slice(8, 10));

  const startMs = parseUtc(startIso);
  const currentMs = parseUtc(currentIso);

  // Day 1 is receipt day -> adds (days - 1) full 24h days
  const lastMs = startMs + (days - 1) * DAY_MS;
  const fellOnWeekend = new Date(lastMs).getUTCDay() === 6; // Saturday
  const filingMs = fellOnWeekend ? lastMs - DAY_MS : lastMs;

  const toIso = (ms: number) => new Date(ms).toISOString().slice(0, 10);

  return {
    startDate: startIso,
    statutoryDays: days,
    calculatedDeadline: toIso(lastMs),
    officialFilingDate: toIso(filingMs),
    fellOnWeekend,
    daysRemaining: Math.round((filingMs - currentMs) / DAY_MS),
    disclaimer: DETERMINISTIC_CALC_DISCLAIMER,
  };
}

/**
 * Calculates a statutory deadline by preset procedure type.
 */
export function calculateProcedureDeadline(
  procedure: StatutoryProcedureKind,
  startIso: string,
  currentIso?: string
): StatutoryCalculationResult | null {
  const days = STATUTORY_PERIOD_DAYS[procedure];
  return calculateStatutoryDeadline(startIso, days, currentIso);
}
