import { scoreFourVectors, toBlindCard, cardHasContactLeak, assertNoDemographics } from "./vectors.ts";
import { namesConflict, normalizeEmployerName } from "./blacklist.ts";
import { passwordMeetsPolicy } from "./crypto.ts";
import { evaluateVehiclePolicy } from "./legal-car.ts";
import { sqlStatements } from "./schema-bootstrap.ts";

function assert(cond: unknown, message: string) {
  if (!cond) throw new Error(message);
}

assertNoDemographics({ territory: "north", industry_category: "work_tools" });
try {
  assertNoDemographics({ age: 30 });
  throw new Error("demographics should throw");
} catch (e) {
  assert((e as Error).message === "demographic_field_forbidden", "age is forbidden");
}

const score = scoreFourVectors(
  { territory: "north", industry_category: "work_tools", b2b_years_experience: 8, product_complexity: "HIGH_TECHNICAL" },
  { territory: "north", industry_category: "work_tools", b2b_years_experience: 5, product_complexity: "HIGH_TECHNICAL" },
);
assert(score === 100, `perfect four-vector score, got ${score}`);

const card = toBlindCard("c1", {
  territory: "center",
  industry_category: "ceramics_sanitary",
  b2b_years_experience: 4,
  product_complexity: "MEDIUM",
}, 70);
assert(!cardHasContactLeak(card), "blind card must omit contact fields");
assert(cardHasContactLeak({ ...card, phone: "0500000000" }), "phone is a leak");

assert(namesConflict("טמבור בע״מ", "טמבור"), "fuzzy current-employer block");
assert(normalizeEmployerName("Acme LTD") === "acme", "strip company suffix");
assert(passwordMeetsPolicy("Secret12"), "policy accepts letters+digits 8+");
assert(!passwordMeetsPolicy("short1"), "policy rejects short");
assert(!passwordMeetsPolicy("nodigitsHere"), "policy requires a digit");

const mild = evaluateVehiclePolicy({
  highway_6: "YES",
  carmel_tunnels: "YES",
  fast_lane: "YES",
  deductible_capped: "YES",
  fine_transfer_protocol: "COMPANY_PAYS",
  car_gross_up_status: "FULL_GROSS_UP",
  weekend_use_stated: "YES",
  mileage_threshold_stated: "YES",
});
assert(mild.risk === "LOW_RISK", "stated full coverage stays low risk");
assert(mild.audit.driver_shield_recommended === false, "company pays fines → no Driver Shield push");

const harsh = evaluateVehiclePolicy({});
assert(harsh.risk === "HIGH_RISK", "unstated vehicle annex is high risk");
assert(harsh.audit.highway_6_covered === "UNSTATED", "do not assume Highway 6 is covered");
assert(harsh.audit.driver_shield_recommended === true, "unstated fines → recommend Driver Shield");

const stmts = sqlStatements("CREATE TABLE IF NOT EXISTS match_users (\n  id TEXT\n); CREATE INDEX IF NOT EXISTS idx_x ON match_users(id);");
assert(stmts.length === 2, "sql splitter keeps two statements");
assert(stmts[0] === "CREATE TABLE IF NOT EXISTS match_users ( id TEXT )", "newlines flattened for D1");

console.log("match-platform tests ok");
