/**
 * Points radar and deadlines for the driver shield (X3 stage 5). Pure logic. Every number comes
 * from legal-facts.json through verifiedFactValue: an unverified fact gives null, and the UI then
 * renders nothing. Nothing here is a legal conclusion, it only adds up the driver's own numbers.
 */
import { LEGAL_FACTS, verifiedFactValue, type LegalFact } from "./legal-facts";

export type PointsThresholds = { course: number; suspension: number };
export type PointsTable = Record<string, number | null>;

export type PointsRadar = {
  offense: string;
  /** This ticket's points: the chip the customer picked, otherwise the table value for the offence. */
  points: number;
  course: number;
  suspension: number;
  /** below: under the first mark; course: reached the course mark; suspension: reached the suspension mark. */
  band: "below" | "course" | "suspension";
  /** 0..100, share of the suspension mark, for the bar. */
  percent: number;
};

export function pointsThresholds(facts: readonly LegalFact[] = LEGAL_FACTS): PointsThresholds | null {
  const v = verifiedFactValue<Partial<PointsThresholds>>("traffic-points-thresholds", facts);
  if (!v || !Number.isFinite(v.course) || !Number.isFinite(v.suspension)) return null;
  const course = Number(v.course);
  const suspension = Number(v.suspension);
  return course > 0 && suspension > course ? { course, suspension } : null;
}

/** Points for one offense, or null when the table is unverified or has no number for it. */
export function offensePoints(offense: string, facts: readonly LegalFact[] = LEGAL_FACTS): number | null {
  const table = verifiedFactValue<PointsTable>("traffic-points-table", facts);
  const n = table ? table[offense] : null;
  return typeof n === "number" && Number.isFinite(n) && n >= 0 ? n : null;
}

/**
 * The radar for the form. This ticket's points are the chip the customer picked ("נקודות בדוח"),
 * otherwise the table value for the offence. Nothing is added up. null unless both facts are verified
 * and a number exists.
 */
export function computePointsRadar(
  offense: string,
  chipPoints: unknown,
  facts: readonly LegalFact[] = LEGAL_FACTS,
): PointsRadar | null {
  const thresholds = pointsThresholds(facts);
  if (!thresholds || !verifiedFactValue("traffic-points-table", facts)) return null;
  const chip = chipPoints === "" || chipPoints == null ? NaN : Number(chipPoints);
  const points = Number.isFinite(chip) && chip >= 0 ? chip : offensePoints(offense, facts);
  if (points === null) return null;
  const band = points >= thresholds.suspension ? "suspension" : points >= thresholds.course ? "course" : "below";
  return {
    offense,
    points,
    course: thresholds.course,
    suspension: thresholds.suspension,
    band,
    percent: Math.min(100, Math.round((points / thresholds.suspension) * 100)),
  };
}

export type TicketDeadlines = { cancelBy: string; trialBy: string; cancelDays: number; trialDays: number };

/** Day-precision date maths in UTC, so a time zone never moves the result. Input: ISO date. */
export function addDaysIso(iso: string, days: number): string | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
  if (!m || !Number.isInteger(days)) return null;
  const dt = new Date(Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3])));
  if (dt.getUTCFullYear() !== Number(m[1]) || dt.getUTCMonth() !== Number(m[2]) - 1 || dt.getUTCDate() !== Number(m[3])) return null;
  dt.setUTCDate(dt.getUTCDate() + days);
  return dt.toISOString().slice(0, 10);
}

/** Deadlines counted from the date the ticket was received. null unless both day counts are verified. */
export function computeTicketDeadlines(receivedIso: string, facts: readonly LegalFact[] = LEGAL_FACTS): TicketDeadlines | null {
  const cancelDays = verifiedFactValue<number>("traffic-cancel-request-days", facts);
  const trialDays = verifiedFactValue<number>("traffic-trial-request-days", facts);
  if (typeof cancelDays !== "number" || typeof trialDays !== "number") return null;
  const cancelBy = addDaysIso(receivedIso, cancelDays);
  const trialBy = addDaysIso(receivedIso, trialDays);
  return cancelBy && trialBy ? { cancelBy, trialBy, cancelDays, trialDays } : null;
}

export type GroundKey = "ground-lpr-camera" | "ground-bus-lane-100m" | "ground-amendment-137" | "ground-sign";

/** Which grounds apply to an offense: LPR, 100 m and amendment 137 belong to the bus lane; the sign ground to "sign". */
export const GROUNDS_BY_OFFENSE: Record<string, GroundKey[]> = {
  bus_lane: ["ground-lpr-camera", "ground-bus-lane-100m", "ground-amendment-137"],
  sign: ["ground-sign"],
};

/** The verified texts of the grounds for an offense. Unverified facts are left out. */
export function groundsForOffense(offense: string, textOf: (id: string) => string | null): { id: GroundKey; text: string }[] {
  const out: { id: GroundKey; text: string }[] = [];
  for (const id of GROUNDS_BY_OFFENSE[offense] ?? []) {
    const text = textOf(id);
    if (text) out.push({ id, text });
  }
  return out;
}
