import assert from "node:assert/strict";
import { idError, isValidIsraeliId, phoneError, emailError } from "./field-validation.ts";

// ID check digit
assert.equal(isValidIsraeliId("000000018"), true);
assert.equal(isValidIsraeliId("123456782"), true);
assert.equal(isValidIsraeliId("12345678"), false);
assert.equal(isValidIsraeliId("123456789"), false);
assert.equal(isValidIsraeliId("000000000"), false);
assert.equal(idError(""), null);
assert.equal(idError("123456782"), null);
assert.ok(idError("123456789"));
assert.ok(idError("12a456782"));
assert.ok(idError("1234"));

// Phones
for (const ok of ["050-1234567", "0501234567", "+972 50 123 4567", "972501234567", "03-6123456", "077-1234567", "1-800-123456", "+1 212 555 0100"]) {
  assert.equal(phoneError(ok), null, ok);
}
for (const bad of ["123", "0501234", "05012345678", "abc0501234567", "050-1111111", "0612345678"]) {
  assert.ok(phoneError(bad), bad);
}

// Emails
for (const ok of ["oded@gmail.com", "a.b+c@walla.co.il", "x@sub.domain.org"]) {
  assert.equal(emailError(ok), null, ok);
}
for (const bad of ["oded", "oded@", "oded@gmail", "od ed@gmail.com", "oded..x@gmail.com", "עודד@gmail.com"]) {
  assert.ok(emailError(bad), bad);
}
assert.match(emailError("oded@gmial.com") || "", /gmail\.com/);
assert.match(emailError("oded@gmail.con") || "", /gmail\.com/);

// Language hook: Hebrew by default; a page that sets <html data-ui-lang> (the CV page) gets English or Arabic.
assert.match(phoneError("1234") || "", /[֐-׿]/);
(globalThis as { document?: unknown }).document = { documentElement: { dataset: { uiLang: "en" } } };
assert.match(phoneError("1234") || "", /not valid/);
assert.doesNotMatch(phoneError("1234") || "", /[֐-׿]/);
assert.match(emailError("not an email") || "", /[A-Za-z]/);
(globalThis as { document?: unknown }).document = { documentElement: { dataset: { uiLang: "ar" } } };
assert.match(phoneError("1234") || "", /[؀-ۿ]/);
delete (globalThis as { document?: unknown }).document;
assert.match(phoneError("1234") || "", /[֐-׿]/);

console.log("field-validation: ok");
