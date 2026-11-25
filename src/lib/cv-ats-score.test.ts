import assert from "node:assert/strict";
import { computeCvAtsScore, domainForTrack, CV_ATS_COPY } from "./cv-ats-score.ts";

const empty = computeCvAtsScore("   ", {});
assert.equal(empty.score, 0);
assert.equal(empty.indicators.length, 5);
assert.ok(empty.indicators.every((i) => !i.ok && i.points === 0));

const cv = `ישראל ישראלי · israel@example.com · 050-1234567
ניסיון תעסוקתי
2021–2024 סוכן שטח, חברת מזון. ${"פתיחת לקוחות חדשים וניהול קו חלוקה. ".repeat(25)}
- הגדלתי מכירות ב-20% בטריטוריה
- פתחתי 35 לקוחות חדשים
- ניהול קשרי לקוחות לאורך זמן
2018–2021 נציג מכירות, יעדי מכירות ועמידה ביעדים, CRM, משא ומתן.
השכלה
2017 תואר ראשון בכלכלה
כישורים
Excel, CRM, רישיון נהיגה B`;
const r = computeCvAtsScore(cv, { domain: "field-sales" });
assert.equal(r.indicators.length, 5);
assert.deepEqual(r.indicators.map((i) => i.id), ["keywords", "sections", "contact", "measurable", "length"]);
assert.ok(Number.isInteger(r.score) && r.score > 40 && r.score <= 100, `score ${r.score}`);
assert.equal(r.score, r.indicators.reduce((s, i) => s + i.points, 0));
for (const i of r.indicators) assert.ok(i.points >= 0 && i.points <= i.max);
assert.equal(r.indicators.find((i) => i.id === "contact")?.points, 15);
assert.equal(r.indicators.find((i) => i.id === "sections")?.ok, true);
assert.ok(r.indicators.find((i) => i.id === "keywords")!.detail.includes("חסרות"));

// achievementsText overrides the whole text for the measurable indicator.
const withNums = computeCvAtsScore(cv, { achievementsText: "הגדלתי מכירות ב-20%\nסגרתי 12 עסקאות" });
assert.equal(withNums.indicators.find((i) => i.id === "measurable")?.points, 20);
const noNums = computeCvAtsScore(cv, { achievementsText: "ניהלתי לקוחות\nעבדתי בשטח" });
assert.equal(noNums.indicators.find((i) => i.id === "measurable")?.points, 0);

// Invalid domain falls back to field-sales.
assert.equal(computeCvAtsScore(cv, { domain: "nope" }).domain, "field-sales");

assert.equal(domainForTrack("field_agent"), "field-sales");
assert.equal(domainForTrack("executive"), "executive-sales");
assert.equal(domainForTrack("general", "hightech"), "hightech");
assert.equal(domainForTrack("general", "bogus"), "field-sales");
assert.equal(domainForTrack("general"), "field-sales");
assert.ok(CV_ATS_COPY.keywordsTitle);
console.log("cv-ats-score ok");
