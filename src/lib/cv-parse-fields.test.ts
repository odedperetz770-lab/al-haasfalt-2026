import assert from "node:assert/strict";
import { parseCvContactFields } from "./cv-parse-fields.ts";

const he = parseCvContactFields(`דנה כהן
סוכנת שטח · dana.cohen@example.com · 054-123 4567
ניסיון תעסוקתי`);
assert.deepEqual(he, { name: "דנה כהן", email: "dana.cohen@example.com", phone: "054-1234567" });

const en = parseCvContactFields(`John Smith
Field Sales Representative
john_smith@mail.co.il | +972 52 765 4321`);
assert.deepEqual(en, { name: "John Smith", email: "john_smith@mail.co.il", phone: "052-7654321" });

assert.equal(parseCvContactFields("\n\nקורות חיים\nדנה כהן").name, undefined, "heading first: unsure");
assert.equal(parseCvContactFields("Curriculum Vitae\nJohn Smith").name, undefined);
assert.equal(parseCvContactFields("Resume\nx").name, undefined);
assert.equal(parseCvContactFields("מנהל מכירות 2020").name, undefined, "digits");
assert.equal(parseCvContactFields("דנה").name, undefined, "one word");
assert.equal(parseCvContactFields("a b c d e").name, undefined, "five words");
assert.equal(parseCvContactFields("03-5551234 טלפון").phone, "03-5551234", "landline");
assert.equal(parseCvContactFields("מספר 12345").phone, undefined);
assert.deepEqual(parseCvContactFields(""), {});
console.log("cv-parse-fields ok");
