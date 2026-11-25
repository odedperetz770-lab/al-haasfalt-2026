import { buildContactCustomerEmail, buildContactAdminAlertEmail, getServiceGuidance, OPS_ALERT_RECIPIENTS, OPS_PAYMENT_RECIPIENTS, ODED_OPS_EMAIL, SHELLY_GMAIL, ASPHALT_SYSTEM_EMAIL } from "./email.ts";

function assert(cond: unknown, message: string) {
  if (!cond) throw new Error(message);
}

// 1. Check recipients (Oded's decision 18.11.2026: ops alerts to Oded only; payment/invoice
// to Oded and Shelly; no mailbox behind ASPHALT_SYSTEM_EMAIL, so it is on no list).
assert(OPS_ALERT_RECIPIENTS.length === 1 && OPS_ALERT_RECIPIENTS[0] === ODED_OPS_EMAIL, "ops alerts: Oded only");
assert(!OPS_ALERT_RECIPIENTS.includes(SHELLY_GMAIL), "Shelly gets payment notices only");
assert(OPS_PAYMENT_RECIPIENTS.length === 2 && OPS_PAYMENT_RECIPIENTS.includes(ODED_OPS_EMAIL) && OPS_PAYMENT_RECIPIENTS.includes(SHELLY_GMAIL), "payment: Oded and Shelly");
assert(!OPS_ALERT_RECIPIENTS.includes(ASPHALT_SYSTEM_EMAIL) && !OPS_PAYMENT_RECIPIENTS.includes(ASPHALT_SYSTEM_EMAIL), "no system mailbox on any list");

// 2. Test getServiceGuidance customization
const matchGuidance = getServiceGuidance("גיוס והשמת סוכני שטח (Smart MATCH)", "");
assert(matchGuidance.categoryBadge === "גיוס וטאלנט שטח", "MATCH guidance detected");
assert(matchGuidance.nextSteps.includes("מנהל הגיוס המסחרי"), "MATCH next steps specific");

const cvGuidance = getServiceGuidance("", "שדרוג קורות חיים לשטח");
assert(cvGuidance.categoryBadge === "פיתוח קריירה", "CV guidance detected");
assert(cvGuidance.nextSteps.includes("יעובדו אוטומטית") && cvGuidance.nextSteps.includes("מערכות הסינון"), "CV next steps specific, automation wording");

const consultGuidance = getServiceGuidance("ייעוץ מסחרי", "");
assert(consultGuidance.categoryBadge === "ייעוץ וניהול עסקי", "Consulting guidance detected");

// 3. Test customer email generation
const customerEmail = buildContactCustomerEmail({
  name: "ישראל ישראלי",
  email: "israel@example.com",
  phone: "0501234567",
  service: "גיוס והשמת סוכני שטח (Smart MATCH)",
  subject: "מחפשים סוכן לאזור צפון",
  message: "שלום, דרוש לנו סוכן שטח מנוסה בתחום חומרי הבניין.",
  requestId: "req-12345",
});

assert(customerEmail.subject.includes("קיבלנו את פנייתך"), "Subject contains acknowledgment");
assert(customerEmail.subject.includes("req-12345"), "Subject contains request ID");
assert(customerEmail.html.includes("https://al-haasfalt.com/email/logo.png"), "HTML includes logo");
assert(customerEmail.html.includes("ישראל ישראלי"), "HTML includes client name");
assert(!customerEmail.html.includes("wa.me"), "Customer HTML must not include direct WhatsApp URL");
assert(!customerEmail.html.includes("odedperetz770@gmail.com"), "Customer HTML must not expose personal Gmail");
assert(!customerEmail.html.includes("service" + "@al-haasfalt.com") && customerEmail.html.includes("/contact/"), "no customer-service email address; contact link instead (Oded 14.11)");
assert(customerEmail.html.includes("בברכה,") && customerEmail.html.includes("צוות על האספלט"), "HTML includes respectful formal signature");
assert(customerEmail.html.includes("גיוס וטאלנט שטח"), "HTML includes personalized service category");

// 4. Test admin alert generation
const adminEmail = buildContactAdminAlertEmail({
  name: "ישראל ישראלי",
  email: "israel@example.com",
  phone: "050-1234567",
  service: "גיוס והשמת סוכני שטח (Smart MATCH)",
  subject: "מחפשים סוכן לאזור צפון",
  message: "שלום, דרוש לנו סוכן שטח מנוסה בתחום חומרי הבניין.",
  requestId: "req-12345",
});

assert(adminEmail.subject.includes("פנייה חדשה באתר"), "Admin subject has alert header");
assert(adminEmail.subject.includes("ישראל ישראלי"), "Admin subject has client name");
assert(adminEmail.html.includes("wa.me/972501234567"), "Admin HTML includes direct WhatsApp URL");
assert(adminEmail.html.includes("tel:0501234567"), "Admin HTML includes direct tel URL");
assert(adminEmail.html.includes("/admin/requests/req-12345"), "Admin HTML includes CRM URL");

console.log("email.test.ts: all tests passed successfully");

// Business line on every email, once.
import { withBusinessFooter, BUSINESS_ID } from "./ops-contacts.ts";
const once = withBusinessFooter("<html><body><p>שלום</p></body></html>");
assert(once.includes(`ע.מ ${BUSINESS_ID}`) && once.includes("אספלט שטח ואוטומציה"), "business footer added");
assert(withBusinessFooter(once) === once, "business footer added once");
const customer = withBusinessFooter("<p>x</p>", "someone@example.com");
assert(customer.includes("/refund-policy/") && customer.includes("/account/"), "customer emails link refund policy and personal area");
assert(!withBusinessFooter("<p>x</p>", "odedperetz770@gmail.com").includes("/refund-policy/"), "ops emails skip customer links");
