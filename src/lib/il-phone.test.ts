import assert from "node:assert/strict";
import { findIlPhones, hasIlPhone, maskIlPhones, toIlPhone } from "./il-phone.ts";

const one = (t: string) => findIlPhones(t)[0]?.phone ?? null;

// Forms seen in real CVs.
assert.equal(one("טלפון: 052-1234567"), "052-1234567");
assert.equal(one("נייד 0521234567"), "052-1234567");
assert.equal(one("052 123 4567"), "052-1234567");
assert.equal(one("(052) 1234567"), "052-1234567", "brackets");
assert.equal(one("052.123.4567"), "052-1234567", "dots");
assert.equal(one("054 - 1234567"), "054-1234567", "spaces around the dash");
assert.equal(one("054–1234567"), "054-1234567", "en-dash");
assert.equal(one("+972-52-1234567"), "052-1234567");
assert.equal(one("+972 (0)52 123 4567"), "052-1234567", "+972 (0)");
assert.equal(one("00972521234567"), "052-1234567");
assert.equal(one("טל׳ ‏052‎-‎1234567"), "052-1234567", "direction marks inside the number");
assert.equal(one("0 5 2 - 1 2 3 4 5 6 7"), "052-1234567", "PDF that splits every digit");
assert.equal(one("משרד: 03-6123456"), "03-6123456", "landline");
assert.equal(one("077-1234567"), "077-1234567", "07x");

assert.equal(one("123-4567 (052)"), "052-1234567", "Hebrew PDF: parts in reversed order");
assert.equal(one("4567 123 052"), "052-1234567", "Hebrew PDF: three parts reversed");

// Not phones.
assert.equal(hasIlPhone("2019-2024 מנהל אזור, 2015-2019 סוכן"), false, "year ranges");
assert.equal(hasIlPhone("מחזור של 1,250,000 ₪"), false, "amounts");
assert.equal(hasIlPhone("ת.ז. 123456789"), false, "ID number (no phone prefix)");
assert.equal(toIlPhone("12345678"), null);

// Two numbers in one run.
assert.deepEqual(findIlPhones("052-1234567 / 03-7654321").map((p) => p.phone), ["052-1234567", "03-7654321"]);

// Masking, for the anonymizer that runs before any text goes to AI.
assert.equal(maskIlPhones("התקשרו (052) 123-4567 היום", "[טלפון]"), "התקשרו [טלפון] היום");
assert.equal(maskIlPhones("2019-2024", "[טלפון]"), "2019-2024");

console.log("il-phone tests ok");
