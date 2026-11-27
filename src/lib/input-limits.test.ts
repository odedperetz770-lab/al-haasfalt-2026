import assert from "node:assert/strict";
import { maxStringLength, totalStringLength, exceedsTextCaps, capText } from "./input-limits.ts";

assert.equal(maxStringLength({ a: "abc", b: ["x", "longer"], c: { d: "zz" } }), 6);
assert.equal(maxStringLength(null), 0);
assert.equal(totalStringLength({ a: "ab", b: ["c", "d"] }), 4);
assert.equal(exceedsTextCaps({ t: "x".repeat(20_001) }), true);
assert.equal(exceedsTextCaps({ t: "x".repeat(20_000) }), false);
assert.equal(exceedsTextCaps({ clauseText: "x".repeat(5_001) }, 5_000), true);
assert.equal(exceedsTextCaps({ a: "x".repeat(19_000), b: "x".repeat(19_000), c: "x".repeat(19_000), d: "x".repeat(19_000) }), true);
assert.equal(capText("abcdef", 3), "abc");
assert.equal(capText(undefined, 3), "");
