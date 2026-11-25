// Which amount a capture must match: the order's stored quote, today's catalog for a current-version
// order, or manual review. No price is ever assumed for an old order. Dummy order ids only.
import assert from "node:assert/strict";
import { DatabaseSync } from "node:sqlite";
import { PRICE_LIST_VERSION } from "./checkout-pricing.ts";
import { parseCheckoutCustomId, verifyCapturedPayment } from "./payment-verify.ts";
import { expectedAmountForCapture, getCheckoutQuote, saveCheckoutQuote, type StoredQuote } from "./checkout-quotes.ts";

const quote = (over: Partial<StoredQuote>): StoredQuote => ({
  paypalOrderId: "ORDER-DEMO", serviceId: "doc_article", quantity: 1, amountIls: 30, currency: "ILS",
  requestId: "req-demo", priceVersion: PRICE_LIST_VERSION, createdAt: "2026-11-19T20:00:00Z", ...over,
});
const cid = (s: string) => parseCheckoutCustomId(s);
const order = (customId: string, value: string) => ({ status: "COMPLETED", amount: { currencyCode: "ILS", value }, customId });

// 1. Old order (no version) opened at 5 ₪ WITH a trusted stored quote → 5 is accepted; another amount is not.
{
  const d = expectedAmountForCapture({ custom: cid("cv_polish:1"), stored: quote({ serviceId: "cv_polish", amountIls: 5, priceVersion: "", requestId: null }), linkedRequestId: "req-x", currentQuoteTotal: null });
  assert.deepEqual([d.expected, d.source], [5, "stored_quote"]);
  assert.equal(verifyCapturedPayment({ order: order("cv_polish:1", "5.00"), requestType: "cv_polish", expectedAmountIls: d.expected }).ok, true);
  assert.equal(verifyCapturedPayment({ order: order("cv_polish:1", "49.00"), requestType: "cv_polish", expectedAmountIls: d.expected }).ok, false, "old order at 5: 49 is a mismatch");
}
// 2. Old order at ANOTHER price (stored 65) → that price, not 5 and not today's 49.
{
  const d = expectedAmountForCapture({ custom: cid("cv_polish:1"), stored: quote({ serviceId: "cv_polish", amountIls: 65, priceVersion: "" , requestId: null}), linkedRequestId: null, currentQuoteTotal: null });
  assert.deepEqual([d.expected, d.source], [65, "stored_quote"]);
}
// 3. Old order with NO record → review, never an assumed 5.
{
  const d = expectedAmountForCapture({ custom: cid("cv_polish:1"), stored: null, linkedRequestId: null, currentQuoteTotal: 49 });
  assert.equal(d.expected, null);
  assert.equal(d.source, "review");
  const v = verifyCapturedPayment({ order: order("cv_polish:1", "5.00"), requestType: "cv_polish", expectedAmountIls: d.expected });
  assert.equal(v.ok, false);
  assert.equal(!v.ok && v.reason, "expected_unknown", "not activated → ops alert");
}
// 4. Unknown price-list version, no record → review.
{
  const d = expectedAmountForCapture({ custom: cid("doc_article:1::::p20990101"), stored: null, linkedRequestId: "req-demo", currentQuoteTotal: 30 });
  assert.deepEqual([d.expected, d.source], [null, "review"]);
}
// 5. New orders: 30 without image, 35 with image (stored quote), and current-version fallback.
{
  const a = expectedAmountForCapture({ custom: cid(`doc_article:1::::${PRICE_LIST_VERSION}`), stored: quote({}), linkedRequestId: "req-demo", currentQuoteTotal: 30 });
  assert.deepEqual([a.expected, a.source], [30, "stored_quote"]);
  const b = expectedAmountForCapture({ custom: cid(`doc_article_image:1::::${PRICE_LIST_VERSION}`), stored: quote({ serviceId: "doc_article_image", amountIls: 35 }), linkedRequestId: "req-demo", currentQuoteTotal: 35 });
  assert.deepEqual([b.expected, b.source], [35, "stored_quote"]);
  const c = expectedAmountForCapture({ custom: cid(`doc_article_image:1::::${PRICE_LIST_VERSION}`), stored: null, linkedRequestId: "req-demo", currentQuoteTotal: 35 });
  assert.deepEqual([c.expected, c.source], [35, "current_catalog"]);
  // An admin price change after the order opened does not break it: the stored 35 still rules.
  const d = expectedAmountForCapture({ custom: cid(`doc_article_image:1::::${PRICE_LIST_VERSION}`), stored: quote({ serviceId: "doc_article_image", amountIls: 35 }), linkedRequestId: "req-demo", currentQuoteTotal: 40 });
  assert.equal(d.expected, 35);
}
// 6. Mismatches against the stored record → review (product, quantity, currency, linked request).
{
  const custom = cid(`doc_article_image:1::::${PRICE_LIST_VERSION}`);
  assert.equal(expectedAmountForCapture({ custom, stored: quote({ serviceId: "doc_article" }), linkedRequestId: "req-demo", currentQuoteTotal: 35 }).source, "review", "cheaper product in the record");
  assert.equal(expectedAmountForCapture({ custom, stored: quote({ serviceId: "doc_article_image", quantity: 2 }), linkedRequestId: "req-demo", currentQuoteTotal: 35 }).source, "review");
  assert.equal(expectedAmountForCapture({ custom, stored: quote({ serviceId: "doc_article_image", currency: "USD" }), linkedRequestId: "req-demo", currentQuoteTotal: 35 }).source, "review");
  assert.equal(expectedAmountForCapture({ custom, stored: quote({ serviceId: "doc_article_image" }), linkedRequestId: "req-other", currentQuoteTotal: 35 }).source, "review", "quote for another request");
  assert.equal(expectedAmountForCapture({ custom: null, stored: quote({}), linkedRequestId: null, currentQuoteTotal: 30 }).source, "review");
}
// 7. Paying a cheaper id for an image article fails at capture (product ↔ request, amount).
{
  assert.equal(verifyCapturedPayment({ order: order(`doc_article:1::::${PRICE_LIST_VERSION}`, "30.00"), requestType: "doc_article_image", expectedAmountIls: 35 }).ok, false);
}
// 8. Storage round trip on node:sqlite (D1-like), insert-once.
{
  const sqlite = new DatabaseSync(":memory:");
  const db = { prepare(sql: string) { let a: unknown[] = []; const st = { bind(...v: unknown[]) { a = v; return st; }, async run() { sqlite.prepare(sql).run(...(a as any[])); return {}; }, async first<T>() { return (sqlite.prepare(sql).get(...(a as any[])) as T) ?? null; } }; return st; } };
  await saveCheckoutQuote(db, { paypalOrderId: "ORDER-1", serviceId: "doc_article_image", quantity: 1, amountIls: 35, currency: "ILS", requestId: "req-demo", priceVersion: PRICE_LIST_VERSION });
  await saveCheckoutQuote(db, { paypalOrderId: "ORDER-1", serviceId: "doc_article", quantity: 1, amountIls: 30, currency: "ILS", requestId: "req-demo", priceVersion: PRICE_LIST_VERSION });
  const got = await getCheckoutQuote(db, "ORDER-1");
  assert.equal(got?.serviceId, "doc_article_image", "first record wins (INSERT OR IGNORE): cannot be overwritten later");
  assert.equal(got?.amountIls, 35);
  assert.equal(await getCheckoutQuote(db, "NO-SUCH"), null);
}
console.log("checkout-quotes ok");
