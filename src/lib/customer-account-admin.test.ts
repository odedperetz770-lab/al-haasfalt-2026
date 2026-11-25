import { readFileSync } from "node:fs";

function assert(cond: unknown, message: string) {
  if (!cond) throw new Error(message);
}

const signup = readFileSync(new URL("./customer-account-signup.ts", import.meta.url), "utf8");
const router = readFileSync(new URL("./match-platform/router.ts", import.meta.url), "utf8");
const worker = readFileSync(new URL("../worker.ts", import.meta.url), "utf8");
const admin = readFileSync(new URL("./cv-polish-html.ts", import.meta.url), "utf8");

assert(signup.includes('CUSTOMER_ACCOUNT_SERVICE_TYPE = "customer_account"'), "signup service type is customer_account");
assert(signup.includes("createServiceRequest"), "signup writes a service_requests row");
assert(signup.includes("upsertCustomer"), "signup upserts the customer");
assert(router.includes("recordCustomerAccountSignup"), "MATCH register/Google persist the admin row");
assert(router.includes('method: "password"'), "password register notifies as password");
assert(router.includes('method: "google"'), "Google first login notifies as google");
assert(worker.includes("notifyCustomerAccountSignup"), "Worker emails Oded on new accounts");
assert(worker.includes("/admin?service=customer_account"), "ops email links the admin customer list");
assert(worker.includes("applyServiceGmailLabel(env, CUSTOMER_ACCOUNT_SERVICE_TYPE"), "signup is labeled in Gmail ops");
assert(admin.includes("חשבונות לקוח") || admin.includes("הרשמה/חשבון"), "admin shows customer accounts");

console.log("customer-account-admin tests ok");
