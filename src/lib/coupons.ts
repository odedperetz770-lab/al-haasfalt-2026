// Internal test coupons. Codes live only in the TEST_COUPONS Worker secret
// ("Op25=25,Op50=50,Op75=75,Op100=100"; ":" also accepted) - never in the repo, which is public.
// Unset secret = no coupons. The discount is applied server-side at
// create-order; the browser only sends the code.

export type CouponTable = Record<string, number>;

export function parseCoupons(raw: string | undefined): CouponTable {
  const table: CouponTable = {};
  for (const part of (raw ?? "").split(",")) {
    const [code, pct] = part.split(/[:=]/).map((s) => s?.trim() ?? "");
    const percent = Number(pct);
    if (/^[A-Za-z0-9_-]{2,32}$/.test(code) && Number.isInteger(percent) && percent >= 1 && percent <= 100) {
      table[code] = percent;
    }
  }
  return table;
}

export function calculateDiscount(
  originalAmount: number,
  code: string,
  coupons: CouponTable,
): {
  isValid: boolean;
  discountPercent: number;
  finalAmount: number;
  discountAmount: number;
} {
  const cleanCode = (code || "").trim();
  const discountPercent = Object.prototype.hasOwnProperty.call(coupons, cleanCode) ? coupons[cleanCode] : 0;

  if (!discountPercent) {
    return { isValid: false, discountPercent: 0, finalAmount: originalAmount, discountAmount: 0 };
  }

  const discountAmount = Math.round((originalAmount * discountPercent) / 100);
  const finalAmount = Math.max(0, originalAmount - discountAmount);

  return { isValid: true, discountPercent, finalAmount, discountAmount };
}
