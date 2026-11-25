/**
 * Debt calculator for a creditor's own demand letter (/tools/debt-calculator/).
 *
 * Interest comes from a pluggable RateSource. v1 ships two sources the user controls:
 * "none" (principal only) and "contract" (an annual rate the user types, simple interest).
 * Official series (CBS index, Accountant General late-payment rates, Bank of Israel) can be
 * added later as more RateSource entries without touching the calculation. Whatever was
 * chosen is printed as the "basis" line on the result, so the reader sees how it was computed.
 */

export interface RateSource {
  id: string;
  label: string;
  /** Printed under the totals: how the interest was computed. */
  basis(params: { ratePct: number }): string;
  /** Simple daily rate (fraction per day) for a day in the period. */
  dailyRate(params: { ratePct: number }, day: Date): number;
  needsRate: boolean;
}

export const RATE_SOURCES: Record<string, RateSource> = {
  none: {
    id: "none",
    label: "בלי ריבית (קרן בלבד)",
    needsRate: false,
    basis: () => "החישוב כולל קרן בלבד, ללא ריבית או הצמדה.",
    dailyRate: () => 0,
  },
  contract: {
    id: "contract",
    label: "ריבית שנתית שאני מזין/ה (לפי ההסכם או החשבונית)",
    needsRate: true,
    basis: ({ ratePct }) => `ריבית פשוטה של ${fmtPct(ratePct)} לשנה, לפי שיעור שהזין הנושה (365 ימים בשנה), ממועד הפירעון ועד מועד החישוב.`,
    dailyRate: ({ ratePct }) => Math.max(0, ratePct) / 100 / 365,
  },
};

export interface DebtInput {
  principal: number;
  /** ISO date the payment was due. */
  dueDate: string;
  /** ISO date of the calculation (usually today). */
  calcDate: string;
  payments: Array<{ date: string; amount: number }>;
  sourceId: keyof typeof RATE_SOURCES | string;
  ratePct: number;
}

export interface DebtResult {
  daysLate: number;
  principal: number;
  interest: number;
  paid: number;
  /** Payments go to accrued interest first, then to principal. */
  balancePrincipal: number;
  balanceInterest: number;
  total: number;
  basis: string;
  allocation: string;
  errors: string[];
}

const DAY = 86_400_000;
const round2 = (n: number) => Math.round(n * 100) / 100;
function fmtPct(n: number) {
  return `${Number(n.toFixed(3))}%`;
}
const parse = (s: string) => {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(s ?? ""));
  return m ? new Date(Date.UTC(+m[1], +m[2] - 1, +m[3])) : null;
};

export function computeDebt(input: DebtInput): DebtResult {
  const errors: string[] = [];
  const src = RATE_SOURCES[input.sourceId] ?? RATE_SOURCES.none;
  const due = parse(input.dueDate);
  const calc = parse(input.calcDate);
  if (!(input.principal > 0)) errors.push("סכום החוב חייב להיות גדול מאפס.");
  if (!due) errors.push("חסר מועד פירעון.");
  if (!calc) errors.push("חסר מועד חישוב.");
  if (due && calc && calc < due) errors.push("מועד החישוב מוקדם ממועד הפירעון.");
  if (src.needsRate && !(input.ratePct >= 0 && input.ratePct <= 100)) errors.push("שיעור הריבית צריך להיות בין 0 ל-100.");
  const payments = (input.payments ?? [])
    .map((p) => ({ date: parse(p.date), amount: Number(p.amount) || 0 }))
    .filter((p) => p.date && p.amount > 0)
    .sort((a, b) => a.date!.getTime() - b.date!.getTime()) as Array<{ date: Date; amount: number }>;
  const empty: DebtResult = {
    daysLate: 0, principal: round2(input.principal || 0), interest: 0, paid: 0,
    balancePrincipal: round2(input.principal || 0), balanceInterest: 0, total: round2(input.principal || 0),
    basis: src.basis({ ratePct: input.ratePct }), allocation: ALLOCATION, errors,
  };
  if (errors.length || !due || !calc) return empty;

  let principal = input.principal;
  let accrued = 0;
  let totalInterest = 0;
  let paid = 0;
  let pi = 0;
  for (let t = due.getTime() + DAY; t <= calc.getTime(); t += DAY) {
    const day = new Date(t);
    const i = principal * src.dailyRate({ ratePct: input.ratePct }, day);
    accrued += i;
    totalInterest += i;
    while (pi < payments.length && payments[pi].date.getTime() <= t) {
      let amt = payments[pi].amount;
      paid += amt;
      const toInterest = Math.min(amt, accrued);
      accrued -= toInterest;
      amt -= toInterest;
      principal = Math.max(0, principal - amt);
      pi++;
    }
  }
  // Payments made on or before the due date reduce the principal directly.
  for (const p of payments) {
    if (p.date.getTime() <= due.getTime()) {
      paid += p.amount;
      principal = Math.max(0, principal - p.amount);
    }
  }
  return {
    daysLate: Math.round((calc.getTime() - due.getTime()) / DAY),
    principal: round2(input.principal),
    interest: round2(totalInterest),
    paid: round2(paid),
    balancePrincipal: round2(principal),
    balanceInterest: round2(accrued),
    total: round2(principal + accrued),
    basis: src.basis({ ratePct: input.ratePct }),
    allocation: ALLOCATION,
    errors,
  };
}

const ALLOCATION = "תשלומים חלקיים נזקפו קודם לריבית שנצברה עד יום התשלום, והיתרה לקרן.";

export const formatIls = (n: number) =>
  `${n.toLocaleString("he-IL", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ₪`;
