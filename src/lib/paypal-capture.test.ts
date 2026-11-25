import assert from "node:assert/strict";
import { capturePayPalOrder } from "./paypal.ts";

// Fake PayPal: token, capture (status set per test) and the order read-back.
let captureStatus = 201;
const calls: string[] = [];
globalThis.fetch = (async (input: string | URL | Request, init?: RequestInit) => {
  const url = String(input);
  calls.push(`${init?.method ?? "GET"} ${url.replace(/^https:\/\/[^/]+/, "")}`);
  if (url.endsWith("/v1/oauth2/token")) return Response.json({ access_token: "t", expires_in: 3000 });
  if (url.endsWith("/capture")) {
    assert.equal(new Headers(init?.headers).get("PayPal-Request-Id"), "capture-ORDER123", "idempotent capture key");
    return new Response("{}", { status: captureStatus });
  }
  return Response.json({
    id: "ORDER123",
    status: captureStatus === 201 || captureStatus === 422 ? "COMPLETED" : "APPROVED",
    purchase_units: [{ custom_id: "whatsapp_assistant:1", payments: { captures: [{ id: "CAP1", amount: { currency_code: "ILS", value: "5.00" } }] } }],
    payer: { email_address: "buyer@example.com", name: { given_name: "דנה", surname: "כהן" } },
  });
}) as typeof fetch;

const env = { PAYPAL_CLIENT_ID: "id", PAYPAL_SECRET: "secret" };

// A fresh capture returns the real order, read back from PayPal.
const order = await capturePayPalOrder(env, "ORDER123");
assert.equal(order.status, "COMPLETED");
assert.equal(order.amount?.value, "5.00");
assert.equal(order.captureId, "CAP1");
assert.equal(order.payerEmail, "buyer@example.com");
assert.ok(calls.some((c) => c.startsWith("POST") && c.endsWith("/v2/checkout/orders/ORDER123/capture")));

// Already captured (reload of the return page): 422 is not an error, the order is read back.
captureStatus = 422;
assert.equal((await capturePayPalOrder(env, "ORDER123")).status, "COMPLETED");

// PayPal failure: the caller must see it (it shows "not completed" and alerts ops).
captureStatus = 500;
await assert.rejects(() => capturePayPalOrder(env, "ORDER123"), /capture failed: 500/);

console.log("paypal capture tests passed");

// ---------- Webhook self-registration ----------
let hooks: Array<{ id: string; url: string }> = [{ id: "WH-OTHER", url: "https://example.com/hook" }];
let created: unknown = null;
globalThis.fetch = (async (input: string | URL | Request, init?: RequestInit) => {
  const url = String(input);
  if (url.endsWith("/v1/oauth2/token")) return Response.json({ access_token: "t", expires_in: 3000 });
  if (url.endsWith("/v1/notifications/webhooks") && (init?.method ?? "GET") === "GET") return Response.json({ webhooks: hooks });
  if (url.endsWith("/v1/notifications/webhooks") && init?.method === "POST") {
    created = JSON.parse(String(init.body));
    return Response.json({ id: "WH-NEW" }, { status: 201 });
  }
  return new Response("unexpected", { status: 500 });
}) as typeof fetch;

const { ensurePayPalWebhook, PAYPAL_WEBHOOK_URL } = await import("./paypal.ts");
// Missing: created for this site's URL, for completed captures.
assert.equal(await ensurePayPalWebhook(env), "WH-NEW");
assert.deepEqual(created, { url: PAYPAL_WEBHOOK_URL, event_types: [{ name: "PAYMENT.CAPTURE.COMPLETED" }] });
// Already there: reused, nothing created.
created = null;
hooks = [...hooks, { id: "WH-SITE", url: PAYPAL_WEBHOOK_URL }];
assert.equal(await ensurePayPalWebhook(env), "WH-SITE");
assert.equal(created, null);

console.log("paypal webhook registration tests passed");
