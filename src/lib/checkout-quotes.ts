/**
 * The price approved for ONE order, recorded by the server when it opens the order (create-order),
 * so a capture is checked against what that order was opened at, not against today's catalog and
 * never against an amount the browser or PayPal reports (a PayPal order can be created client-side
 * with any amount, so the order's own amount is not trusted).
 *
 * Orders with no stored quote (opened before 19.11.2026, or an unknown price-list version) are NOT
 * given a guessed price: they go to manual review (expected = null → not activated, ops alerted).
 */
import { PRICE_LIST_VERSION } from "./checkout-pricing.ts";
import type { CheckoutCustomId } from "./payment-verify.ts";

export interface StoredQuote {
  paypalOrderId: string;
  serviceId: string;
  quantity: number;
  amountIls: number;
  currency: string;
  requestId: string | null;
  priceVersion: string;
  createdAt: string;
}

interface DbLike {
  prepare(sql: string): { bind(...v: unknown[]): { run(): Promise<unknown>; first<T>(): Promise<T | null> }; run(): Promise<unknown> };
}

export async function ensureCheckoutQuotesTable(db: DbLike): Promise<void> {
  await db
    .prepare(
      `CREATE TABLE IF NOT EXISTS checkout_quotes (
        paypal_order_id TEXT PRIMARY KEY,
        service_id TEXT NOT NULL,
        quantity INTEGER NOT NULL,
        amount_ils REAL NOT NULL,
        currency TEXT NOT NULL,
        request_id TEXT,
        price_version TEXT NOT NULL,
        created_at TEXT NOT NULL
      )`,
    )
    .run();
}

export async function saveCheckoutQuote(db: DbLike, q: Omit<StoredQuote, "createdAt">): Promise<void> {
  await ensureCheckoutQuotesTable(db);
  await db
    .prepare(
      `INSERT OR IGNORE INTO checkout_quotes (paypal_order_id, service_id, quantity, amount_ils, currency, request_id, price_version, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    )
    .bind(q.paypalOrderId, q.serviceId, q.quantity, q.amountIls, q.currency, q.requestId, q.priceVersion, new Date().toISOString())
    .run();
}

export async function getCheckoutQuote(db: DbLike, paypalOrderId: string): Promise<StoredQuote | null> {
  await ensureCheckoutQuotesTable(db);
  const row = await db
    .prepare(`SELECT paypal_order_id, service_id, quantity, amount_ils, currency, request_id, price_version, created_at FROM checkout_quotes WHERE paypal_order_id = ?`)
    .bind(paypalOrderId)
    .first<Record<string, unknown>>();
  if (!row) return null;
  return {
    paypalOrderId: String(row.paypal_order_id),
    serviceId: String(row.service_id),
    quantity: Number(row.quantity),
    amountIls: Number(row.amount_ils),
    currency: String(row.currency),
    requestId: row.request_id == null ? null : String(row.request_id),
    priceVersion: String(row.price_version),
    createdAt: String(row.created_at),
  };
}

export type ExpectedSource = "stored_quote" | "current_catalog" | "review";

/**
 * Which amount a capture must match.
 * 1. A stored quote for this order whose product, quantity, currency and linked request match the
 *    order's server-built custom_id and the request being activated → its amount.
 * 2. No stored quote, but the order carries the CURRENT price-list version → today's catalog quote.
 * 3. Anything else (no version, unknown version, mismatching record) → null = manual review.
 */
export function expectedAmountForCapture(input: {
  custom: CheckoutCustomId | null;
  stored: StoredQuote | null;
  linkedRequestId: string | null;
  currentQuoteTotal: number | null;
}): { expected: number | null; source: ExpectedSource; reason?: string } {
  const { custom, stored, linkedRequestId, currentQuoteTotal } = input;
  if (!custom) return { expected: null, source: "review", reason: "no custom_id" };
  if (stored) {
    if (stored.serviceId !== custom.serviceId) return { expected: null, source: "review", reason: "stored product differs" };
    if (stored.quantity !== custom.quantity) return { expected: null, source: "review", reason: "stored quantity differs" };
    if (stored.currency !== "ILS") return { expected: null, source: "review", reason: "stored currency" };
    if (stored.requestId && linkedRequestId && stored.requestId !== linkedRequestId) return { expected: null, source: "review", reason: "stored request differs" };
    if (!Number.isFinite(stored.amountIls) || stored.amountIls < 0) return { expected: null, source: "review", reason: "stored amount invalid" };
    return { expected: stored.amountIls, source: "stored_quote" };
  }
  if (custom.priceVersion === PRICE_LIST_VERSION && currentQuoteTotal != null) return { expected: currentQuoteTotal, source: "current_catalog" };
  return { expected: null, source: "review", reason: custom.priceVersion ? "unknown price-list version" : "order from before 19.11.2026 without a stored quote" };
}
