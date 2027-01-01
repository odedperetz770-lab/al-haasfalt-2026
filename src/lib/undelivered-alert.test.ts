import assert from "node:assert/strict";
import { DatabaseSync } from "node:sqlite";
import { alertUndelivered } from "./undelivered-alert.ts";

const sqlite = new DatabaseSync(":memory:");
sqlite.exec(`CREATE TABLE payments (id TEXT, service_request_id TEXT, status TEXT, created_at TEXT); CREATE TABLE service_requests (id TEXT, service_type TEXT, status TEXT, payload_json TEXT, delivered_at TEXT)`);
const db = { prepare: (sql: string) => ({ bind: (...v: any[]) => ({ run: async () => sqlite.prepare(sql).run(...v), all: async () => ({ results: sqlite.prepare(sql).all(...v) }) }) }) } as any;
const now = new Date("2027-01-04T10:00:00Z");
const order = (id: string, type: string, minutesAgo: number, o: { status?: string; delivered?: boolean; paid?: string; job?: boolean } = {}) => {
  sqlite.prepare(`INSERT INTO service_requests VALUES (?, ?, ?, ?, ?)`).run(id, type, o.status ?? "PAID", JSON.stringify(o.job ? { aiJob: { kind: "x" } } : {}), o.delivered ? now.toISOString() : null);
  sqlite.prepare(`INSERT INTO payments VALUES (?, ?, ?, ?)`).run(`p-${id}`, id, o.paid ?? "COMPLETED", new Date(now.getTime() - minutesAgo * 60_000).toISOString());
};
order("late", "right_timing", 12);
order("fresh", "right_timing", 4);
order("done", "right_timing", 40, { status: "COMPLETED", delivered: true });
order("unpaid", "cv_polish", 40, { paid: "PENDING" });
order("waits-for-oded", "small_claim_filing", 40);
order("draft-stuck", "small_claim_filing", 40, { job: true });
order("old", "right_timing", 10 * 24 * 60);

const mails: { subject: string; html: string }[] = [];
const run = () => alertUndelivered(db, async (m) => mails.push(m), (t) => `שירות ${t}`, now);
assert.equal(await run(), 2);
assert.ok(mails.some((m) => m.html.includes("/late")) && mails.some((m) => m.html.includes("/draft-stuck")));
assert.ok(mails[0].subject.includes("שולם ועוד לא נמסר"));
assert.equal(await run(), 0, "one alert per order");

sqlite.exec("DELETE FROM undelivered_alerts");
await assert.rejects(alertUndelivered(db, async () => { throw new Error("mail"); }, String, now));
assert.equal(await run(), 2, "a mail that did not leave is sent on the next run");
console.log("undelivered alert: ok");
