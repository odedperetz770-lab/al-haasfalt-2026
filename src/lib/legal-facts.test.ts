import assert from "node:assert/strict";
import { LEGAL_FACTS, legalFact, verifiedFactText, verifiedFactValue, type LegalFact } from "./legal-facts.ts";

assert.ok(LEGAL_FACTS.length > 0, "there are facts");
assert.equal(new Set(LEGAL_FACTS.map((f) => f.id)).size, LEGAL_FACTS.length, "ids are unique");

for (const f of LEGAL_FACTS) {
  assert.ok(typeof f.id === "string" && f.id.trim(), "id");
  assert.ok(typeof f.text === "string" && f.text.trim(), `text of ${f.id}`);
  assert.ok(typeof f.source === "string" && f.source.trim(), `source of ${f.id}`);
  assert.equal(typeof f.verified, "boolean", `verified of ${f.id}`);
  assert.equal(legalFact(f.id), f, `lookup ${f.id}`);
  if (f.verified === false) assert.equal(verifiedFactText(f.id), null, `${f.id} is unverified, so hidden`);
  else assert.equal(verifiedFactText(f.id), f.text, `${f.id} is verified, so shown`);
}

assert.equal(legalFact("no-such-fact"), undefined);
assert.equal(verifiedFactText("no-such-fact"), null);
assert.ok(verifiedFactText("rental-deposit-ceiling"), "rental deposit cap verified 5.11.2026 (section 25י)");
assert.ok(verifiedFactText("small-claims-fee-formula"), "fee formula verified from reg. 6(א), 30.10.2026");

// Structured values: only when verified and set; the list can be injected.
// Verified from a primary source on 30.10.2026 (driver shield, small claims); every other fact has no verified value.
const VERIFIED_VALUE_IDS = new Set(["traffic-points-thresholds", "traffic-cancel-request-days", "traffic-trial-request-days", "small-claims-ceiling-2026", "small-claims-fee-formula", "traffic-owner-transfer-days", "rental-deposit-ceiling", "rental-deposit-return-days", "rental-repair-days", "rental-law-scope", "small-claims-form1-declaration", "small-claims-defense-days", "flight-compensation-2026", "spam-compensation-per-message", "technician-delay-compensation", "wage-payday-9th", "severance-childcare-months", "arnona-objection-days", "admin-traffic-law-commencement", "winter-daylights-rule", "admin-traffic-objection-days", "admin-traffic-appeal-days", "admin-traffic-payment", "severance-health-s6", "severance-relocation-s8", "advance-notice-table"]);
for (const f of LEGAL_FACTS) {
  if (VERIFIED_VALUE_IDS.has(f.id)) assert.deepEqual(verifiedFactValue(f.id), f.value, `${f.id} is verified`);
  else assert.equal(verifiedFactValue(f.id), null, `${f.id} has no verified value today`);
}
assert.equal(verifiedFactValue("no-such-fact"), null);
{
  const list: LegalFact[] = [
    { id: "a", text: "t", source: "s", verified: true, value: 7 },
    { id: "b", text: "t", source: "s", verified: false, value: 7 },
    { id: "c", text: "t", source: "s", verified: true, value: null },
    { id: "d", text: "t", source: "s", verified: true },
    { id: "e", text: "t", source: "s", verified: true, value: 0 },
  ];
  assert.equal(verifiedFactValue<number>("a", list), 7);
  assert.equal(verifiedFactValue("b", list), null);
  assert.equal(verifiedFactValue("c", list), null);
  assert.equal(verifiedFactValue("d", list), null);
  assert.equal(verifiedFactValue<number>("e", list), 0);
  assert.equal(verifiedFactText("a", list), "t");
  assert.equal(legalFact("b", list), list[1]);
}
assert.equal(LEGAL_FACTS.find((f) => f.id === "hearing-prep-days")?.verified, false);

// X4 stage 8: s. 63 verified (no value); the venue rule is secondary-source only, so hidden.
assert.ok(verifiedFactText("small-claims-representation-s63")?.includes("63(א)"));
assert.equal(verifiedFactValue("small-claims-representation-s63"), null);
assert.equal(verifiedFactText("small-claims-venue-rule"), null);
assert.equal(verifiedFactValue<number>("traffic-owner-transfer-days"), 90);

// 12.11.2026: winter lights and the administrative traffic law; the 100 ILS fine is news-only, so hidden.
assert.ok(verifiedFactText("admin-traffic-law-commencement")?.includes("8.2.2026"));
assert.deepEqual(verifiedFactValue("admin-traffic-law-commencement"), { commencement: "2026-02-08", stage2: "2026-08-08" });
assert.ok(verifiedFactText("winter-daylights-rule")?.includes("1 בנובמבר"));
assert.equal(verifiedFactText("winter-daylights-fine"), null);

console.log("legal-facts tests ok");
