import { DatabaseSync } from "node:sqlite";
import { upsertPayment, findPaymentByOrderId } from "./payments-db.ts";
import { captureReplayState } from "./payment-verify.ts";

function assert(cond: unknown, message: string) {
  if (!cond) throw new Error(message);
}

/** Minimal D1 surface over node:sqlite - enough for payments-db.ts. */
function fakeD1() {
  const sqlite = new DatabaseSync(":memory:");
  sqlite.exec(`CREATE TABLE payments (
    id TEXT PRIMARY KEY, service_request_id TEXT, paypal_order_id TEXT NOT NULL UNIQUE, paypal_capture_id TEXT,
    status TEXT NOT NULL, amount TEXT NOT NULL, currency TEXT NOT NULL, item_name TEXT,
    verification_source TEXT NOT NULL, raw_event_json TEXT, created_at TEXT NOT NULL, updated_at TEXT NOT NULL)`);
  const prepare = (sql: string) => {
    let args: unknown[] = [];
    const stmt = {
      bind(...values: unknown[]) {
        args = values;
        return stmt;
      },
      async run() {
        sqlite.prepare(sql).run(...(args as any[]));
        return { success: true };
      },
      async first<T>() {
        return (sqlite.prepare(sql).get(...(args as any[])) as T) ?? null;
      },
    };
    return stmt;
  };
  return { prepare } as any;
}

const db = fakeD1();
const record = () => ({
  id: crypto.randomUUID(),
  service_request_id: null,
  paypal_order_id: "ORDER-1",
  paypal_capture_id: "CAP-1",
  status: "COMPLETED",
  amount: "30.00",
  currency: "ILS",
  item_name: "database_access",
});

// Webhook writes the COMPLETED row first, with no linked request.
await upsertPayment(db, record() as any, "webhook");
let row = await findPaymentByOrderId(db, "ORDER-1");
assert(captureReplayState(row, null) === "fresh", "webhook-first row is processed once by confirm-capture");

// Confirm-capture processes it and records that.
await upsertPayment(db, record() as any, "order_capture_confirm");
row = await findPaymentByOrderId(db, "ORDER-1");
assert(row?.verification_source === "order_capture_confirm", "confirm marks the webhook-first row as processed");
assert(captureReplayState(row, null) === "already_processed", "a replayed confirm does not re-run grants or emails");

// A later webhook redelivery does not undo that.
await upsertPayment(db, record() as any, "webhook");
row = await findPaymentByOrderId(db, "ORDER-1");
assert(row?.verification_source === "order_capture_confirm", "webhook redelivery keeps the processed marker");

console.log("payments-db: ok");
