import assert from "node:assert/strict";
import { buildCvShareText } from "./cv-share-text.ts";

const full = buildCvShareText({ name: "דנה כהן", desiredRole: "סוכנת שטח", topAchievement: "• הגדלתי מכירות ב-20%\nשורה שנייה", email: "d@x.co", phone: "054-1234567" });
assert.equal(full, "דנה כהן\nסוכנת שטח\nהגדלתי מכירות ב-20%\nd@x.co | 054-1234567");
assert.equal(full.split("\n").length, 4);

assert.equal(buildCvShareText({ name: "דנה כהן", phone: "054-1234567" }), "דנה כהן\n054-1234567", "empty lines skipped");
assert.equal(buildCvShareText({}), "");

const long = buildCvShareText({ topAchievement: "א".repeat(300) });
assert.ok(long.length <= 140);
assert.ok(!/wa\.me/i.test(full), "only the customer's own data");
console.log("cv-share-text ok");
