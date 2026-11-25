import assert from "node:assert/strict";
import { toCvData, stripInventions, structurePrompt, tailorPrompt } from "./cv-custom-ai.ts";
import type { CvData } from "./cv-model.ts";

const original: CvData = {
  lang: "he",
  basics: { name: "דנה לוי", label: "סוכנת שטח", phone: "050-1234567", email: "dana@example.com", summary: "סוכנת שטח מאז 2020." },
  work: [{ name: "חברה א", position: "סוכנת שטח", startDate: "2020-01", highlights: ["פתיחת 30 לקוחות חדשים ב-2024", "עבודה ב-Excel"] }],
  education: [{ institution: "מכללה", studyType: "תואר ראשון", area: "כלכלה", endDate: "2017" }],
  skills: ["פתיחת לקוחות"],
  tools: ["Excel"],
};

assert.equal(toCvData(null, "he"), null);
assert.equal(toCvData({ foo: 1 }, "he"), null, "unusable reply is rejected");
const parsed = toCvData({ basics: { name: "דנה\u0000 לוי", summary: "x".repeat(2000) }, work: [{ name: "חברה א", position: "סוכנת", startDate: "2020-1", highlights: ["a", 5, "b"] }], skills: "not a list" }, "he")!;
assert.equal(parsed.basics.name, "דנה לוי", "control characters cleaned");
assert.equal(parsed.basics.summary.length, 900, "length is capped");
assert.equal(parsed.work[0].startDate, "", "bad dates are dropped");
assert.deepEqual(parsed.work[0].highlights, ["a", "b"], "non-strings are dropped");
assert.deepEqual(parsed.skills, []);

// The model invents a 2-million budget, SAP, a new employer, and changes the name — all undone.
const tailored: CvData = structuredClone(original);
tailored.basics.name = "Dana";
tailored.basics.summary = "סוכנת שטח מאז 2020. ניהלה תקציב של 2 מיליון ש״ח.";
tailored.work[0].highlights = ["פתיחת 30 לקוחות חדשים ב-2024", "עבודה ב-SAP ו-Excel", "גידול של 40% במכירות"];
tailored.work.push({ name: "חברה מומצאת", position: "מנהלת", startDate: "2015-01", highlights: [] });
tailored.tools = ["Excel", "SAP"];
const { cv, removed, issues } = stripInventions(original, tailored);
assert.equal(cv.basics.name, "דנה לוי", "contact details come from the original");
assert.equal(cv.work.length, 1, "invented employer removed");
assert.deepEqual(cv.work[0].highlights, ["פתיחת 30 לקוחות חדשים ב-2024"], "lines with invented facts removed, '2024' kept");
assert.deepEqual(cv.tools, ["Excel"]);
assert.equal(cv.basics.summary, "סוכנת שטח מאז 2020.");
assert.ok(removed.length >= 3);
assert.deepEqual(issues, [], "after stripping, nothing invented remains");

// Facts the customer wrote in their answers are allowed.
const withAnswers = stripInventions(original, tailored, "כן, עבדתי עם SAP שנתיים");
assert.ok(withAnswers.cv.tools!.includes("SAP"));

assert.ok(structurePrompt("קורות חיים").prompt.includes("אל תוסיף"));
assert.ok(tailorPrompt(original, "מודעה", "תשובה").prompt.includes("תשובה"));
console.log("cv-custom-ai ok");
