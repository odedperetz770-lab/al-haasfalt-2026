import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";
import { extractRevisionToken, lookupRefundOrder, paypalActivityUrl, refundOrderBlockHtml } from "./refund-lookup.ts";
import { openRevisionWindow } from "./revision-window.ts";

/** Minimal D1 surface over node:sqlite (same shape as x4-stage10.test.ts). */
function fakeD1() {
  const sqlite = new DatabaseSync(":memory:");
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
      async all<T>() {
        return { results: sqlite.prepare(sql).all(...(args as any[])) as T[] };
      },
    };
    return stmt;
  };
  return { prepare, sqlite } as any;
}

function seed() {
  const db = fakeD1();
  db.sqlite.exec(`
    CREATE TABLE service_requests (id TEXT PRIMARY KEY, service_type TEXT, status TEXT, contact_name TEXT, contact_email TEXT,
      contact_phone TEXT, payload_json TEXT, order_no TEXT, created_at TEXT, updated_at TEXT);
    CREATE TABLE payments (id TEXT PRIMARY KEY, service_request_id TEXT, paypal_order_id TEXT, paypal_capture_id TEXT,
      status TEXT, amount TEXT, currency TEXT, created_at TEXT);
    CREATE TABLE lt_cases (id TEXT PRIMARY KEY, case_type TEXT, status TEXT, customer_email TEXT, order_no TEXT, created_at TEXT);
    CREATE TABLE lt_case_payments (id TEXT PRIMARY KEY, case_id TEXT, order_id TEXT, transaction_id TEXT, amount REAL,
      currency TEXT, status TEXT, payer_email TEXT, created_at TEXT);
    INSERT INTO service_requests VALUES ('sr-1','documents_article','COMPLETED','A','Buyer@Example.com','050','{}','AS-111111','2026-11-01T10:00:00Z','x');
    INSERT INTO service_requests VALUES ('sr-2','cv_polish','NEW','B','b@example.com','050','{}','AS-222222','2026-11-02T10:00:00Z','x');
    INSERT INTO service_requests VALUES ('sr-r','refund_request','NEW','A','buyer@example.com','050','{}','AS-333333','2026-11-03T10:00:00Z','x');
    INSERT INTO payments VALUES ('p-0','sr-1','ORD-OLD',NULL,'FAILED','5.00','ILS','2026-11-01T11:00:00Z');
    INSERT INTO payments VALUES ('p-1','sr-1','ORD-1','CAP9X12345','COMPLETED','5.00','ILS','2026-11-01T10:05:00Z');
    INSERT INTO lt_cases VALUES ('lt-1','small_claim','PAID','case@example.com','AS-444444','2026-11-04T10:00:00Z');
    INSERT INTO lt_case_payments VALUES ('lp-1','lt-1','ORD-LT','TX777888','5','ILS','COMPLETED','payer@example.com','2026-11-04T10:05:00Z');
  `);
  return db;
}

// a. Nothing given: unlinked, accepted as before stage 11.
{
  const db = seed();
  assert.deepEqual(await lookupRefundOrder(db, { email: "x@example.com" }), { kind: "unlinked" });
  assert.deepEqual(await lookupRefundOrder(db, { orderNo: "  ", revisionToken: "", email: "x@example.com" }), { kind: "unlinked" });
}

// b. Order number + matching email (case and spaces ignored), with the completed PayPal payment.
{
  const db = seed();
  const r = await lookupRefundOrder(db, { orderNo: " as-111111 ", email: " buyer@EXAMPLE.com " });
  assert.equal(r.kind, "matched");
  if (r.kind !== "matched") throw new Error();
  assert.equal(r.order.id, "sr-1");
  assert.equal(r.order.orderNo, "AS-111111");
  assert.equal(r.order.payment?.captureId, "CAP9X12345", "completed payment wins over a newer failed one");
  assert.equal(r.order.payment?.paypalOrderId, "ORD-1");
}

// c. Wrong email, unknown order, malformed order, a refund request's own number.
{
  const db = seed();
  assert.equal((await lookupRefundOrder(db, { orderNo: "AS-111111", email: "other@example.com" })).kind, "email_mismatch");
  assert.equal((await lookupRefundOrder(db, { orderNo: "AS-999999", email: "buyer@example.com" })).kind, "not_found");
  assert.equal((await lookupRefundOrder(db, { orderNo: "AS-12", email: "buyer@example.com" })).kind, "invalid");
  assert.equal((await lookupRefundOrder(db, { orderNo: "AS-333333", email: "buyer@example.com" })).kind, "not_found", "refund rows are not orders");
  assert.equal((await lookupRefundOrder(db, { orderNo: "AS-111111", email: "" })).kind, "invalid");
}

// d. An order with no payment row: matched, payment null.
{
  const db = seed();
  const r = await lookupRefundOrder(db, { orderNo: "AS-222222", email: "b@example.com" });
  assert.equal(r.kind, "matched");
  if (r.kind === "matched") assert.equal(r.order.payment, null);
}

// e. Legal-tech case: case email or PayPal payer email.
{
  const db = seed();
  const a = await lookupRefundOrder(db, { orderNo: "AS-444444", email: "case@example.com" });
  assert.equal(a.kind, "matched");
  if (a.kind === "matched") {
    assert.equal(a.order.source, "lt_case");
    assert.equal(a.order.payment?.captureId, "TX777888");
  }
  assert.equal((await lookupRefundOrder(db, { orderNo: "AS-444444", email: "PAYER@example.com" })).kind, "matched");
  assert.equal((await lookupRefundOrder(db, { orderNo: "AS-444444", email: "no@example.com" })).kind, "email_mismatch");
}

// f. revisionToken: raw, pasted link, expired window still identifies the order; bad / unknown token.
{
  const db = seed();
  const old = Date.parse("2026-10-01T09:00:00Z");
  const { token } = await openRevisionWindow(db, "sr-1", "delivery", old);
  for (const value of [token, `https://al-haasfalt.com/revise/${token}`, `https://al-haasfalt.com/documents/view/x/revise?token=${token.toUpperCase()}`]) {
    const r = await lookupRefundOrder(db, { revisionToken: value, email: "buyer@example.com" });
    assert.equal(r.kind, "matched", value);
  }
  assert.equal((await lookupRefundOrder(db, { revisionToken: token, email: "b@example.com" })).kind, "email_mismatch");
  assert.equal((await lookupRefundOrder(db, { revisionToken: "a".repeat(64), email: "buyer@example.com" })).kind, "not_found");
  assert.equal((await lookupRefundOrder(db, { revisionToken: "not-a-token", email: "buyer@example.com" })).kind, "invalid");
  // Order number wins when both are given.
  assert.equal((await lookupRefundOrder(db, { orderNo: "AS-222222", revisionToken: token, email: "b@example.com" })).kind, "matched");
  assert.equal(extractRevisionToken("a".repeat(65)), "", "65 hex is not a token");
}

// g. PayPal link: the capture when there is one, else the general activity page. No API.
{
  assert.equal(paypalActivityUrl({ paypalOrderId: "O", captureId: "CAP9X12345", amount: "5", currency: "ILS", status: "COMPLETED" }), "https://www.paypal.com/activity/payment/CAP9X12345");
  assert.equal(paypalActivityUrl(null), "https://www.paypal.com/myaccount/activities/");
  assert.equal(paypalActivityUrl({ paypalOrderId: "O", captureId: "bad id\"><x", amount: null, currency: null, status: null }), "https://www.paypal.com/myaccount/activities/");
}

// h. Oded's mail block: linked shows the order + PayPal link, unlinked says so; values escaped.
{
  const db = seed();
  const r = await lookupRefundOrder(db, { orderNo: "AS-111111", email: "buyer@example.com" });
  if (r.kind !== "matched") throw new Error("expected match");
  const linked = refundOrderBlockHtml(r.order);
  assert.ok(linked.includes("AS-111111"));
  assert.ok(linked.includes("https://www.paypal.com/activity/payment/CAP9X12345"));
  assert.ok(!linked.includes("לא מקושרת להזמנה"));
  const unlinked = refundOrderBlockHtml(null);
  assert.ok(unlinked.includes("לא מקושרת להזמנה"));
  assert.ok(unlinked.includes("https://www.paypal.com/myaccount/activities/"));
  const evil = refundOrderBlockHtml({ ...r.order, status: "<script>" });
  assert.ok(!evil.includes("<script>"));
}

// i. Source checks: the handler refuses before saving, never calls PayPal; the form sends the token.
{
  const worker = readFileSync(new URL("../worker.ts", import.meta.url), "utf8");
  const start = worker.indexOf("async function handleSubmitRefundRequest");
  const end = worker.indexOf("async function handleSubmitHomeLead");
  const handler = worker.slice(start, end);
  const gate = handler.indexOf("lookupRefundOrder(");
  assert.ok(gate > 0, "lookup is wired");
  assert.ok(gate < handler.indexOf("createServiceRequest("), "lookup before the service request");
  assert.ok(gate < handler.indexOf("INSERT INTO refund_requests"), "lookup before the refund row");
  assert.ok(!/paypalFetch|getPayPalAccessToken|\/v2\/payments|refund\(/i.test(handler), "no PayPal API call in the handler");
  const page = readFileSync(new URL("../pages/refund-request.astro", import.meta.url), "utf8");
  assert.ok(page.includes('id="revisionToken"') && page.includes("revisionToken:"), "form sends revisionToken");
}

console.log("x4-stage11: ok");
