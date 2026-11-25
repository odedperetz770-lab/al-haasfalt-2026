import assert from "node:assert/strict";
import { legalInfoFor, LEGAL_DATABASE } from "./legalDatabase.ts";

// Every appeal page slug must resolve to its own entry, never silently to parking.
for (const [slug, key] of [
  ["parking", "parking"], ["pikuah", "pikuah"], ["sanitation", "sanitation"], ["veterinary", "veterinary"],
  ["arnona", "arnona"], ["building_violations", "building_inspection"], ["business_license", "business_licensing"],
  ["noise", "pikuah"],
] as const) {
  assert.equal(legalInfoFor(slug), LEGAL_DATABASE[key], slug);
}
assert.ok(!legalInfoFor("building_violations").primaryLaw.includes("חנייתו"));
assert.ok(!legalInfoFor("noise").standardGrounds.join(" ").includes("פנגו"));
assert.equal(legalInfoFor(undefined), LEGAL_DATABASE.parking);
console.log("legalDatabase ok");
