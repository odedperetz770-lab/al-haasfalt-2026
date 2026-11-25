import assert from "node:assert/strict";
import { normalizeEmail, generateCode, hashCode, sessionCookieValue, emailFromSessionCookie, COOKIE_NAME } from "./account-code.ts";

assert.equal(normalizeEmail(" Dani@Example.COM "), "dani@example.com");
assert.equal(normalizeEmail("not-an-email"), null);
assert.match(generateCode(), /^\d{6}$/);
assert.notEqual(await hashCode("s", "a@b.co", "123456"), await hashCode("s", "a@b.co", "123457"));

const now = Date.parse("2026-10-01T12:00:00Z");
const v = await sessionCookieValue("secret", "דני@example.com".replace("דני", "dani"), now);
assert.equal(await emailFromSessionCookie("secret", `x=1; ${COOKIE_NAME}=${v}`, now + 1000), "dani@example.com");
assert.equal(await emailFromSessionCookie("other-secret", `${COOKIE_NAME}=${v}`, now), null, "wrong secret rejected");
assert.equal(await emailFromSessionCookie("secret", `${COOKIE_NAME}=${v}`, now + 8 * 86400000), null, "expired after 7 days");
const [e, exp] = v.split(".");
assert.equal(await emailFromSessionCookie("secret", `${COOKIE_NAME}=${e}.${Number(exp) + 1}.${v.split(".")[2]}`, now), null, "tampered expiry rejected");
console.log("account-code ok");
