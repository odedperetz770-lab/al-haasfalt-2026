import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { CARRY_PAIRS, CLAIM_DETAIL_FIELDS, composeFreeText, findCityInAddress, findCourtLocationLabel } from "./small-claim-carry-over";

const read = (p: string) => readFileSync(new URL(p, import.meta.url), "utf8");
const src = read("./small-claim-carry-over.ts");

// The pairs carry the full set, including city / court / damages mappings.
const has = (from: string, to: string) => CARRY_PAIRS.some((p) => p.from === from && p.to === to);
for (const [f, t] of [
  ["sc-p-name", "sc-name"], ["sc-p-phone", "sc-phone"], ["sc-p-email", "sc-email"],
  ["sc-amount", "sc-amount-final"], ["sc-d-name", "sc-opp-name"], ["sc-story", "sc-free-text"],
  ["sc-p-address", "sc-my-city"], ["sc-d-address", "sc-opp-city"], ["sc-court-city", "sc-court-location"],
]) assert.ok(has(f, t), `pair ${f} -> ${t}`);
assert.ok(src.includes("sc-damages-breakdown"), "damages breakdown is read");
assert.ok(src.includes("__syncSearchableChoice"), "SearchableChoice is set through its own sync");

// Derivations.
assert.equal(findCityInAddress("הרצל 5, חיפה, 3300000"), "חיפה");
assert.equal(findCityInAddress("רחוב ירושלים 3, באר שבע"), "באר שבע");
assert.equal(findCityInAddress("רחוב לא ידוע 4"), "");
assert.equal(findCourtLocationLabel("ירושלים"), "ירושלים");
assert.equal(findCourtLocationLabel("מקום שלא קיים"), "");
assert.equal(findCourtLocationLabel(""), "");
assert.equal(composeFreeText("סיפור", "פריט א"), "סיפור\n\nפירוט הנזק: פריט א");
assert.equal(composeFreeText("סיפור", ""), "סיפור");

// Both pages use the one shared implementation; no private copy of the pairs remains.
for (const page of ["../pages/services/small-claim-filing.astro", "../pages/ar/services/small-claim-filing.astro"]) {
  const t = read(page);
  assert.ok(t.includes("small-claim-carry-over") && t.includes("initSmallClaimCarryOver()"), `${page} uses the shared carry-over`);
  assert.ok(!t.includes("sc-wiz-name"), `${page} has no stale wizard ids`);
  assert.ok(t.includes('id="sc-carried"'), `${page} keeps the carried box`);
}

// Partial-preview copy and the 44px payment button.
const wizard = read("../components/SmallClaimWizard.astro");
assert.ok(wizard.includes("התצוגה החלקית מוכנה") && !wizard.includes("הטיוטה הופקה בהצלחה"), "partial-preview heading");
assert.ok(wizard.includes("איך מגישים אחרי שמקבלים את המסמך?") && !wizard.includes("הקובץ מוכן!"), "GovID heading");
assert.ok(/id="sc-get-full-btn"[^>]*min-h-\[44px\]/.test(wizard), "pay button is at least 44px tall");

// The details the official form needs travel with the paid form (1.1.2027: they used to get lost).
assert.deepEqual(CLAIM_DETAIL_FIELDS.map((f) => f.name), ["plaintiffId", "plaintiffAddress", "defendantId", "defendantAddress", "defendantPhone", "defendantEmail", "eventDate"]);
for (const page of ["../pages/services/small-claim-filing.astro", "../pages/ar/services/small-claim-filing.astro"]) assert.ok(read(page).includes("appendClaimDetails(formData)"), `${page} sends the details`);

console.log("small-claim-carry-over.test.ts passed");
