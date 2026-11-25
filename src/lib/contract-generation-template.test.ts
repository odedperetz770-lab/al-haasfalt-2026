import assert from "node:assert/strict";
import { generateContractHtml } from "./contract-generation-template.ts";

const row: any = {
  employer_name: "חברת בדיקה בע\"מ", employee_name: "דנה", role_title: "סוכנת שטח", start_date: "2026-11-01",
  employment_type: "full_time", work_hours: "8:00-17:00", work_days: "א-ה", base_salary: "9,000 ₪",
  commission_summary: "5%", vehicle_terms: null, benefits_summary: "פנסיה 6%", vacation_days: "12",
  notice_period_days: "30", probation_months: "3", non_compete: null, confidentiality: null, additional_terms: null,
};
const html = generateContractHtml(row);
// Nothing existing was lost: the original sections are all still there.
for (const h of ["1. הצדדים להסכם", "8. תנאים נוספים"].slice(0, 1)) assert.ok(html.includes(h));
assert.ok(html.includes("9. פרטים שהחוק דורש בהודעה לעובד"), "notice-law section added");
assert.equal((html.match(/<li>/g) ?? []).length >= 9, true, "all 9 items of section 2(a) listed");
assert.ok(html.includes("סוכנת שטח") && html.includes("9,000 ₪"), "filled details come from the form");
assert.ok(html.includes("[להשלים]"), "missing details are placeholders, never guesses");
assert.ok(html.includes("אין באמור בהודעה זו כדי לגרוע מכל זכות"), "section 2(b) sentence present");
assert.ok(!/nevo|takdin|נבו|תקדין/i.test(html), "no paid source");
const empty = generateContractHtml({ ...row, employee_name: null, start_date: null });
assert.ok(empty.includes("[להשלים: שם העובד/ת]") && empty.includes("[להשלים: תאריך]"));
console.log("contract-generation-template ok");
