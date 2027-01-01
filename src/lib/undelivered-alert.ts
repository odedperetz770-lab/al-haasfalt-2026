/**
 * Paid and still not delivered after ten minutes: Oded is told, once per order (Oded, 28.12.2026, for every service).
 * A document that waits for his own approval is not late: for those the alert is only about a draft that was not written.
 * Reads the orders and writes one row in its own table. It never touches an order, a payment or a customer.
 */
import { isQuickApprovable } from "./quick-approve.ts";

interface Db {
  prepare(sql: string): { bind(...v: unknown[]): { run(): Promise<unknown>; all<T>(): Promise<{ results: T[] }> } };
}
interface Late { id: string; service_type: string; status: string; paid_at: string; drafting: number }
const MINUTES = 10;

export async function alertUndelivered(db: Db, send: (mail: { subject: string; html: string }) => Promise<unknown>, nameOf: (serviceType: string) => string, now = new Date()): Promise<number> {
  await db.prepare(`CREATE TABLE IF NOT EXISTS undelivered_alerts (request_id TEXT PRIMARY KEY, told_at TEXT NOT NULL)`).bind().run();
  const ago = (min: number) => new Date(now.getTime() - min * 60_000).toISOString();
  const { results } = await db.prepare(
    `SELECT sr.id, sr.service_type, sr.status, MIN(p.created_at) AS paid_at, json_extract(sr.payload_json, '$.aiJob.kind') IS NOT NULL AS drafting
       FROM payments p JOIN service_requests sr ON sr.id = p.service_request_id
      WHERE p.status = 'COMPLETED' AND p.created_at BETWEEN ? AND ? AND sr.delivered_at IS NULL AND sr.status IN ('PAID', 'IN_PROGRESS')
        AND NOT EXISTS (SELECT 1 FROM undelivered_alerts a WHERE a.request_id = sr.id)
      GROUP BY sr.id LIMIT 10`,
  ).bind(ago(3 * 24 * 60), ago(MINUTES)).all<Late>();
  let told = 0;
  for (const o of results) {
    if (isQuickApprovable(o.service_type) && !o.drafting) continue;
    const minutes = Math.round((now.getTime() - Date.parse(o.paid_at)) / 60_000);
    await send({
      subject: `שולם ועוד לא נמסר: ${nameOf(o.service_type)}, ${minutes} דקות`,
      html: `<div dir="rtl" style="font-family:sans-serif"><p>התשלום התקבל לפני ${minutes} דקות, והלקוח עוד לא קיבל את ההזמנה.</p><p><a href="https://al-haasfalt.com/admin/requests/${o.id}">פתיחת ההזמנה</a></p><p>זו התראה אחת להזמנה. אם ההפקה תושלם מעצמה, אין צורך לעשות דבר.</p></div>`,
    });
    // Marked only after the mail left, so a mail server that is down does not lose the alert.
    await db.prepare(`INSERT OR IGNORE INTO undelivered_alerts (request_id, told_at) VALUES (?, ?)`).bind(o.id, now.toISOString()).run();
    told++;
  }
  return told;
}
