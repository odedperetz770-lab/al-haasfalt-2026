import assert from "node:assert/strict";
import {
  signQuickApprovePath, verifyQuickApprove, signToken, verifyToken,
  signExpiringToken, verifyExpiringToken, LT_APPROVE_TTL_MS, LEGACY_TOKEN_CUTOFF_MS,
} from "./quick-approve.ts";
import { linkSigningKey } from "./signing-key.ts";

const now = Date.parse("2026-11-27T10:00:00Z");
const path = await signQuickApprovePath("k", "req1", now);
const [, , , id, exp, sig] = path.split("/");
assert.equal(await verifyQuickApprove("k", id, exp, sig, now + 1000), "ok");
assert.equal(await verifyQuickApprove("other", id, exp, sig, now + 1000), "invalid");
assert.equal(await verifyQuickApprove("k", id, exp, sig, now + 8 * 86400000), "expired");

// legacy token: valid before the cutoff, rejected after
const legacy = await signToken("k", "lt-approve", "case1");
assert.equal(await verifyExpiringToken("k", "lt-approve", "case1", legacy, now), true);
assert.equal(await verifyExpiringToken("k", "lt-approve", "case1", legacy, LEGACY_TOKEN_CUTOFF_MS + 1), false);
assert.equal(await verifyExpiringToken("k", "lt-approve", "case2", legacy, now), false);

// new token: expires, bound to case and purpose, exp not tamperable
const t = await signExpiringToken("k", "lt-approve", "case1", LT_APPROVE_TTL_MS, now);
assert.equal(await verifyExpiringToken("k", "lt-approve", "case1", t, now + 86400000), true);
assert.equal(await verifyExpiringToken("k", "lt-approve", "case1", t, now + LT_APPROVE_TTL_MS + 1), false);
assert.equal(await verifyExpiringToken("k", "lt-approve", "case2", t, now), false);
assert.equal(await verifyExpiringToken("k", "lt-download", "case1", t, now), false);
const forged = `${Number(t.split(".")[0]) + 999999999}.${t.split(".")[1]}`;
assert.equal(await verifyExpiringToken("k", "lt-approve", "case1", forged, now), false);
assert.equal(await verifyExpiringToken("", "lt-approve", "case1", t, now), false);
assert.equal(await verifyToken("k", "x", "y", "zz"), false);

assert.equal(linkSigningKey({ LINK_SIGNING_KEY: "L", ADMIN_SECRET: "A" }), "L");
assert.equal(linkSigningKey({ ADMIN_SECRET: "A" }), "A");
assert.equal(linkSigningKey({}), "");
