import assert from "node:assert/strict";
import { isCustomerVisible, requestView, serviceName } from "./request-status.ts";

assert.equal(serviceName("cv_polish"), "קורות חיים לסוכני שטח");
assert.equal(serviceName("שפצור קורות חיים (cv-polish)"), "שפצור קורות חיים");

assert.deepEqual(requestView("cv_polish", "NEW"), { service: "קורות חיים לסוכני שטח", label: "התקבל — ממתין לבדיקה", tone: "amber", step: 1 });
assert.equal(requestView("goready", "AWAITING_PAYMENT").label, "ממתין לתשלום");
assert.equal(requestView("right_timing", "PAID").tone, "blue");
assert.equal(requestView("right_timing", "PAID", "2026-09-30").tone, "green");
assert.equal(requestView("goready", "COMPLETED").step, 3);
assert.equal(requestView("x", "WAITING_FOR_CLIENT").label, "ממתין לפרטים ממך");

assert.equal(isCustomerVisible("customer_account", "NEW"), false);
assert.equal(isCustomerVisible("screening_b2b", "SHOTEF_30_DEMAND"), false);
assert.equal(isCustomerVisible("cv_polish", "PAID"), true);

console.log("request-status: ok");
