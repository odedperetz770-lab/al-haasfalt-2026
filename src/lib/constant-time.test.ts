import assert from "node:assert/strict";
import { constantTimeEqual, secretMatches } from "./constant-time.ts";

assert.equal(constantTimeEqual("abc", "abc"), true);
assert.equal(constantTimeEqual("abc", "abd"), false);
assert.equal(constantTimeEqual("abc", "abcd"), false);
assert.equal(constantTimeEqual("", ""), true);
assert.equal(constantTimeEqual(null, undefined), true);
assert.equal(secretMatches("", ""), false);
assert.equal(secretMatches(undefined, "x"), false);
assert.equal(secretMatches("s3cret", "s3cret"), true);
