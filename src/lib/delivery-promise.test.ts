import assert from "node:assert/strict";
import { deliveryPromise, deliveryTime } from "./delivery-promise.ts";
import { buildBrandedCaseEmail } from "./branded-case-emails.ts";
import { QUICK_APPROVABLE_TYPES } from "./quick-approve.ts";

const monday = new Date("2026-12-28T15:00:00Z");
const shabbat = new Date("2027-01-02T10:00:00Z");

assert.equal(deliveryTime("right_timing", monday), "הדוח יישלח אליך למייל תוך כמה דקות.");
assert.ok(deliveryPromise("right_timing", monday)!.includes("אין צורך להישאר בעמוד"));
assert.ok(!/שעתיים|כמה דקות/.test(deliveryTime("right_timing", shabbat)!), "nothing is written on Shabbat, so no minutes or hours");
assert.ok(deliveryTime("cv_custom", monday)!.includes("לאישור"));
// A document that Oded approves first never gets an hour.
for (const t of QUICK_APPROVABLE_TYPES) assert.equal(deliveryPromise(t, monday), null, t);
assert.equal(deliveryPromise("toString", monday), null);

const mail = (serviceType: string) => buildBrandedCaseEmail({ clientName: "דנה", caseId: "x", serviceType });
assert.ok(mail("right_timing").html.includes("הדוח יישלח אליך למייל"));
assert.ok(mail("right_timing").html.includes("אזור האישי"), "where to look when the mail is not found");
assert.ok(mail("cv_polish").text.includes("קורות החיים יישלחו אליך למייל"));
assert.ok(!mail("goready").html.includes("שעתיים"));
console.log("delivery-promise tests passed");
