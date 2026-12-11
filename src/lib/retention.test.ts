import assert from "node:assert/strict";
import { purgeReason, isPastMaxRetention, DELIVERED_RETENTION_DAYS, UNPAID_RETENTION_DAYS, MAX_FORM_RETENTION_DAYS, PENDING_APPROVAL, type RetentionCandidate } from "./retention.ts";

const now = Date.parse("2026-10-01T00:00:00Z");
const daysAgo = (d: number) => new Date(now - d * 86400000).toISOString();
const ALL_ON = { fullQueueScan: true, purgeDeliveredAwaitingClient: true, purgeDocImages: true, clearUnpaidContact: true, purgeRevisionMessages: true, earlyDeletionTool: true };

// Every widening switch is off until Oded approves.
assert.ok(Object.values(PENDING_APPROVAL).every((v) => v === false), "no widening switch is on");
assert.equal(Object.keys(PENDING_APPROVAL).length, 6);

// Base cases (unchanged meaning).
assert.equal(purgeReason({ id: "a", status: "COMPLETED", updated_at: daysAgo(95), delivered_at: daysAgo(DELIVERED_RETENTION_DAYS + 5) }, now), "delivered");
assert.equal(purgeReason({ id: "b", status: "COMPLETED", updated_at: daysAgo(10), delivered_at: daysAgo(30) }, now), null, "recent delivery kept");
assert.equal(purgeReason({ id: "c", status: "AWAITING_PAYMENT", updated_at: daysAgo(UNPAID_RETENTION_DAYS + 1) }, now), "unpaid");
assert.equal(purgeReason({ id: "d", status: "PAID", updated_at: daysAgo(400) }, now), null, "paid, not delivered: never purged automatically");
assert.equal(purgeReason({ id: "e", status: "COMPLETED", updated_at: daysAgo(400), payload_json: '{"purgedAt":"x"}' }, now), null, "already purged");

// Revision: delivered_at keeps the FIRST delivery (COALESCE); the new version restarts the clock.
assert.equal(purgeReason({ id: "r1", status: "IN_PROGRESS", updated_at: daysAgo(5), delivered_at: daysAgo(200) }, now, ALL_ON), null, "revision in progress is never purged");
assert.equal(purgeReason({ id: "r2", status: "COMPLETED", updated_at: daysAgo(5), delivered_at: daysAgo(200) }, now, ALL_ON), null, "revised version delivered 5 days ago is kept");
assert.equal(purgeReason({ id: "r3", status: "COMPLETED", updated_at: daysAgo(91), delivered_at: daysAgo(200) }, now), "delivered", "90 days after the revised version");
// Partial delivery (cv_polish sets delivered_at only when both files exist) and pending AI jobs.
assert.equal(purgeReason({ id: "p1", status: "PAID", updated_at: daysAgo(300) }, now, ALL_ON), null, "partial delivery stays PAID: kept");
assert.equal(purgeReason({ id: "j1", status: "COMPLETED", updated_at: daysAgo(300), delivered_at: daysAgo(300), payload_json: '{"aiJob":{"kind":"cv"}}' }, now, ALL_ON), null, "pending AI job: kept");
// Unpaid status but delivered once: never "unpaid".
assert.equal(purgeReason({ id: "h", status: "AWAITING_PAYMENT", updated_at: daysAgo(400), delivered_at: daysAgo(20) }, now, ALL_ON), null);
// WAITING_FOR_CLIENT: only behind its switch.
const waiting: RetentionCandidate = { id: "w", status: "WAITING_FOR_CLIENT", updated_at: daysAgo(95), delivered_at: daysAgo(95) };
assert.equal(purgeReason(waiting, now), null, "switch off: kept, as in the base");
assert.equal(purgeReason(waiting, now, ALL_ON), "delivered", "switch on: purged");

// With every switch off, the new rule never purges a case the base rule (before 19.11.2026) kept.
function baseRule(row: RetentionCandidate, nowMs: number): "delivered" | "unpaid" | null {
  if ((row.payload_json ?? "").includes('"purgedAt"')) return null;
  const day = 24 * 60 * 60 * 1000;
  const since = Date.parse(row.delivered_at || row.updated_at);
  if (!Number.isFinite(since)) return null;
  if (["COMPLETED", "CLOSED", "DELIVERED"].includes(row.status) && nowMs - since > DELIVERED_RETENTION_DAYS * day) return "delivered";
  if (["NEW", "AWAITING_PAYMENT", "WAITING_MANAGER_APPROVAL"].includes(row.status) && nowMs - Date.parse(row.updated_at) > UNPAID_RETENTION_DAYS * day) return "unpaid";
  return null;
}
const statuses = ["NEW", "AWAITING_PAYMENT", "WAITING_MANAGER_APPROVAL", "PAID", "IN_PROGRESS", "IN_REVIEW", "WAITING_FOR_CLIENT", "COMPLETED", "CLOSED", "DELIVERED"];
const ages = [null, 1, 29, 31, 60, 89, 91, 120, 400];
let compared = 0;
for (const status of statuses) for (const u of ages) for (const d of ages) for (const payload of ["{}", '{"aiJob":{}}']) {
  if (u === null) continue;
  const row = { id: "x", status, updated_at: daysAgo(u), delivered_at: d === null ? null : daysAgo(d), payload_json: payload };
  const mine = purgeReason(row, now);
  if (mine) assert.equal(baseRule(row, now), mine, `widened deletion: ${JSON.stringify(row)}`);
  compared++;
}
assert.ok(compared > 1000);

// 12-month (365d) retention with keep_requested exception (Oded 11.12.2026).
assert.equal(isPastMaxRetention({ updated_at: daysAgo(MAX_FORM_RETENTION_DAYS + 1) }, now), true, "366-day-old record is due for deletion");
assert.equal(isPastMaxRetention({ updated_at: daysAgo(MAX_FORM_RETENTION_DAYS + 1), keep_requested: true }, now), false, "keep_requested=true is preserved");
assert.equal(isPastMaxRetention({ updated_at: daysAgo(MAX_FORM_RETENTION_DAYS + 1), payload_json: '{"keep_requested":true}' }, now), false, "payload keep_requested=true is preserved");
assert.equal(purgeReason({ id: "k1", status: "COMPLETED", updated_at: daysAgo(400), delivered_at: daysAgo(400), keep_requested: true }, now), null, "keep_requested skips delivered purge too");

console.log("retention ok");
