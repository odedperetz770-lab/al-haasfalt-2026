import assert from "node:assert/strict";
import { accessState, documentPathFor, renderOrderPage } from "./order-page.ts";

const now = Date.parse("2026-10-01T12:00:00Z");
assert.equal(accessState(null, now).delivered, false);
const fresh = accessState("2026-09-26T12:00:00Z", now);
assert.ok(fresh.open && fresh.daysLeft === 25, "5 days after delivery: 25 days left");
assert.equal(accessState("2026-08-31T11:00:00Z", now).open, false, "closed after 30 days");
assert.equal(documentPathFor("driver_shield", "t"), "/driver-shield/letter/t");
assert.equal(documentPathFor("unknown", "t"), null);
const html = renderOrderPage({ orderNo: "AS-123456", serviceName: "מגן נהג", statusLabel: "נמסר", createdAt: "2026-09-20T00:00:00Z", access: fresh, documentUrl: "/driver-shield/letter/t", footer: "x" });
assert.ok(html.includes("?format=pdf") && html.includes("?format=docx") && html.includes("AS-123456"));
console.log("order-page ok");
