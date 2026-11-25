import assert from "node:assert/strict";
import { assessClaim } from "./claim-strength.ts";

const strong = assessClaim({ subject: "consumer", evidence: ["written", "recording"], contact: "refused", timing: "under1y" });
assert.equal(strong.level, "strong");
assert.equal(strong.route.href, "/services/small-claim-filing/");
assert.ok(strong.score <= 100);

const weak = assessClaim({ subject: "consumer", evidence: ["oral"], contact: "none", timing: "3to7y" });
assert.equal(weak.level, "weak");
assert.equal(weak.route.href, "/services/deal-cancellation/");
assert.ok(weak.tips.length >= 3);

const deposit = assessClaim({ subject: "deposit", evidence: ["written"], contact: "none", timing: "under1y" });
assert.equal(deposit.route.href, "/services/deposit-recovery/");

const old = assessClaim({ subject: "services", evidence: ["written"], contact: "ignored", timing: "over7y" });
assert.ok(old.warning?.includes("התיישנות"));

assert.equal(assessClaim({ subject: "salary", evidence: ["written"], contact: "refused", timing: "under1y" }).route.href, "/services/employer-claim/");
console.log("claim-strength ok");
