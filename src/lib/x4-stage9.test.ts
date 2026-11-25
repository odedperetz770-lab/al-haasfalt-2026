import assert from "node:assert/strict";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { DatabaseSync } from "node:sqlite";
import { PRICES } from "../config/prices.ts";
import { DEFAULT_SERVICE_PRICES } from "./service-prices.ts";
import { fetchOrderDetails } from "./paypal.ts";
import { captureReplayState, paymentBypassAllowed, verifyCapturedPayment } from "./payment-verify.ts";
import { findPaymentByOrderId, upsertPayment } from "./payments-db.ts";

// a. Prices single source
// The 5 ₪ flat price is retired: every service has its own price (a doc_document letter is the payment fixture below).
const DOC_PRICE = PRICES.doc_document;
for (const s of DEFAULT_SERVICE_PRICES) {
  assert.equal(s.amountIls, (PRICES as Record<string, number>)[s.serviceId], `price of ${s.serviceId} comes from PRICES`);
}
const catalogIds = new Set(DEFAULT_SERVICE_PRICES.map((s) => s.serviceId));
for (const id of Object.keys(PRICES)) assert.ok(catalogIds.has(id), `PRICES has no extra id: ${id}`);
assert.doesNotMatch(readFileSync("src/lib/service-prices.ts", "utf8"), /amountIls:\s*\d/, "no price literal in service-prices.ts");

function walk(dir: string, out: string[] = []): string[] {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) walk(p, out);
    else if (p.endsWith(".astro")) out.push(p);
  }
  return out;
}
for (const f of [...walk("src/pages"), ...walk("src/components")]) {
  assert.doesNotMatch(readFileSync(f, "utf8"), /(?<![-\w])amount="\d+"/, `${f}: amount prop reads PRICES`);
}

// b. Mocked PayPal: nothing leaves the process.
interface FakeOrder {
  status?: number;
  body?: unknown;
}
const calls: string[] = [];
let nextOrder: FakeOrder = {};
const realFetch = globalThis.fetch;
globalThis.fetch = (async (input: any, init?: any) => {
  const url = String(typeof input === "string" ? input : input.url);
  calls.push(`${init?.method ?? "GET"} ${url}`);
  if (url === "https://api-m.paypal.com/v1/oauth2/token") {
    return new Response(JSON.stringify({ access_token: "tok", expires_in: 3000 }), { status: 200 });
  }
  if (url.startsWith("https://api-m.paypal.com/v2/checkout/orders/")) {
    return new Response(JSON.stringify(nextOrder.body ?? {}), { status: nextOrder.status ?? 200 });
  }
  throw new Error(`unexpected network call: ${url}`);
}) as typeof fetch;

const env = { PAYPAL_CLIENT_ID: "test-id", PAYPAL_SECRET: "test-secret", PAYPAL_MODE: "live" };
const orderBody = (status: string, value: string, customId: string) => ({
  id: "ORDER-A",
  status,
  purchase_units: [{ custom_id: customId, payments: { captures: [{ id: "CAP-A", amount: { currency_code: "ILS", value } }] } }],
});
async function lookup(status: string, value: string, customId: string) {
  nextOrder = { body: orderBody(status, value, customId) };
  return fetchOrderDetails(env, "ORDER-A");
}

try {
  const ok = await lookup("COMPLETED", `${DOC_PRICE}.00`, "doc_document:1");
  assert.deepEqual(
    verifyCapturedPayment({ order: ok, requestType: "doc_document", expectedAmountIls: DOC_PRICE }),
    { ok: true, paid: DOC_PRICE, expected: DOC_PRICE },
  );

  for (const status of ["APPROVED", "VOIDED"]) {
    const order = await lookup(status, `${DOC_PRICE}.00`, "doc_document:1");
    const verdict = verifyCapturedPayment({ order, requestType: "doc_document", expectedAmountIls: DOC_PRICE });
    assert.equal(verdict.ok, false);
    assert.equal(!verdict.ok && verdict.reason, "not_completed");
  }

  nextOrder = { status: 500, body: {} };
  await assert.rejects(() => fetchOrderDetails(env, "ORDER-A"), /order lookup failed: 500/);

  const cheap = await lookup("COMPLETED", "1.00", "doc_document:1");
  const wrongAmount = verifyCapturedPayment({ order: cheap, requestType: "doc_document", expectedAmountIls: DOC_PRICE });
  assert.equal(!wrongAmount.ok && wrongAmount.reason, "amount_mismatch");

  const other = await lookup("COMPLETED", `${DOC_PRICE}.00`, "cv_polish:1");
  const wrongService = verifyCapturedPayment({ order: other, requestType: "small_claim_filing", expectedAmountIls: DOC_PRICE });
  assert.equal(!wrongService.ok && wrongService.reason, "service_mismatch");

  assert.ok(calls.length > 0);
  for (const c of calls) assert.match(c, / https:\/\/api-m\.paypal\.com\/(v1\/oauth2\/token|v2\/checkout\/orders\/ORDER-A)$/);
} finally {
  globalThis.fetch = realFetch;
}

// Double release over a node:sqlite D1.
function fakeD1() {
  const sqlite = new DatabaseSync(":memory:");
  sqlite.exec(`CREATE TABLE payments (
    id TEXT PRIMARY KEY, service_request_id TEXT, paypal_order_id TEXT NOT NULL UNIQUE, paypal_capture_id TEXT,
    status TEXT NOT NULL, amount TEXT NOT NULL, currency TEXT NOT NULL, item_name TEXT,
    verification_source TEXT NOT NULL, raw_event_json TEXT, created_at TEXT NOT NULL, updated_at TEXT NOT NULL)`);
  sqlite.exec(`CREATE TABLE service_requests (id TEXT PRIMARY KEY, status TEXT NOT NULL, updated_at TEXT)`);
  const prepare = (sql: string) => {
    let args: unknown[] = [];
    const stmt = {
      bind(...values: unknown[]) {
        args = values;
        return stmt;
      },
      async run() {
        const r = sqlite.prepare(sql).run(...(args as any[]));
        return { success: true, meta: { changes: Number(r.changes) } };
      },
      async first<T>() {
        return (sqlite.prepare(sql).get(...(args as any[])) as T) ?? null;
      },
    };
    return stmt;
  };
  return { prepare, sqlite } as any;
}

const db = fakeD1();
db.sqlite.exec(`INSERT INTO service_requests (id, status) VALUES ('REQ-1', 'NEW'), ('REQ-2', 'NEW')`);
const claim = () =>
  db
    .prepare("UPDATE service_requests SET status = 'IN_PROGRESS', updated_at = ? WHERE id = ? AND status = 'PAID'")
    .bind(new Date().toISOString(), "REQ-1")
    .run();

let existing = await findPaymentByOrderId(db, "ORDER-A");
assert.equal(captureReplayState(existing, "REQ-1"), "fresh");
await upsertPayment(
  db,
  { id: "pay-1", service_request_id: "REQ-1", paypal_order_id: "ORDER-A", paypal_capture_id: "CAP-A", status: "COMPLETED", amount: `${DOC_PRICE}.00`, currency: "ILS", item_name: "doc_document" },
  "order_capture_confirm",
);
db.sqlite.exec(`UPDATE service_requests SET status = 'PAID' WHERE id = 'REQ-1'`);
assert.equal((await claim()).meta.changes, 1, "first release claims the request");

existing = await findPaymentByOrderId(db, "ORDER-A");
assert.equal(captureReplayState(existing, "REQ-1"), "already_processed");
assert.equal(captureReplayState(existing, "REQ-2"), "bound_to_other_request");
assert.equal((await claim()).meta.changes, 0, "second release changes nothing");

// c. Source checks on the worker
const worker = readFileSync("src/worker.ts", "utf8");
function body(name: string): string {
  const start = worker.indexOf(`async function ${name}(`);
  assert.ok(start >= 0, `${name} exists`);
  const end = worker.indexOf("\nasync function ", start + 10);
  return worker.slice(start, end < 0 ? undefined : end);
}
const confirm = body("handleConfirmPayPalCapture");
assert.ok(confirm.indexOf("verifyOrderForActivation(") >= 0);
assert.ok(confirm.indexOf("verifyOrderForActivation(") < confirm.indexOf("activatePaidServiceRequest("), "verify before activate");
assert.match(body("deliverDocument"), /UPDATE service_requests SET status = 'IN_PROGRESS'[^`"]*AND status = 'PAID'/);
assert.match(body("handleAdminLegalDemandApprove"), /\["PAID", "WAITING_FOR_CLIENT", "COMPLETED"\]\.includes\(serviceRequest\.status\)[\s\S]*אי אפשר לשגר לפני שהתשלום אומת\./);
const bypass = body("handlePaymentTestBypass");
assert.ok(bypass.indexOf("paymentBypassAllowed(") >= 0);
assert.ok(bypass.indexOf("paymentBypassAllowed(") < bypass.indexOf("activatePaidServiceRequest("), "bypass gate before activation");
assert.equal(worker.split('activatePaidServiceRequest(env, request, serviceRequestId, "free")').length - 1, 1);
assert.equal(paymentBypassAllowed("live"), false);
assert.equal(paymentBypassAllowed("unknown"), false);
assert.equal(paymentBypassAllowed("unconfigured"), false);
assert.equal(paymentBypassAllowed("sandbox"), true);

console.log("x4-stage9: ok");
