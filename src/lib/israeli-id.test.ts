import assert from "node:assert/strict";
import { isValidIsraeliId as signatureId } from "./documents-signature.ts";
import { isValidIsraeliId as fieldId } from "./field-validation.ts";
import { isValidIsraeliBusinessId as databaseId } from "./database-access.ts";
import { hasValidIsraeliCheckDigit as registryId } from "./company-registry.ts";

// The four copies of the check digit must agree on the same cases. An empty string must never
// pad to 000000000 and pass.
const copies: Record<string, (v: string) => boolean> = {
  "documents-signature": signatureId,
  "field-validation": fieldId,
  "database-access": databaseId,
  "company-registry": registryId,
};

const cases: Array<[string, string, boolean]> = [
  ["empty string", "", false],
  ["letters", "abcdefghi", false],
  ["10 digits", "1234567823", false],
  ["valid 9 digits", "123456782", true],
  ["valid, leading zeros", "000000018", true],
  ["valid, short (5 digits, padded)", "00018", true],
  ["too short (2 digits)", "18", false],
  ["invalid check digit", "123456789", false],
];

for (const [name, fn] of Object.entries(copies)) {
  for (const [label, input, expected] of cases) {
    assert.equal(fn(input), expected, `${name}: ${label} (${JSON.stringify(input)})`);
  }
}

console.log("israeli-id tests ok");
