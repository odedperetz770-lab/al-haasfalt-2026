import assert from "node:assert/strict";
import { estimateFieldAgentNet } from "./field-agent-calculator.ts";

// Oded's verification case (item 4):
// Base 12,000, monthly volume 200,000 @ 2% = 4,000 commission => gross 16,000.
// Car benefit 3,600 => taxable 19,600. Fuel card UNCHECKED.
const res = estimateFieldAgentNet({
  baseGross: 12000,
  commissionStructure: "flat_percent",
  monthlyVolume: 200000,
  commissionPercent: 2,
  carBenefitType: "company_full",
  carValueTax: 3600,
  fuelCardUnlimited: false,
  pensionOnCommissions: false,
});

assert.equal(res.commissions, 4000);
assert.equal(res.grossTotal, 16000);
assert.equal(res.taxable, 19600, "taxable income = gross + car benefit value");
assert.equal(res.fuelShown, 0, "no fuel card shown when fuelCardUnlimited is false");
assert.ok(res.carRealCost > 0 && res.carRealCost < 3600, "real cost of car is only the extra tax on carValueTax, never full 3,600");

// Net must be computed against no-car baseline (tax deducted from gross, never subtracting carValueTax directly).
const noCar = estimateFieldAgentNet({
  baseGross: 12000,
  commissionStructure: "flat_percent",
  monthlyVolume: 200000,
  commissionPercent: 2,
  carBenefitType: "none",
  carValueTax: 0,
  fuelCardUnlimited: false,
  pensionOnCommissions: false,
});
assert.equal(noCar.carRealCost, 0);
assert.equal(res.net, noCar.net - res.carRealCost, "only incremental tax reduces cash net");

// When fuelCardUnlimited IS checked, fuelShown is shown.
const withFuel = estimateFieldAgentNet({
  baseGross: 12000,
  commissionStructure: "flat_percent",
  monthlyVolume: 200000,
  commissionPercent: 2,
  carBenefitType: "company_full",
  carValueTax: 3600,
  fuelCardUnlimited: true,
  pensionOnCommissions: false,
});
assert.equal(withFuel.fuelShown, 4200);

console.log("field-agent-calculator ok", { net: res.net, carRealCost: res.carRealCost });
