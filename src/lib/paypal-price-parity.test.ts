/**
 * Layer 3 audit: end-to-end server-side PayPal price-parity & capture verification
 * against the real Worker fetch handler (`src/worker.ts`) with mocked PayPal API + in-memory D1.
 * Never prints secrets and never calls live PayPal or sends real emails.
 */
import assert from "node:assert/strict";
import { register } from "node:module";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { DatabaseSync } from "node:sqlite";
import { PRICES } from "../config/prices.ts";
import { DEFAULT_SERVICE_PRICES } from "./service-prices.ts";
import { PRICE_LIST_VERSION } from "./checkout-pricing.ts";
import { DOC_SERVICE_TYPE } from "./documents-agreements.ts";

// Helper hook only for google-operations/*.ts files that use TS constructor parameter properties.
const root = process.cwd();
const esbuildUrl = pathToFileURL(join(root, "node_modules/esbuild/lib/main.js")).href;
const hookCode = `
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { transformSync } from ${JSON.stringify(esbuildUrl)};
export async function load(url, ctx, next) {
  if (url.includes("/src/lib/google-operations/") && url.endsWith(".ts")) {
    const code = readFileSync(fileURLToPath(url), "utf8");
    const out = transformSync(code, { loader: "ts", format: "esm" });
    return { format: "module", source: out.code, shortCircuit: true };
  }
  return next(url, ctx);
}
`;
register("data:text/javascript," + encodeURIComponent(hookCode));

const { default: worker } = await import("../worker.ts");

function createD1Fake() {
  const sqlite = new DatabaseSync(":memory:");
  sqlite.exec(`
    CREATE TABLE IF NOT EXISTS service_requests (
      id TEXT PRIMARY KEY,
      service_type TEXT NOT NULL DEFAULT 'cv_polish',
      status TEXT NOT NULL DEFAULT 'NEW',
      contact_name TEXT NOT NULL,
      contact_email TEXT NOT NULL,
      contact_phone TEXT NOT NULL,
      payload_json TEXT NOT NULL,
      revision_count INTEGER NOT NULL DEFAULT 0,
      order_no TEXT,
      delivered_at TEXT,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS payments (
      id TEXT PRIMARY KEY,
      service_request_id TEXT,
      paypal_order_id TEXT NOT NULL UNIQUE,
      paypal_capture_id TEXT,
      status TEXT NOT NULL DEFAULT 'PENDING',
      amount TEXT NOT NULL,
      currency TEXT NOT NULL,
      item_name TEXT,
      verification_source TEXT NOT NULL,
      raw_event_json TEXT,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS secure_links (
      id TEXT PRIMARY KEY,
      token TEXT NOT NULL UNIQUE,
      service_request_id TEXT NOT NULL,
      created_at TEXT NOT NULL,
      last_accessed_at TEXT
    );
    CREATE TABLE IF NOT EXISTS audit_logs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_email TEXT DEFAULT 'SYSTEM',
      action_type TEXT NOT NULL,
      entity_type TEXT NOT NULL,
      entity_id TEXT,
      description TEXT NOT NULL,
      ip_address TEXT,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP
    );
    CREATE TABLE IF NOT EXISTS database_access_grants (
      id TEXT PRIMARY KEY,
      token TEXT NOT NULL UNIQUE,
      region TEXT NOT NULL,
      category TEXT,
      paypal_order_id TEXT,
      created_at TEXT NOT NULL,
      expires_at TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS tax_documents (
      paypal_order_id TEXT PRIMARY KEY,
      provider TEXT NOT NULL,
      status TEXT NOT NULL,
      document_id TEXT,
      document_number TEXT,
      amount_ils REAL NOT NULL,
      customer_email TEXT,
      error TEXT,
      created_at TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS cv_files (
      id TEXT PRIMARY KEY,
      service_request_id TEXT NOT NULL,
      version_number INTEGER NOT NULL,
      uploaded_by TEXT NOT NULL,
      storage_key TEXT NOT NULL,
      original_filename TEXT NOT NULL,
      mime_type TEXT NOT NULL,
      file_size INTEGER NOT NULL,
      created_at TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS event_log (
      id TEXT PRIMARY KEY,
      request_id TEXT,
      customer_id TEXT,
      service_type TEXT,
      event_type TEXT NOT NULL,
      actor_type TEXT NOT NULL,
      actor_id TEXT,
      metadata_json TEXT,
      created_at TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS match_agent_profiles (
      id TEXT PRIMARY KEY,
      service_request_id TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'NEW'
    );
    CREATE TABLE IF NOT EXISTS right_timing_requests (
      id TEXT PRIMARY KEY,
      service_request_id TEXT NOT NULL,
      customer_full_name TEXT NOT NULL DEFAULT '',
      status TEXT NOT NULL DEFAULT 'AWAITING_PAYMENT'
    );
  `);

  const db: any = {
    sqlite,
    prepare(sql: string) {
      let args: unknown[] = [];
      const normalize = (q: string) => q.replace(/datetime\('now'\)/g, "datetime('now')");
      const stmt: any = {
        bind(...values: unknown[]) {
          args = values;
          return stmt;
        },
        async run() {
          const clean = normalize(sql).trim();
          // Multi-statement DDL (ensureTable helpers) vs prepared DML
          if (!args.length && /;\s*\S/.test(clean)) {
            sqlite.exec(clean);
            return { success: true };
          }
          sqlite.prepare(clean).run(...(args as any[]));
          return { success: true };
        },
        async first<T>() {
          return (sqlite.prepare(normalize(sql)).get(...(args as any[])) as T | undefined) ?? null;
        },
        async all<T>() {
          return { results: sqlite.prepare(normalize(sql)).all(...(args as any[])) as T[] };
        },
      };
      return stmt;
    },
  };
  return db;
}

interface RecordedPayPalOrder {
  orderId: string;
  url: string;
  body: {
    intent: string;
    purchase_units: Array<{
      description?: string;
      custom_id?: string;
      amount: { currency_code: string; value: string };
    }>;
  };
}

let orderSeq = 0;
const createdOrders = new Map<string, RecordedPayPalOrder>();
const orderOverrides = new Map<string, { status?: string; currency_code?: string; value?: string; custom_id?: string }>();

globalThis.fetch = (async (input: string | URL | Request, init?: RequestInit) => {
  const url = String(input);
  if (url === "https://api-m.sandbox.paypal.com/v1/oauth2/token") {
    return Response.json({ access_token: "mock-sandbox-token", expires_in: 3000 });
  }
  if (url === "https://api-m.sandbox.paypal.com/v2/checkout/orders" && (init?.method ?? "GET") === "POST") {
    const body = JSON.parse(String(init?.body ?? "{}"));
    const id = `MOCK-ORD-${++orderSeq}`;
    createdOrders.set(id, { orderId: id, url, body });
    return Response.json({
      id,
      links: [{ rel: "approve", href: `https://www.sandbox.paypal.com/checkoutnow?token=${id}` }],
    });
  }
  const lookup = url.match(/^https:\/\/api-m\.sandbox\.paypal\.com\/v2\/checkout\/orders\/([^/?]+)$/);
  if (lookup && (init?.method ?? "GET") === "GET") {
    const id = decodeURIComponent(lookup[1]);
    const rec = createdOrders.get(id);
    if (!rec) return new Response("not found", { status: 404 });
    const unit = rec.body.purchase_units[0];
    const ov = orderOverrides.get(id) ?? {};
    return Response.json({
      id,
      status: ov.status ?? "COMPLETED",
      purchase_units: [
        {
          custom_id: ov.custom_id ?? unit.custom_id,
          payments: {
            captures: [
              {
                id: `CAP-${id}`,
                amount: {
                  currency_code: ov.currency_code ?? unit.amount.currency_code,
                  value: ov.value ?? unit.amount.value,
                },
              },
            ],
          },
        },
      ],
      payer: { email_address: "buyer@example.com", name: { given_name: "ישראל", surname: "ישראלי" } },
    });
  }
  throw new Error(`Unexpected external fetch in PayPal price-parity test: ${url}`);
}) as typeof fetch;

const db = createD1Fake();
const env: any = {
  DB: db,
  PAYPAL_MODE: "sandbox",
  PAYPAL_CLIENT_ID: "mock-client-id-value",
  PAYPAL_SECRET: "mock-client-secret-value",
  LAUNCH_TEST_PRICE_ILS: "5", // must remain ignored because FLAT_PRICE_RETIRED = true
};

async function postJson(path: string, payload: unknown): Promise<{ status: number; json: any }> {
  const req = new Request(`http://127.0.0.1:8798${path}`, {
    method: "POST",
    headers: { "Content-Type": "application/json", "CF-Connecting-IP": "127.0.0.1" },
    body: JSON.stringify(payload),
  });
  const res = await worker.fetch(req, env);
  return { status: res.status, json: await res.json() };
}

function insertServiceRequest(id: string, serviceType: string, payloadObj: Record<string, unknown>): void {
  const now = new Date().toISOString();
  db.sqlite
    .prepare(
      `INSERT INTO service_requests (id, service_type, status, contact_name, contact_email, contact_phone, payload_json, revision_count, order_no, created_at, updated_at)
       VALUES (?, ?, 'NEW', 'לקוח בדיקה', 'buyer@example.com', '0501234567', ?, 0, ?, ?, ?)`,
    )
    .run(id, serviceType, JSON.stringify(payloadObj), `ORD-${id}`, now, now);
}

// 1. Public PayPal config check: matches sandbox, currency ILS, retired 5 ₪ testPrice, zero secret exposure
{
  const res = await worker.fetch(new Request("http://127.0.0.1:8798/api/paypal/config"), env);
  assert.equal(res.status, 200);
  const text = await res.text();
  assert.ok(!text.includes("mock-client-secret-value"), "public config must never expose PAYPAL_SECRET");
  const cfg = JSON.parse(text);
  assert.equal(cfg.mode, "sandbox");
  assert.equal(cfg.currency, "ILS");
  assert.equal(cfg.testPriceIls, null);
  assert.ok(Boolean(cfg.clientId));
}

// 2. Every catalog service in DEFAULT_SERVICE_PRICES: create-order sends exact PRICES[id] + ILS to PayPal
for (const item of DEFAULT_SERVICE_PRICES) {
  if (item.serviceId === "interview_prep") {
    const blocked = await postJson("/api/paypal/create-order", { serviceId: "interview_prep", selfHelpAck: true });
    assert.equal(blocked.status, 403, "interview_prep is disabled");
    continue;
  }
  const extra =
    item.serviceId === "database_access"
      ? { region: "center", category: "ceramics_sanitary" }
      : {};
  const { status, json } = await postJson("/api/paypal/create-order", {
    serviceId: item.serviceId,
    selfHelpAck: true,
    ackVersion: "v1",
    // Tampered client price fields that the server MUST ignore completely:
    amount: "1.00",
    price: 1,
    total: 1,
    quantity: 99,
    ...extra,
  });
  assert.equal(status, 200, `create-order HTTP 200 for ${item.serviceId}: ${JSON.stringify(json)}`);
  const sent = createdOrders.get(json.id);
  assert.ok(sent, `PayPal order created for ${item.serviceId}`);
  assert.equal(sent.body.intent, "CAPTURE");
  const unit = sent.body.purchase_units[0];
  const expected = PRICES[item.serviceId as keyof typeof PRICES];
  assert.equal(unit.amount.currency_code, "ILS", `${item.serviceId} currency must be ILS`);
  assert.equal(unit.amount.value, expected.toFixed(2), `${item.serviceId} server amount mismatch`);
  assert.equal(json.amount, expected.toFixed(2), `${item.serviceId} response amount mismatch`);
  assert.ok(unit.custom_id?.includes(`:${PRICE_LIST_VERSION}`), `${item.serviceId} custom_id carries price version`);
}

// 3. Document variants via linked service_requests: server overrides serviceId from stored payload_json
const docVariants: Array<{ reqId: string; payload: Record<string, unknown>; expectedIls: number }> = [
  { reqId: "req-lease", payload: { docKind: "lease" }, expectedIls: 35 },
  { reqId: "req-mou", payload: { docKind: "mou" }, expectedIls: 35 },
  { reqId: "req-nda", payload: { docKind: "nda" }, expectedIls: 35 },
  { reqId: "req-demand", payload: { docKind: "demand" }, expectedIls: 25 },
  { reqId: "req-hearing", payload: { docKind: "hearing" }, expectedIls: 25 },
  { reqId: "req-conditions", payload: { docKind: "conditions" }, expectedIls: 25 },
  { reqId: "req-termination", payload: { docKind: "termination" }, expectedIls: 25 },
  { reqId: "req-proofread", payload: { docKind: "proofread" }, expectedIls: 25 },
  { reqId: "req-art-s0", payload: { docKind: "article", values: { length: "short", withImage: "none" } }, expectedIls: 35 },
  { reqId: "req-art-s1", payload: { docKind: "article", values: { length: "short", withImage: "image" } }, expectedIls: 40 },
  { reqId: "req-art-m0", payload: { docKind: "article", values: { length: "medium", withImage: "none" } }, expectedIls: 40 },
  { reqId: "req-art-m1", payload: { docKind: "article", values: { length: "medium", withImage: "image" } }, expectedIls: 45 },
  { reqId: "req-art-l0", payload: { docKind: "article", values: { length: "long", withImage: "none" } }, expectedIls: 45 },
  { reqId: "req-art-l1", payload: { docKind: "article", values: { length: "long", withImage: "image" } }, expectedIls: 50 },
];

for (const v of docVariants) {
  insertServiceRequest(v.reqId, DOC_SERVICE_TYPE, v.payload);
  // Even if tampered client sends doc_document (25 ₪) + amount: "1.00", server charges exact product price
  const { status, json } = await postJson("/api/paypal/create-order", {
    serviceId: "doc_document",
    requestId: v.reqId,
    selfHelpAck: true,
    amount: "1.00",
    price: 1,
  });
  assert.equal(status, 200, `doc variant ${v.reqId} create-order failed: ${JSON.stringify(json)}`);
  const sent = createdOrders.get(json.id)!;
  assert.equal(sent.body.purchase_units[0].amount.currency_code, "ILS");
  assert.equal(sent.body.purchase_units[0].amount.value, v.expectedIls.toFixed(2), `${v.reqId} charged wrong amount`);
}

// 4. Rejects missing selfHelpAck
{
  const { status } = await postJson("/api/paypal/create-order", { serviceId: "small_claim_filing" });
  assert.equal(status, 400, "missing selfHelpAck must return 400");
}

// 5. Capture verification tests (confirm-capture)
{
  const reqId = "req-capture-sc";
  insertServiceRequest(reqId, "small_claim_filing", { claimAmount: 5000 });
  const createRes = await postJson("/api/paypal/create-order", {
    serviceId: "small_claim_filing",
    requestId: reqId,
    selfHelpAck: true,
  });
  assert.equal(createRes.status, 200);
  const orderId = createRes.json.id as string;

  // 5a. Status !== COMPLETED -> rejected, service request stays NEW
  orderOverrides.set(orderId, { status: "APPROVED", currency_code: "ILS", value: "49.00" });
  const rApproved = await postJson("/api/paypal/confirm-capture", { orderId, serviceRequestId: reqId });
  assert.equal(rApproved.json.verified, false, "APPROVED status must not verify");
  assert.equal(db.sqlite.prepare("SELECT status FROM service_requests WHERE id = ?").get(reqId).status, "NEW");

  // 5b. Wrong currency USD -> rejected (400), service request stays NEW
  orderOverrides.set(orderId, { status: "COMPLETED", currency_code: "USD", value: "49.00" });
  const rUsd = await postJson("/api/paypal/confirm-capture", { orderId, serviceRequestId: reqId });
  assert.equal(rUsd.status, 400);
  assert.equal(rUsd.json.verified, false, "USD capture must be rejected");
  assert.equal(db.sqlite.prepare("SELECT status FROM service_requests WHERE id = ?").get(reqId).status, "NEW");

  // 5c. Wrong paid amount 5.00 vs expected 49.00 -> rejected (400), service request stays NEW
  orderOverrides.set(orderId, { status: "COMPLETED", currency_code: "ILS", value: "5.00" });
  const rLow = await postJson("/api/paypal/confirm-capture", { orderId, serviceRequestId: reqId });
  assert.equal(rLow.status, 400);
  assert.equal(rLow.json.verified, false, "underpaid 5.00 ILS capture must be rejected");
  assert.equal(db.sqlite.prepare("SELECT status FROM service_requests WHERE id = ?").get(reqId).status, "NEW");

  // 5d. Exact match: COMPLETED + ILS + 49.00 -> verified & request activated to PAID
  orderOverrides.set(orderId, { status: "COMPLETED", currency_code: "ILS", value: "49.00" });
  const rOk = await postJson("/api/paypal/confirm-capture", { orderId, serviceRequestId: reqId });
  assert.equal(rOk.status, 200);
  assert.equal(rOk.json.verified, true, "exact match must verify");
  assert.equal(db.sqlite.prepare("SELECT status FROM service_requests WHERE id = ?").get(reqId).status, "PAID");
}

console.log(`paypal price-parity tests passed (${DEFAULT_SERVICE_PRICES.length} catalog services + ${docVariants.length} doc variants verified)`);
