import assert from "node:assert/strict";
import { classifyGate, violatesTextCaps } from "./public-gate.ts";

assert.equal(classifyGate("/api/submit-contact", "GET"), null);
assert.equal(classifyGate("/api/submit-goready", "POST"), null);
const contact = classifyGate("/api/submit-contact", "POST")!;
assert.deepEqual(contact.limits.map((l) => [l.limit, l.windowSec]), [[30, 3600], [100, 86400]]);
assert.ok(classifyGate("/api/submit-lecture-inquiry", "POST"));
const code = classifyGate("/api/account/code/verify", "POST")!;
assert.equal(code.limits[0].limit, 30);
assert.equal(classifyGate("/api/drafts", "POST")!.limits[0].windowSec, 3600);
for (const p of [
  "/api/legal-tech/concierge", "/api/legal-tech/route", "/api/concierge/route", "/api/legal-tech/smart-triage", "/insolvency-triage",
  "/api/legal-tech/goready-analyzer", "/api/services/small-claim/process", "/api/goready/analyze",
  "/api/services/goready/process-advanced", "/api/legal-tech/generate-pdf", "/api/legal-tech/preview-pdf",
]) {
  const r = classifyGate(p, "POST")!;
  assert.ok(r, p);
  assert.deepEqual([r.limits[0].limit, r.limits[0].windowSec], [20, 86400], p);
}
assert.equal(classifyGate("/insolvency-triage/", "POST")!.route, "/insolvency-triage");
const clause = classifyGate("/api/contract-construction/analyze-clause", "POST")!;
assert.equal(clause.route, classifyGate("/services/contract-construction/api/analyze-clause", "POST")!.route);
assert.equal(violatesTextCaps(clause, { clauseText: "x".repeat(5001) }), true);
assert.equal(violatesTextCaps(clause, { clauseText: "x".repeat(5000), context: "y".repeat(19000) }), false);
const ai = classifyGate("/api/legal-tech/concierge", "POST")!;
assert.equal(violatesTextCaps(ai, { message: "x".repeat(20001) }), true);
assert.equal(violatesTextCaps(ai, { messages: [{ text: "x".repeat(20000) }] }), false);
const appeal = classifyGate("/api/send-appeal", "POST")!;
assert.equal(appeal.route, classifyGate("/api/appeals/send", "POST")!.route);
assert.equal(violatesTextCaps(appeal, { reasons: "x".repeat(10001) }), true);
assert.equal(violatesTextCaps(classifyGate("/api/drafts", "POST")!, { a: "x".repeat(10 ** 6) }), false);
