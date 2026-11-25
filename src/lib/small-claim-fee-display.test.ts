import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const read = (p: string) => readFileSync(new URL(p, import.meta.url), "utf8");

// LivePrices must never rewrite court-fee amounts that happen to equal an old list price (50, 65 ...).
const live = read("../components/LivePrices.astro");
const rejectLine = live.split("\n").find((l) => l.includes("FILTER_REJECT") && l.includes("closest(")) ?? "";
assert.ok(rejectLine.includes("[data-no-price-swap]"), "data-no-price-swap is in the swap reject selector");

for (const f of ["SmallClaimWizard", "SmallClaimsTools", "SmallClaimCheck"]) {
  assert.ok(read(`../components/${f}.astro`).includes("data-no-price-swap"), `${f} opts out of price swapping`);
}

// The review summary uses the shared fee rule, not a local approximation.
const wizard = read("../components/SmallClaimWizard.astro");
assert.ok(!wizard.includes("Math.max(50,"), "no hard-coded fee minimum in the wizard");
assert.ok(!wizard.includes("amount * 0.01"), "no local 1% fee computation in the wizard");
assert.ok(wizard.includes("smallClaimFee(amount)"), "review summary uses smallClaimFee");

console.log("small-claim-fee-display tests passed");

// Pre-payment lock: no free print / PDF in the wizard, a CTA to the paid form instead.
assert.ok(!wizard.includes("/api/documents/draft-pdf"), "wizard no longer builds a PDF before payment");
assert.ok(!wizard.includes("sc-print-btn") && !wizard.includes("sc-download-pdf-btn"), "no free print / download buttons");
assert.ok(wizard.includes("sc-get-full-btn") && wizard.includes("upload-section"), "CTA scrolls to the paid form");
assert.ok(wizard.includes("sc-locked-tail") && wizard.includes("sc-pv-partial-mark"), "live sheet is watermarked and locked after the facts");
assert.ok(wizard.includes("ההדפסה נפתחת אחרי תשלום."), "print shows only the pay-first line");
console.log("small-claim wizard lock tests passed");
