import assert from "node:assert/strict";
import { assessClaim, defenseDeadline, fixFeeMinimum, smallClaimFee, smallClaimFeeFactLine, SMALL_CLAIM_RULES } from "./small-claim-rules.ts";

assert.equal(smallClaimFee(0), 0);
assert.equal(smallClaimFee(1000), 50, "minimum fee");
assert.equal(smallClaimFee(10000), 100);
assert.equal(smallClaimFee(12345), 125, "rounded up to a multiple of 5");
assert.equal(smallClaimFee(6010), 65, "60.1 rounds up to 65");
assert.equal(smallClaimFee(15000), 150, "15,000 ₪ claim: 1% = 150 ₪ (example from the 13.11 command)");
assert.equal(smallClaimFee(4000), 50, "4,000 ₪: 1% = 40, the 50 ₪ minimum applies");
assert.equal(smallClaimFee(39900), 400);
assert.equal(smallClaimFee(100000), 400, "fee never above the ceiling amount");
assert.equal(SMALL_CLAIM_RULES.ceilingIls, 39900);
assert.equal(SMALL_CLAIM_RULES.feeRoundTo, 5);

const base = { amountIls: 8000, plaintiff: "person", claimsThisYear: 0, moneyOnly: true, evidence: "written" } as const;
const ok = assessClaim(base);
assert.equal(ok.canProceed, true);
assert.equal(ok.fee, 80);
assert.ok(ok.notes.every((n) => n.tone === "ok"));
assert.ok(!assessClaim({ ...base, evidence: undefined }).notes.some((n) => n.text.includes("ראיות")), "no evidence note when not asked");

assert.equal(assessClaim({ ...base, plaintiff: "company" }).canProceed, false);
assert.equal(assessClaim({ ...base, moneyOnly: false }).canProceed, false);
assert.equal(assessClaim({ ...base, claimsThisYear: SMALL_CLAIM_RULES.maxPerYear }).canProceed, false);
const last = assessClaim({ ...base, claimsThisYear: SMALL_CLAIM_RULES.maxPerYear - 1 });
assert.equal(last.canProceed, true);
assert.ok(last.notes.some((n) => n.tone === "warn"));
const over = assessClaim({ ...base, amountIls: 60000 });
assert.equal(over.canProceed, true, "above the ceiling: waive the rest is still possible");
assert.ok(over.notes.some((n) => n.tone === "warn" && n.text.includes("תקרה")));
assert.ok(assessClaim({ ...base, evidence: "verbal" }).notes.some((n) => n.tone === "warn"));

assert.deepEqual(defenseDeadline("2026-10-01", "2026-10-11"), { deadlineIso: "2026-10-31", daysLeft: 20 });
assert.deepEqual(defenseDeadline("2026-10-01", "2026-11-05"), { deadlineIso: "2026-10-31", daysLeft: -5 });
assert.equal(defenseDeadline("bad", "2026-10-11"), null);
assert.equal(smallClaimFee(15000), 150);
assert.equal(smallClaimFee(5000), 50, "1% = 50, equals the minimum");
assert.equal(smallClaimFee(100), 50, "below minimum");
assert.equal(smallClaimFee(15050), 155, "150.5 rounds up to 155");
assert.equal(smallClaimFee(39900), 400, "399 rounds up to 400");
assert.equal(smallClaimFee(6500), 65);
// Fee minimum repair in AI text.
assert.equal(fixFeeMinimum("אגרה בסך 1% ולא פחות מ-5 ₪"), "אגרה בסך 1% ולא פחות מ-50 ₪");
assert.equal(fixFeeMinimum("האגרה היא 1%, לא פחות מ-50 ₪"), "האגרה היא 1%, לא פחות מ-50 ₪");
assert.equal(fixFeeMinimum("האגרה מעוגלת לכפולה של 5 ₪"), "האגרה מעוגלת לכפולה של 5 ₪");
assert.equal(fixFeeMinimum("הערכת קורות חיים עולה לפחות 5 ₪ לשירות"), "הערכת קורות חיים עולה לפחות 5 ₪ לשירות", "no fee word nearby");
assert.equal(fixFeeMinimum("האגרה היא 50 ₪. השירות באתר עולה לפחות 5 ₪"), "האגרה היא 50 ₪. השירות באתר עולה לפחות 5 ₪", "other sentence");
assert.equal(fixFeeMinimum("כניסה למאגר הלקוחות במינימום של 5 ₪"), "כניסה למאגר הלקוחות במינימום של 5 ₪", "מאגר is not אגרה");
assert.equal(fixFeeMinimum("האגרה מעוגלת בכפולות של לפחות 5 ₪"), "האגרה מעוגלת בכפולות של לפחות 5 ₪", "multiples");
assert.equal(fixFeeMinimum("האגרה היא 1% מהסכום ולא פחות מ-5 ₪"), "האגרה היא 1% מהסכום ולא פחות מ-50 ₪");
const line = smallClaimFeeFactLine();
assert.ok(line && line.includes("50 ₪") && !line.includes("פחות מ-5 ₪"), "fee line states the 50 ₪ minimum unambiguously");
assert.ok(line && line.includes("נפרדת") && line.includes("בית המשפט"), "fee line separates the court fee from the service price");

console.log("small-claim-rules tests passed");

// Values come from verified legal facts only (no literal fallbacks).
assert.equal(SMALL_CLAIM_RULES.ceilingVerified, true);
assert.equal(SMALL_CLAIM_RULES.maxPerYear, 5, "maxPerYear from the small-claims-form1-declaration fact");
assert.equal(SMALL_CLAIM_RULES.defenseDays, 30, "defenseDays from the small-claims-defense-days fact");
assert.equal(SMALL_CLAIM_RULES.maxPerYearVerified && SMALL_CLAIM_RULES.defenseDaysVerified && SMALL_CLAIM_RULES.feeVerified, true);
