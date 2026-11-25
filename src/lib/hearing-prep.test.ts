import assert from "node:assert/strict";
import { buildOpening, hardQuestions, DONT_SAY, HEARING_DAY, CASE_KINDS, type StoryInput } from "./hearing-prep.ts";
import { checkWording } from "./wording-guard.ts";

const story: StoryInput = {
  kind: "debt",
  who: "שמי דנה, יש לי עסק לאספקת מוצרי ניקיון",
  happened: "סיפקתי לחברת דוגמה סחורה ב-01/02/2026 בסך 12,400 ₪ והחשבונית לא שולמה",
  ask: "לחייב את הנתבעת לשלם 12,400 ₪",
  keyDoc: "נספח 1, החשבונית",
  timeline: [
    { date: "2026-02-01", event: "אספקה", doc: "נספח 2" },
    { date: "2026-03-01", event: "תזכורת במייל", doc: "נספח 3" },
  ],
};

const o = buildOpening(story);
assert.ok(o.text.startsWith("כבוד בית המשפט,"));
assert.ok(o.text.includes("שמי דנה") && o.text.includes("לכן אני מבקש/ת לחייב"));
assert.ok(!o.text.includes(".."), "no doubled full stops");
assert.ok(o.seconds > 0 && o.seconds <= 35, `about 30 seconds: ${o.seconds}`);
assert.ok(buildOpening({ ...story, happened: "מילה ".repeat(120) }).tooLong);

const qs = hardQuestions(story);
assert.equal(qs.length, 5);
assert.ok(qs.some((q) => q.q.includes("סופקו")), "debt-specific question");
assert.ok(qs.every((q) => q.pointer.length > 10));
assert.equal(qs.find((q) => q.q.includes("סכום"))!.gap, false, "amount is in the story");

const thin = hardQuestions({ kind: "other", who: "", happened: "לא שילמו לי", ask: "", keyDoc: "", timeline: [] });
assert.ok(thin.filter((q) => q.gap).length >= 3, "missing document, amount and dates are flagged");

// Preparation wording only.
for (const t of [...DONT_SAY, ...HEARING_DAY, ...Object.values(CASE_KINDS), ...qs.flatMap((q) => [q.q, q.pointer])]) {
  assert.deepEqual(checkWording(t), [], t);
}
console.log("hearing-prep ok");
