/**
 * Educational net-pay estimate for field agents. Not tax advice.
 * Brackets are rounded 2026-ish monthly approximations.
 */

export interface FieldCalcInput {
  baseGross: number;
  commissionStructure: "flat_percent" | "tier" | "gross_profit" | "fixed_bonus";
  monthlyVolume: number;
  commissionPercent: number;
  carBenefitType: "company_full" | "private_km" | "company_capped" | "none";
  carValueTax: number;
  fuelCardUnlimited: boolean;
  pensionOnCommissions: boolean;
}

export interface FieldCalcResult {
  commissions: number;
  grossTotal: number;
  taxable: number;
  incomeTax: number;
  bituahLeumi: number;
  health: number;
  employeePension: number;
  net: number;
  carRealCost: number;
  carBenefitShown: number;
  fuelShown: number;
  disclaimer: string;
}

const CREDIT_POINTS_MONTHLY = 2.25 * 242;
const BL_LOWER_BRACKET_2026 = 7522;
const BL_MAX_INSURABLE_2026 = 49030;

function calcBituahLeumiAndHealth(taxable: number): { bituahLeumi: number; health: number } {
  const capped = Math.min(Math.max(0, taxable), BL_MAX_INSURABLE_2026);
  const lower = Math.min(capped, BL_LOWER_BRACKET_2026);
  const upper = Math.max(0, capped - BL_LOWER_BRACKET_2026);
  return {
    bituahLeumi: lower * 0.0104 + upper * 0.07,
    health: lower * 0.031 + upper * 0.05,
  };
}

function incomeTaxOnMonthly(taxable: number): number {
  const annual = Math.max(0, taxable) * 12;
  const bands = [
    [84120, 0.1],
    [120720, 0.14],
    [193800, 0.2],
    [269280, 0.31],
    [560280, 0.35],
    [721560, 0.47],
  ] as const;
  let remaining = annual;
  let tax = 0;
  let prev = 0;
  for (const [cap, rate] of bands) {
    const slice = Math.min(remaining, cap - prev);
    if (slice <= 0) break;
    tax += slice * rate;
    remaining -= slice;
    prev = cap;
  }
  if (remaining > 0) tax += remaining * 0.5;
  return Math.max(0, tax / 12 - CREDIT_POINTS_MONTHLY);
}

export function estimateFieldAgentNet(input: FieldCalcInput): FieldCalcResult {
  const base = Math.min(50000, Math.max(5000, input.baseGross || 0));
  const volume = Math.max(0, input.monthlyVolume || 0);
  const pct = Math.max(0, input.commissionPercent || 0);
  let commissions = 0;
  if (input.commissionStructure === "fixed_bonus") commissions = volume > 0 ? pct : 0;
  else commissions = volume * (pct / 100);

  const carTax = input.carBenefitType === "none" || input.carBenefitType === "private_km"
    ? 0
    : Math.max(0, input.carValueTax || 0);
  const grossTotal = base + commissions;
  const taxable = grossTotal + carTax;
  const incomeTax = incomeTaxOnMonthly(taxable);
  const { bituahLeumi, health } = calcBituahLeumiAndHealth(taxable);
  const baseTax = incomeTaxOnMonthly(grossTotal);
  const baseBlHealth = calcBituahLeumiAndHealth(grossTotal);
  const carRealCost = carTax > 0
    ? Math.max(0, incomeTax + bituahLeumi + health - (baseTax + baseBlHealth.bituahLeumi + baseBlHealth.health))
    : 0;
  const pensionBase = input.pensionOnCommissions ? grossTotal : base;
  const employeePension = pensionBase * 0.06;
  const fuelShown = input.fuelCardUnlimited ? 4200 : 0;
  const carBenefitShown = carTax + fuelShown;
  // Cash net is gross pay minus statutory deductions and pension (carTax is notional taxable benefit, never cash taken from pay).
  const net = grossTotal - incomeTax - bituahLeumi - health - employeePension;

  return {
    commissions: Math.round(commissions),
    grossTotal: Math.round(grossTotal),
    taxable: Math.round(taxable),
    incomeTax: Math.round(incomeTax),
    bituahLeumi: Math.round(bituahLeumi),
    health: Math.round(health),
    employeePension: Math.round(employeePension),
    net: Math.round(net),
    carRealCost: Math.round(carRealCost),
    carBenefitShown: Math.round(carBenefitShown),
    fuelShown: Math.round(fuelShown),
    disclaimer: "אומדן חינוכי בלבד לפי מדרגות מעוגלות. אינו ייעוץ מס ואינו מחליף רואה חשבון או תלוש שכר.",
  };
}
