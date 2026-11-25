import assert from "node:assert/strict";
import { renderCvCustomReview, renderCvCustomDelivered, renderCvCustomWaiting } from "./cv-custom-views.ts";
import type { CvData } from "./cv-model.ts";

const before: CvData = { lang: "he", basics: { name: "דנה", label: "סוכנת שטח", summary: "תקציר ישן" }, work: [{ name: "חברה <א>", position: "סוכנת", startDate: "2020-01", highlights: ["שורה א", "שורה ב"] }], education: [], skills: ["Excel"] };
const after: CvData = structuredClone(before);
after.basics.summary = "תקציר חדש";
after.work[0].highlights = ["שורה ב", "שורה א בניסוח חדש"];
const html = renderCvCustomReview({ token: "a".repeat(64), orderNo: "AS-123456", jobTitle: "מנהלת", report: { score: 72, items: [{ keyword: "SAP", level: "advantage", status: "missing" }], yearsInCv: 6, yearsRequired: 3, questions: ["עבדת עם SAP?"] }, before, after, englishIncluded: true, removedCount: 1, revisionsLeft: 2 });
assert.ok(html.includes("72%") && html.includes("עבדת עם SAP?") && html.includes("AS-123456"));
assert.ok(html.includes("חברה &lt;א&gt;"), "customer text is escaped");
assert.ok(html.includes('class="chg">שורה א בניסוח חדש'), "changed lines are marked");
assert.ok(html.includes("נשארו 2"));
assert.ok(!renderCvCustomReview({ token: "a".repeat(64), orderNo: "X", jobTitle: "", report: { score: 1, items: [], yearsInCv: 0, yearsRequired: null, questions: [] }, before, after, englishIncluded: false, removedCount: 0, revisionsLeft: 0 }).includes('id="revise"'), "no correction button when none left");
const d = renderCvCustomDelivered({ orderNo: "AS-1", token: "b".repeat(64), files: [{ name: "cv-he.docx", label: "Word", hint: "" }], open: true, daysLeft: 30 });
assert.ok(d.includes(`/cv-custom/file/${"b".repeat(64)}/cv-he.docx`));
assert.ok(!renderCvCustomDelivered({ orderNo: "AS-1", token: "b".repeat(64), files: [{ name: "cv-he.docx", label: "Word", hint: "" }], open: false, daysLeft: 0 }).includes("/cv-custom/file/"), "no downloads after 30 days");
assert.ok(renderCvCustomWaiting("AS-1", "ממתין").includes("ממתין"));
console.log("cv-custom-views ok");
