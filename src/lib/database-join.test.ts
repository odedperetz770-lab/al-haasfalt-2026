import assert from "node:assert/strict";
import { validateJoinRequest, JOIN_CATEGORIES } from "./database-join.ts";

const base = { bizName: "עסק לדוגמה", city: "חיפה", email: "a@b.co", categories: ["work_tools"], regions: ["north"] };
const ok = validateJoinRequest(base);
assert.equal(ok.ok, true);
assert.equal(validateJoinRequest({ ...base, email: "bad" }).ok, false);
assert.equal(validateJoinRequest({ ...base, bizName: "" }).ok, false);
assert.equal(validateJoinRequest({ ...base, categories: [] }).ok, false);
assert.equal(validateJoinRequest({ ...base, categories: ["hack"] }).ok, false, "category allowlist");
assert.equal(validateJoinRequest({ ...base, regions: ["mars"] }).ok, false, "region allowlist");
assert.equal(validateJoinRequest({ ...base, categories: "work_tools" }).ok, false);
// 6 x 4 = 24 combos > 20
assert.equal(validateJoinRequest({ ...base, categories: JOIN_CATEGORIES.slice(0, 6), regions: ["north", "center", "south", "jerusalem"] }).ok, false, "combo cap");
assert.equal(validateJoinRequest({ ...base, categories: JOIN_CATEGORIES.slice(0, 5), regions: ["north", "center", "south", "jerusalem"] }).ok, true, "20 combos ok");
const long = validateJoinRequest({ ...base, bizName: "x".repeat(500) });
assert.ok(long.ok && long.value.bizName.length === 120);
