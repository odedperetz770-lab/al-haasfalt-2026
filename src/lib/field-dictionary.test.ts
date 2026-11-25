import { IL_PHONE_PATTERN, isIsraeliPhone } from "./field-dictionary.ts";

function assert(cond: unknown, message: string) {
  if (!cond) throw new Error(message);
}

// Browsers compile the pattern attribute with the "v" flag; it must be valid there and agree with the server.
const browser = new RegExp(`^(?:${IL_PHONE_PATTERN})$`, "v");
for (const ok of ["0501234567", "050-1234567", "050 123 4567", "02-1234567", "021234567"]) {
  assert(browser.test(ok), `browser accepts ${ok}`);
  assert(isIsraeliPhone(ok), `server accepts ${ok}`);
}
for (const bad of ["1234567890", "0501234", "050-12345678", "05-01234567x", "+972501234567"]) {
  assert(!browser.test(bad), `browser rejects ${bad}`);
  assert(!isIsraeliPhone(bad), `server rejects ${bad}`);
}

console.log("field-dictionary tests ok");
