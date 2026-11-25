import assert from "node:assert/strict";
import { SUBMISSION_GUIDES, guideFor, submissionGuideHtml } from "./submission-guides.ts";
import { buildBrandedDeliveryEmail } from "../lib/branded-case-emails.ts";
import { renderOrderPage, accessState } from "../lib/order-page.ts";

const FORBIDDEN = [/חוות דעת מקצועית/, /נגיש בשמכם/, /אנחנו מגישים/, /מבטיחים/, /הבטחה לביטול/, /ייעוץ משפטי מלא/, /בעייתי/, /לא חוקי/];

for (const [key, g] of Object.entries(SUBMISSION_GUIDES)) {
  assert.ok(g.title && g.where && g.proof, `${key}: title, where, proof`);
  assert.ok(g.steps.length >= 3, `${key}: at least 3 steps`);
  const all = [g.title, g.where, g.proof, ...g.steps, ...(g.attach ?? []), ...(g.deadlines ?? []), ...(g.after ?? [])].join(" ");
  for (const re of FORBIDDEN) assert.ok(!re.test(all), `${key}: must not say ${re}`);
  // Every deadline names where it comes from: a section of law, a regulation, or the document itself.
  for (const d of g.deadlines ?? []) assert.ok(/סעיף|תקנה|כתובים על הדוח|חוק הודעה לעובד|חשוב לדעת/.test(d), `${key}: deadline without source: ${d}`);
  if (g.deadlines?.some((d) => /סעיף|תקנה|חוק/.test(d))) assert.ok(g.sources.length > 0, `${key}: deadlines need a source link`);
}

// Verified numbers (sec. 229 CPA; reg. 4 small claims; sec. 14ג/14ה consumer law).
const driver = guideFor("driver_shield")!;
assert.ok(driver.deadlines!.some((d) => d.includes("30 יום") && d.includes("229")));
assert.ok(driver.deadlines!.some((d) => d.includes("90 יום") && d.includes("229(א)(2)")));
assert.ok(driver.steps.some((s) => s.includes("מפנ״א") || s.includes("משטרה")), "police ticket portal instructions");
assert.ok(guideFor("statement_of_defense")!.deadlines![0].includes("30 יום"));
assert.ok(guideFor("deal_cancellation")!.deadlines!.some((d) => d.includes("5%") && d.includes("100 ₪")));

// Every delivered document type has a guide (right_timing is not something you file).
for (const t of ["goready", "employer_claim", "driver_shield", "small_claim_filing", "statement_of_defense", "before_sign", "worsened_terms", "deposit_recovery", "deal_cancellation", "contract_generation", "cv_polish", "cv_executive", "cv_custom", "cv_custom_bilingual"]) {
  assert.ok(guideFor(t), `guide for ${t}`);
}
assert.equal(guideFor("right_timing"), null);

// Shown in the "ready" email and in the personal order page.
const mail = buildBrandedDeliveryEmail({ clientName: "ישראל", caseId: "abcdef123456", serviceType: "driver_shield", viewUrl: "https://x" });
assert.ok(mail.html.includes("איך ולאן מגישים") && mail.html.includes("מפנ״א"), "ready email carries the guide");
const html = submissionGuideHtml(driver);
const page = renderOrderPage({ orderNo: "AS-1", serviceName: "מגן הנהג", statusLabel: "הופק", createdAt: "2026-10-01T00:00:00Z", access: accessState("2026-10-02T00:00:00Z", Date.parse("2026-10-03T00:00:00Z")), documentUrl: "/x", footer: "", guideHtml: html });
assert.ok(page.includes("איך ולאן מגישים"), "order page shows the guide after delivery");
const notYet = renderOrderPage({ orderNo: "AS-1", serviceName: "x", statusLabel: "x", createdAt: "2026-10-01T00:00:00Z", access: accessState(null), documentUrl: null, footer: "", guideHtml: html });
assert.ok(!notYet.includes("איך ולאן מגישים"), "not before delivery");
console.log("submission guides ok");
