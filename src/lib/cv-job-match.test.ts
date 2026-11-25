import assert from "node:assert/strict";
import { formatCvDate, formatCvPhone, cvVersionName, type CvData } from "./cv-model.ts";
import { parseJobAd, matchCvToJob, checkNoInvention } from "./cv-job-match.ts";
import { renderCvHtml } from "./cv-templates.ts";
import { cvToDocx } from "./cv-docx.ts";

assert.equal(formatCvDate("2021-03", "he"), "03/2021");
assert.equal(formatCvDate("2021-03", "en"), "Mar 2021");
assert.equal(formatCvDate(undefined, "he"), "היום");
assert.equal(formatCvPhone("050-1234567", "en"), "+972 50 123 4567");
assert.equal(formatCvPhone("+972501234567", "he"), "050-1234567");
assert.equal(formatCvPhone("03-1234567", "en"), "+972 3 123 4567");

const cv: CvData = {
  lang: "he",
  basics: { name: "דנה לוי", label: "סוכנת שטח", phone: "050-1234567", email: "dana@example.com", summary: "סוכנת שטח עם 5 שנות ניסיון ופתיחת לקוחות חדשים." },
  work: [
    { name: "חברה א", position: "סוכנת שטח", startDate: "2020-01", highlights: ["פתיחת 30 לקוחות חדשים", "עמידה ביעד"] },
    { name: "חברה ב", position: "נציגת מכירות", startDate: "2018-01", endDate: "2019-12", highlights: ["עבודה ב-Salesforce מול 60 לקוחות"] },
  ],
  education: [{ institution: "מכללה", studyType: "תואר ראשון", area: "כלכלה", endDate: "2017" }],
  skills: ["פתיחת לקוחות חדשים"],
  tools: ["Excel"],
};

const job = parseJobAd(`מנהל/ת מכירות שטח
- ניסיון של 3 שנים לפחות במכירות שטח
- ניסיון בפתיחת לקוחות חדשים
- שליטה ב-Salesforce
- היכרות עם Power BI - יתרון`);
assert.equal(job.lang, "he");
assert.equal(job.yearsRequired, 3);
assert.equal(job.seniority, "manager");
assert.ok(job.keywords.includes("Salesforce") && job.keywords.includes("Power BI"));
assert.equal(job.requirements.find((r) => r.keywords.includes("Power BI"))?.level, "advantage");

const report = matchCvToJob(cv, job);
const by = Object.fromEntries(report.items.map((i) => [i.keyword, i.status]));
assert.equal(by["פתיחת לקוחות חדשים"], "prominent");
assert.equal(by["Salesforce"], "buried", "Salesforce exists but only in an older job");
assert.equal(by["Power BI"], "missing");
assert.ok(report.questions.some((q) => q.includes("Power BI")), "a missing tool becomes a question, not an invention");
assert.ok(report.score > 50 && report.score < 100);

// Rewording and reordering are fine; new facts are not.
const tailored: CvData = structuredClone(cv);
tailored.basics.summary = "סוכנת שטח עם 5 שנות ניסיון, מתמחה בפתיחת לקוחות חדשים ועבודה ב-Salesforce.";
assert.deepEqual(checkNoInvention(cv, tailored), []);
tailored.work[0].highlights.push("גידול של 40% במכירות");
tailored.tools = ["Excel", "Power BI"];
const issues = checkNoInvention(cv, tailored);
assert.ok(issues.some((i) => i.kind === "number" && i.value === "40%"), "invented number is caught");
assert.ok(issues.some((i) => i.kind === "tool" && i.value === "Power BI"), "invented tool is caught");
assert.deepEqual(checkNoInvention(cv, tailored, "עבדתי עם Power BI בחברה א. גידול של 40% במכירות").filter((i) => i.kind !== "employer"), [], "facts from the customer's own answers are allowed");
const extraJob: CvData = structuredClone(cv);
extraJob.work.unshift({ name: "חברה ג", position: "מנהלת", startDate: "2023-01", highlights: [] });
assert.ok(checkNoInvention(cv, extraJob).some((i) => i.kind === "employer"), "invented employer is caught");

assert.equal(cvVersionName({ ...cv, targetJob: { title: "מנהלת מכירות", company: "חברת X" } }), "קורות חיים — מנהלת מכירות, חברת X");
const html = renderCvHtml(cv, { template: "classic" });
assert.ok(html.includes('dir="rtl"') && html.includes("דנה לוי") && !html.includes("<table"));
const ats = renderCvHtml({ ...cv, lang: "en" }, { template: "classic", variant: "ats" });
assert.ok(ats.includes('dir="ltr"') && !ats.includes("<svg") && !ats.includes("<img"), "ATS: no icons, no photo");
const docx = await cvToDocx(cv);
assert.ok(docx.byteLength > 3000 && docx[0] === 0x50 && docx[1] === 0x4b, "docx is a zip");
console.log("cv-job-match ok");
