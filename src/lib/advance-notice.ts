/**
 * The advance-notice table as data (legal-facts.json, "advance-notice-table"). The UI uses it only
 * when the fact is verified: advanceNoticeTable() is null until then, so noticePeriod() in
 * src/data/document-formats.ts stays the live calculation. Same result for months 0..48.
 */
import { LEGAL_FACTS, verifiedFactValue, type LegalFact } from "./legal-facts.ts";

export type NoticeBand = {
  /** Months worked, inclusive. */
  from: number;
  /** Months worked, exclusive; null = open ended. */
  to: number | null;
  base: number;
  add: number;
  every: number;
  rule: string;
  /** "חודש ימים" instead of a day count. */
  month?: true;
};
export type NoticeTable = { salary: NoticeBand[]; wage: NoticeBand[] };

const isBand = (b: unknown): b is NoticeBand => {
  const x = b as NoticeBand;
  return !!x && typeof x === "object" && typeof x.from === "number" && (x.to === null || typeof x.to === "number") && typeof x.base === "number" && typeof x.add === "number" && typeof x.every === "number" && x.every > 0 && typeof x.rule === "string";
};

/** The verified table, or null when the fact is unverified or its shape is wrong. */
export function advanceNoticeTable(facts: readonly LegalFact[] = LEGAL_FACTS): NoticeTable | null {
  const t = verifiedFactValue<NoticeTable>("advance-notice-table", facts);
  if (!t || !Array.isArray(t.salary) || !Array.isArray(t.wage)) return null;
  return t.salary.every(isBand) && t.wage.every(isBand) && t.salary.length > 0 && t.wage.length > 0 ? t : null;
}

export function advanceNoticeFrom(table: NoticeTable, payKind: "salary" | "wage", months: number): { days: number | "month"; rule: string } {
  const bands = table[payKind];
  const band = bands.find((b) => months >= b.from && (b.to === null || months < b.to)) ?? bands[bands.length - 1];
  if (band.month) return { days: "month", rule: band.rule };
  return { days: band.base + band.add * Math.floor((months - band.from) / band.every), rule: band.rule };
}
