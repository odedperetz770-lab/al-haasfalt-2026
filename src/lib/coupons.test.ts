import { parseCoupons, calculateDiscount } from "./coupons.ts";

function assert(cond: unknown, message: string) {
  if (!cond) throw new Error(message);
}

const table = parseCoupons("Op25=25, Op50:50,Op75=75,Op100=100,bad code=10,Zero=0,Over=150");
assert(Object.keys(table).length === 4, `only valid entries, got ${JSON.stringify(table)}`);
assert(Object.keys(parseCoupons(undefined)).length === 0, "unset secret = no coupons");

// Rounded to whole shekels, same as the original spec.
assert(calculateDiscount(5, "Op25", table).finalAmount === 4, "25% of 5 -> 4");
assert(calculateDiscount(5, "Op50", table).finalAmount === 2, "50% of 5 -> 2 (discount rounds 2.5 up)");
assert(calculateDiscount(65, "Op75", table).finalAmount === 16, "75% of 65 -> 16");
assert(calculateDiscount(65, "Op100", table).finalAmount === 0, "100% -> 0");
assert(!calculateDiscount(65, "op25", table).isValid, "case-sensitive");
assert(!calculateDiscount(65, "toString", table).isValid, "no prototype keys");
assert(calculateDiscount(65, "nope", table).finalAmount === 65, "invalid leaves price");
