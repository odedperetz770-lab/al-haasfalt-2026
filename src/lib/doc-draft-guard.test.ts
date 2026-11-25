import assert from "node:assert/strict";
import { DRAFT_GUARD_NOTE, MILESTONE_LABELS, milestoneStatuses } from "./doc-draft-guard.ts";

assert.deepEqual(milestoneStatuses([false, false, false]), ["current", "pending", "pending"]);
assert.deepEqual(milestoneStatuses([true, false, false]), ["done", "current", "pending"]);
assert.deepEqual(milestoneStatuses([true, false, true]), ["done", "current", "done"]);
assert.deepEqual(milestoneStatuses([true, true, true]), ["done", "done", "done"]);
assert.equal(MILESTONE_LABELS.length, 3);
assert.ok(DRAFT_GUARD_NOTE.length > 0);
console.log("doc-draft-guard tests passed");
