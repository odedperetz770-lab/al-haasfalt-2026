import assert from "node:assert/strict";
import { buildBrandedCaseEmail, buildBrandedDeliveryEmail } from "./branded-case-emails.ts";

const emails = [
  buildBrandedCaseEmail({ clientName: "ישראל ישראלי", caseId: "case-12345678", serviceType: "small_claim", orderUrl: "https://al-haasfalt.com/order/x" }).html,
  buildBrandedDeliveryEmail({ clientName: "ישראל ישראלי", caseId: "case-12345678", serviceType: "small_claim", viewUrl: "https://al-haasfalt.com/v/x" }).html,
];
for (const html of emails) {
  assert.ok(!/@al-haasfalt\.com/i.test(html), "no direct email address in customer emails");
  assert.ok(html.includes("https://al-haasfalt.com/contact/") && html.includes("לטופס יצירת הקשר"));
  assert.ok(!/#f4a236|#1a2a4a/i.test(html), "no gold or navy in customer emails");
  assert.ok(html.includes("#1F5FBF"));
}
console.log("branded-case-emails ok");
