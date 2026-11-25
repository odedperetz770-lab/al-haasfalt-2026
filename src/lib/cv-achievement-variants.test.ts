import assert from "node:assert/strict";
import { buildAchievementPrompt, parseAchievementVariants, hebrewNumberWords, sampleAchievementVariants, ACHIEVEMENT_INPUT_MAX } from "./cv-achievement-variants.ts";

assert.equal(ACHIEVEMENT_INPUT_MAX, 600);
const p = buildAchievementPrompt({ text: "הגדלתי מכירות ב-20% באזור הצפון", role: "סוכן שטח" });
assert.ok(p.system.includes("אסור להמציא"), "no-invention rule in the prompt");
assert.ok(p.system.includes("[__]"));
assert.ok(p.system.includes("3 ניסוחים"));
assert.ok(p.user.includes("הגדלתי מכירות ב-20%") && p.user.includes("סוכן שטח"));

const input = "הגדלתי מכירות ב-20% באזור הצפון";
const ok = JSON.stringify({ variants: ["הגדלתי מכירות ב-20% באזור הצפון", "הגדלתי מכירות ב-20%, ל-[__] לקוחות", "הובלתי עלייה של 20% במכירות"] });
assert.equal(parseAchievementVariants(ok, input)?.length, 3);
assert.equal(parseAchievementVariants("```json\n" + ok + "\n```", input)?.length, 3, "fenced JSON");
const invented = JSON.stringify({ variants: ["הגדלתי מכירות ב-35%", "הגדלתי מכירות ב-20%", "הגדלתי מכירות ב-20%"] });
assert.equal(parseAchievementVariants(invented, input), null, "invented number rejected");
assert.equal(parseAchievementVariants(JSON.stringify({ variants: ["א", "ב"] }), input), null, "need 3");
assert.equal(parseAchievementVariants(JSON.stringify({ variants: ["א", "ב", ""] }), input), null, "empty");
assert.equal(parseAchievementVariants(JSON.stringify({ variants: ["א", "ב", "ג".repeat(301)] }), input), null, "too long");
assert.equal(parseAchievementVariants("not json", input), null);

// Number words are rejected unless the input has them
const wordCase = (v: string) => JSON.stringify({ variants: [v, "ב", "ג"] });
for (const bad of ["הגדלתי מכירות פי שניים", "סגרתי שלושה לקוחות", "ניהלתי מאות לקוחות", "גידלתי את הצוות בחצי", "וביצעתי עשרות פגישות", "בעשרה סניפים", "עבדתי כפול"]) {
  assert.equal(parseAchievementVariants(wordCase(bad), input), null, `number word rejected: ${bad}`);
}
assert.notEqual(parseAchievementVariants(wordCase("הגדלתי מכירות במהלך שנים, בשלוש שנים"), "סגרתי שלוש עסקאות"), null, "word present in input is allowed");
assert.notEqual(parseAchievementVariants(wordCase("הגדלתי מכירות בכל הלקוחות [__]"), input), null, "no number words is fine");
assert.deepEqual(hebrewNumberWords("הוא ביצע ולשלושה לקוחות פי שניים ואחדות"), ["שלושה", "שניים"], "prefixes, whole word only");
assert.ok(buildAchievementPrompt({ text: "הגדלתי מכירות באזור" }).system.includes("מספרים במילים"), "prompt forbids words for numbers");

const sample = sampleAchievementVariants(input);
assert.equal(sample.length, 3);
const allowed = new Set(input.match(/\d+/g));
for (const s of sample) {
  assert.ok(s.includes("הגדלתי מכירות"));
  for (const d of s.match(/\d+/g) ?? []) assert.ok(allowed.has(d), `invented digits in sample: ${d}`);
}
assert.deepEqual(sampleAchievementVariants(input), sample, "deterministic");
console.log("cv-achievement-variants ok");
