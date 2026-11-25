import assert from "node:assert/strict";
import { resolveCityRegion } from "./territory-resolver.ts";

// The reported bug: Afula and Be'er Sheva rows were stored as center.
assert.equal(resolveCityRegion("עפולה")?.region, "north");
assert.equal(resolveCityRegion("Afula")?.region, "north");
assert.equal(resolveCityRegion("AFULA")?.region, "north");
assert.equal(resolveCityRegion("באר שבע")?.region, "south");
assert.equal(resolveCityRegion("Be'er Sheva")?.region, "south");

// Towns outside the curated list come from the official list (by sub-district).
assert.equal(resolveCityRegion("אכסאל")?.region, "north");
assert.equal(resolveCityRegion("קריית ביאליק")?.region, "north");
assert.equal(resolveCityRegion("פתח תקוה")?.region, "center");
assert.equal(resolveCityRegion("א.ת כרמיאל")?.region, "north");
// An industrial zone that is not itself a locality is not guessed.
assert.equal(resolveCityRegion("א.ת קדמת גליל"), null);
assert.equal(resolveCityRegion("נס ציונה")?.region, "center");

// Never a guess: empty, generic or unknown -> null (review), not center.
assert.equal(resolveCityRegion(""), null);
assert.equal(resolveCityRegion("ישראל"), null);
assert.equal(resolveCityRegion("עיר שלא קיימת"), null);
// Spelling variants are not guessed either (a yod/vav-blind match put שיבלי in the south).
assert.notEqual(resolveCityRegion("שיבלי")?.region, "south");
assert.notEqual(resolveCityRegion("קדימה")?.region, "south");

console.log("territory-resolver tests ok");
