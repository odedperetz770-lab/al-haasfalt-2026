import assert from "node:assert/strict";
import { ANSWER_FIRST_PATHS, answerFirstFor } from "./answer-first.ts";
import { PAGE_UPDATED, pageUpdatedFor } from "./page-updated.ts";
import { PRICES, type PriceId } from "../config/prices.ts";

assert.equal(ANSWER_FIRST_PATHS.length, 34);
for (const p of ANSWER_FIRST_PATHS) {
  const t = answerFirstFor(p)!;
  assert.ok(t, p);
  assert.equal(answerFirstFor(p + "/"), t, `${p} trailing slash`);
  const words = t.split(/\s+/).length;
  assert.ok(words >= 35 && words <= 75, `${p}: ${words} words`);
  assert.ok(!t.includes("משפטי"), `${p}: no "משפטי"`);
  assert.ok(!/\d{2,3}-\d{7}|@|wa\.me/.test(t), `${p}: no contact details`);
  assert.ok(PAGE_UPDATED[p], `${p} has a last-updated date`);
}
// Each answer states its own service's price (PRICES), never a shared flat price.
const PRICE_ID: Record<string, PriceId> = {
  "/services/cv": "cv_polish",
  "/services/cv-custom": "cv_custom",
  "/services/executive-resume": "cv_executive",
  "/tools/resume-builder": "cv_polish",
  "/services/small-claim-filing": "small_claim_filing",
  "/services/statement-of-defense": "statement_of_defense",
  "/services/driver-shield": "driver_shield",
  "/goready": "goready",
  "/services/flight-compensation": "flight_compensation",
  "/services/labor/wage-demand": "labor_wage_demand",
  "/documents/letters/demand": "doc_document",
  "/services/deposit-recovery": "deposit_recovery",
  "/services/deal-cancellation": "deal_cancellation",
  "/services/demand-letter-response": "demand_letter_response",
  "/services/employer-claim": "employer_claim",
  "/services/labor/resignation-section-11a": "labor_resignation_section_11a",
  "/services/labor/resignation-special": "labor_resignation_special",
  "/services/labor/resignation-standard": "labor_resignation_standard",
  "/services/before-you-sign": "before_you_sign",
};
for (const [p, id] of Object.entries(PRICE_ID)) {
  assert.ok(answerFirstFor(p)!.includes(`${PRICES[id]} ₪`), `${p} states its own price (${id})`);
}
for (const p of ANSWER_FIRST_PATHS) {
  assert.ok(!/תעריף הרצה/.test(answerFirstFor(p)!), `${p}: no trial-price wording`);
}
assert.ok(answerFirstFor("/services/small-claim-filing")!.includes("39,900 ₪"));
assert.ok(answerFirstFor("/services/statement-of-defense")!.includes("30 יום מיום קבלת כתב התביעה והזימון לדיון"));
assert.ok(answerFirstFor("/services/flight-compensation")!.includes("1,530 ₪, 2,450 ₪ או 3,670 ₪"));
assert.ok(answerFirstFor("/services/consumer/spam")!.includes("עד 1,000 ₪"));
assert.ok(answerFirstFor("/services/consumer/technician")!.includes("300 ₪") && answerFirstFor("/services/consumer/technician")!.includes("600 ₪"));
assert.ok(answerFirstFor("/services/driver-shield")!.includes("30 יום") && answerFirstFor("/services/driver-shield")!.includes("90 יום"));
assert.ok(answerFirstFor("/services/labor/wage-demand")!.includes("ב-9 לחודש"));
assert.ok(answerFirstFor("/services/labor/resignation-special")!.includes("בתוך 9 חודשים מהלידה"));
assert.ok(answerFirstFor("/appeal/arnona")!.includes("למנהל הארנונה בתוך 90 יום"));
assert.ok(answerFirstFor("/appeal/building_violations")!.includes("חוק התכנון והבנייה"));
assert.ok(answerFirstFor("/appeal/noise")!.includes("30 יום") && !answerFirstFor("/appeal/noise")!.includes("חנייה"));
assert.equal(answerFirstFor("/appeal/tracker"), undefined);
assert.ok(!/\d+ דקות/.test(answerFirstFor("/services/lectures")!) && answerFirstFor("/services/lectures")!.includes("אצלכם בחברה") && answerFirstFor("/services/lectures")!.includes("25 שנים") && !answerFirstFor("/services/lectures")!.includes("למעלה מ") && !answerFirstFor("/services/lectures")!.includes("שיחת תיאום"));
assert.ok(!answerFirstFor("/services/lectures")!.includes("מלמעלה"));
assert.equal(pageUpdatedFor("/services/lectures/"), "2026-11-26", "lectures lastmod feeds the sitemap");
assert.equal(answerFirstFor("/services/no-such-page"), undefined);
console.log("answer-first ok");
