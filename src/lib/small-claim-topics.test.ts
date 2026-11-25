import assert from "node:assert/strict";
import { SMALL_CLAIM_TOPICS, SMALL_CLAIM_TOPICS_LIVE } from "./small-claim-topics.ts";

assert.equal(SMALL_CLAIM_TOPICS_LIVE, false, "topics stay hidden until Oded approves the wording");
assert.deepEqual(SMALL_CLAIM_TOPICS.map((t) => t.id), ["spam", "aviation", "consumer", "rental"]);
for (const t of SMALL_CLAIM_TOPICS) {
  assert.ok(!t.label.includes("משפטי"), `no "משפטי" in label ${t.id}`);
  assert.ok(t.evidenceHints.length >= 2 && t.evidenceHints.length <= 3, `2-3 hints for ${t.id}`);
}
console.log("small-claim-topics tests passed");
