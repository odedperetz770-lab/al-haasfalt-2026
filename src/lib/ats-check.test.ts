import assert from "node:assert/strict";
import { checkAts } from "./ats-check.ts";

const empty = checkAts("   ");
assert.equal(empty.checks.length, 1);
assert.equal(empty.checks[0].ok, false, "scanned/empty file fails the readability check and stops there");

const good = checkAts(`ישראל ישראלי · israel@example.com · 050-1234567
ניסיון תעסוקתי
2021–2024 סוכן שטח, חברת מזון. ${"פתיחת לקוחות חדשים וניהול קו חלוקה. ".repeat(25)}
2018–2021 נציג מכירות.
השכלה
2017 תואר ראשון בכלכלה
כישורים
Excel, CRM, רישיון נהיגה B`);
for (const c of good.checks.filter((c) => !c.advice)) assert.ok(c.ok, `expected pass: ${c.id} — ${c.detail}`);
assert.equal(good.passed, good.checks.filter((c) => !c.advice).length);

// Israeli advice items never lower the score.
assert.equal(good.checks.find((c) => c.id === "service")?.ok, false, "no service in the sample");
assert.equal(good.checks.find((c) => c.id === "service")?.advice, true);
assert.equal(good.checks.find((c) => c.id === "sensitive")?.ok, true);
const withService = checkAts("x ".repeat(150) + " שירות צבאי: צה״ל, חיל האוויר, 2010-2013 2012 2015 ניסיון תעסוקתי 050-1234567 a@b.co השכלה");
assert.equal(withService.checks.find((c) => c.id === "service")?.ok, true);
const withSensitive = checkAts("x ".repeat(150) + " מצב משפחתי: נשוי 2012 2015 ניסיון תעסוקתי 050-1234567 a@b.co השכלה");
assert.equal(withSensitive.checks.find((c) => c.id === "sensitive")?.ok, false);

const bad = checkAts(`★ ☎ ✉ ✈ ☀ ${"מילה ".repeat(60)} ${"עוד טקסט ארוך ".repeat(20)}`);
const byId = Object.fromEntries(bad.checks.map((c) => [c.id, c.ok]));
assert.equal(byId.email, false);
assert.equal(byId.phone, false);
assert.equal(byId.headings, false);
assert.equal(byId.dates, false);
assert.equal(byId.symbols, false);
assert.equal(checkAts("+972 54 123 4567 " + "x ".repeat(120)).checks.find((c) => c.id === "phone")?.ok, true, "+972 format");
// Plain-language result (5.11.2026): a verdict, the contact details it read, and what to do.
assert.equal(good.verdict.level, "good");
assert.equal(good.found.phone, "050-1234567");
assert.equal(good.found.email, "israel@example.com");
assert.equal(empty.verdict.level, "unreadable");
assert.ok(empty.actions[0].includes("PDF"), "unreadable file: says how to re-save it");
assert.equal(bad.verdict.level, "fix");
assert.ok(bad.verdict.text.includes("ליצור איתכם קשר"), "missing contact is called out first");
assert.ok(bad.actions[0].includes("נייד"), "phone is the first thing to fix");
for (const c of bad.checks.filter((c) => !c.ok && !c.advice)) assert.ok(c.fix, `failed check ${c.id} says what to do`);
// The phone formats that used to read as "no phone".
for (const p of ["(052) 1234567", "052.123.4567", "054 - 1234567", "+972 (0)52 123 4567"]) {
  assert.equal(checkAts(`${p} ` + "x ".repeat(120)).checks.find((c) => c.id === "phone")?.ok, true, `phone ${p}`);
}
// Israeli conventions (6.11.2026): the same list the CV service removes.
const withProfile = checkAts("x ".repeat(150) + " שירות צבאי: חיל האוויר, פרופיל 97, 2012 2015 ניסיון תעסוקתי 050-1234567 a@b.co השכלה");
assert.equal(withProfile.checks.find((c) => c.id === "sensitive")?.ok, false, "military profile is flagged");
assert.ok(!good.checks.find((c) => c.id === "service")?.fix?.includes("מצפים"), "not serving is never presented as a defect");
console.log("ats-check ok");

// 19.12.2026 (Oded): short pasted text without a file is "too short", never "an image or a scan".
{
  const { atsPasteProblem, ATS_SHORT_PASTE_MSG } = await import("./ats-check.ts");
  assert.equal(ATS_SHORT_PASTE_MSG, "הטקסט קצר מדי לבדיקה. הדביקו את כל קורות החיים (לפחות 200 תווים)");
  const shortText = "ישראל ישראלי, סוכן שטח עם ניסיון של חמש שנים בתחום המזון.";
  assert.equal(atsPasteProblem(shortText, false), ATS_SHORT_PASTE_MSG, "short paste, no file: too-short message");
  assert.equal(atsPasteProblem(shortText, true), null, "a file was uploaded: the file path decides");
  assert.equal(atsPasteProblem("   ", false), null, "empty input: the page's own 'upload or paste first' line");
  assert.equal(atsPasteProblem("א".repeat(200), false), null, "200 characters is enough");
  const pasted = checkAts(shortText, { source: "paste" });
  assert.equal(pasted.verdict.text, ATS_SHORT_PASTE_MSG);
  assert.ok(!JSON.stringify(pasted).includes("סריקה"), "short paste never mentions a scan");
  const fromFile = checkAts(shortText, { source: "file" });
  assert.ok(JSON.stringify(fromFile).includes("תמונה או סריקה"), "file with almost no text: image/scan message");
  assert.ok(JSON.stringify(checkAts(shortText)).includes("תמונה או סריקה"), "default stays the file path");
}
