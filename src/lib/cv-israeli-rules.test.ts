import assert from "node:assert/strict";
import { cityOnly, isProtectedDetail, scrubIsraeliCv, scrubLines } from "./cv-israeli-rules.ts";
import type { CvData } from "./cv-model.ts";

// Details an Israeli CV leaves out.
for (const line of [
  "תאריך לידה: 12.4.1988",
  "גיל: 37",
  "נשוי + 3 ילדים",
  "מצב משפחתי: רווקה",
  "ת.ז. 123456789",
  "פרופיל 97",
  "שירות צבאי: לא שירתי",
  "פטור משירות צבאי",
  "ממליצים יינתנו לפי בקשה",
  "ציפיות שכר: 18,000 ₪",
  "ללא עבר פלילי",
  "Married, 2 children",
  "References available upon request",
]) assert.ok(isProtectedDetail(line), `protected: ${line}`);

// Ordinary CV lines stay.
for (const line of [
  "הגדלתי את המכירות ב-18% בשנה",
  "ניהול 35 לקוחות בטריטוריית הצפון",
  "2015-2018 שירות צבאי, חיל השריון, מפקד טנק",
  "Led a team of 4 sales reps",
  "בן הזוג העסקי של החברה",
  "ניהלתי 12 נציגים",
]) assert.ok(!isProtectedDetail(line), `kept: ${line}`);

assert.equal(cityOnly("רחוב הרצל 24, חולון"), "חולון");
assert.equal(cityOnly("חולון"), "חולון");
assert.equal(cityOnly("Herzliya"), "Herzliya");

const cv: CvData = {
  lang: "he",
  basics: { name: "דנה כהן", label: "סוכנת שטח", location: "רחוב הרצל 24, חולון", summary: "סוכנת שטח עם 8 שנות ניסיון. נשואה + 2 ילדים. מתמחה בפתיחת לקוחות." },
  work: [{ name: "חברת מזון", position: "סוכנת", startDate: "2021", highlights: ["פתחתי 35 לקוחות חדשים", "גיל 37"] }],
  education: [],
  skills: ["CRM", "ת.ז. 123456789"],
  extras: ["רישיון נהיגה B", "מצב משפחתי: נשואה"],
  service: "חיל המודיעין, פרופיל 97",
};
const { cv: clean, removed } = scrubIsraeliCv(cv);
assert.equal(clean.basics.location, "חולון");
assert.ok(!clean.basics.summary.includes("נשואה") && clean.basics.summary.includes("8 שנות ניסיון"), clean.basics.summary);
assert.deepEqual(clean.work[0].highlights, ["פתחתי 35 לקוחות חדשים"]);
assert.deepEqual(clean.skills, ["CRM"]);
assert.deepEqual(clean.extras, ["רישיון נהיגה B"]);
assert.equal(clean.service, "חיל המודיעין");
assert.ok(removed.length >= 5);

assert.equal(scrubIsraeliCv({ ...cv, service: "לא שירתתי" }).cv.service, "", "no 'did not serve' line");
assert.equal(scrubIsraeliCv({ ...cv, lang: "en", photo: "data:image/png;base64,AA" }).cv.photo, undefined, "no photo in English");
assert.equal(scrubIsraeliCv({ ...cv, photo: "data:image/png;base64,AA" }).cv.photo, "data:image/png;base64,AA", "Hebrew keeps a photo the customer chose");
assert.deepEqual(scrubLines(["הובלתי צוות של 4", "רווק"]), ["הובלתי צוות של 4"]);
console.log("cv-israeli-rules ok");
