import assert from "node:assert/strict";
import { formToCvData, previewGaps } from "./cv-form-to-model.ts";
import { renderCvHtml } from "./cv-templates.ts";

const fields: Record<string, string> = {
  name: "דנה לוי",
  desiredRole: "סמנכ״לית מכירות",
  phone: "0521234567",
  email: "dana@example.com",
  cvCity: "מודיעין",
  standoutQualities: "מנהלת מכירות עם 15 שנה בשוק המזון.",
  annualRevenueManaged: "60 מיליון ₪",
  teamSizeManaged: "24 סוכנים",
  underratedAchievements: "גידול של 18% בשנתיים\nכניסה לרשת חדשה",
  langHebrew: "on",
  langHebrewLevel: "שפת אם",
  langEnglish: "",
  educationDegree: "תואר ראשון במנהל עסקים",
  educationInstitution: "המכללה למנהל",
  educationYears: "2008",
  salesDomain: "מזון, משקאות",
};
const get = (n: string) => fields[n] ?? "";
const cv = formToCvData(get, [
  { workplace: "חברת מזון", roleTitle: "מנהלת מכירות ארצית", company: "", fromYear: "2019", toYear: "היום", industry: "מזון", description: "אחריות על כל ערוצי המכירה", achievements: "גידול 18%\n- 12 לקוחות מפתח" },
  { workplace: "", roleTitle: "", company: "", fromYear: "", toYear: "", industry: "", description: "", achievements: "" },
], "executive");

assert.equal(cv.basics.name, "דנה לוי");
assert.equal(cv.work.length, 1, "empty rows are dropped");
assert.equal(cv.work[0].endDate, undefined, "'היום' = current role");
assert.deepEqual(cv.work[0].highlights, ["גידול 18%", "12 לקוחות מפתח"]);
assert.ok(cv.achievements!.includes("היקף כספי: 60 מיליון ₪"));
assert.ok(cv.achievements!.includes("גידול של 18% בשנתיים"));
assert.deepEqual(cv.languages, [{ language: "עברית", fluency: "שפת אם" }], "only languages that were ticked");
assert.equal(cv.education[0].endDate, "2008");
assert.deepEqual(cv.skills, ["מזון", "משקאות"]);
assert.deepEqual(previewGaps(cv), []);

// Nothing invented for an empty form.
const empty = formToCvData(() => "", [], "executive");
assert.equal(empty.basics.summary, "");
assert.equal(empty.achievements!.length, 0);
assert.deepEqual(previewGaps(empty), ["שם מלא", "התפקיד המבוקש", "משפט פתיחה עליכם", "לפחות מקום עבודה אחד"]);

// Every senior template renders the visitor's data, escaped.
for (const template of ["boardroom", "summit", "ledger"] as const) {
  const html = renderCvHtml({ ...cv, basics: { ...cv.basics, name: "דנה <b>לוי</b>" } }, { template });
  assert.ok(html.includes("דנה &lt;b&gt;לוי&lt;/b&gt;"), `${template} escapes`);
  assert.ok(html.includes("60 מיליון"), `${template} shows key numbers`);
  assert.ok(html.includes('dir="rtl"'), `${template} is RTL`);
}
console.log("cv-form-to-model ok");
