// Automatic חשבונית מס קבלה for every verified PayPal capture, via Morning
// (Green Invoice) REST API. Off until MORNING_API_KEY_ID + MORNING_API_SECRET
// are set on the Worker; MORNING_MODE=live switches from Morning's sandbox.
// One document per PayPal order: the row in tax_documents is claimed before
// the API call, so confirm-capture and the webhook can't both issue one.

import type { D1Database } from "@cloudflare/workers-types";

export interface MorningEnv {
  MORNING_API_KEY_ID?: string;
  MORNING_API_SECRET?: string;
  /** Only "live" hits production. Default: Morning sandbox. */
  MORNING_MODE?: string;
}

/** Morning document type 320 = חשבונית מס קבלה. */
export const MORNING_DOC_TAX_INVOICE_RECEIPT = 320;
/** Morning payment type 5 = PayPal (card payments through PayPal settle as PayPal). */
export const MORNING_PAYMENT_PAYPAL = 5;
/** Morning income vatType 1 = price already includes VAT. */
export const MORNING_VAT_INCLUDED = 1;

export function morningConfigured(env: MorningEnv): boolean {
  return !!(env.MORNING_API_KEY_ID && env.MORNING_API_SECRET);
}

function morningBase(env: MorningEnv): string {
  return env.MORNING_MODE === "live"
    ? "https://api.greeninvoice.co.il/api/v1"
    : "https://sandbox.d.greeninvoice.co.il/api/v1";
}

export interface InvoiceInput {
  paypalOrderId: string;
  customerName: string;
  customerEmail: string | null;
  description: string;
  amountIls: number;
  paidOn: Date;
}

/** Pure: the Morning /documents body. Exported for tests. */
export function buildMorningDocumentBody(input: InvoiceInput): Record<string, unknown> {
  const date = input.paidOn.toISOString().slice(0, 10);
  const amount = Math.round(input.amountIls * 100) / 100;
  return {
    type: MORNING_DOC_TAX_INVOICE_RECEIPT,
    lang: "he",
    currency: "ILS",
    date,
    description: input.description.slice(0, 200),
    remarks: `PayPal order ${input.paypalOrderId}`,
    client: {
      name: input.customerName.slice(0, 100) || "לקוח מזדמן",
      emails: input.customerEmail ? [input.customerEmail] : [],
      add: false,
    },
    income: [
      {
        description: input.description.slice(0, 200),
        quantity: 1,
        price: amount,
        currency: "ILS",
        vatType: MORNING_VAT_INCLUDED,
      },
    ],
    payment: [{ type: MORNING_PAYMENT_PAYPAL, price: amount, currency: "ILS", date }],
  };
}

export async function ensureTaxDocumentsTable(db: D1Database): Promise<void> {
  await db
    .prepare(
      `CREATE TABLE IF NOT EXISTS tax_documents (
        paypal_order_id TEXT PRIMARY KEY,
        provider TEXT NOT NULL,
        status TEXT NOT NULL,
        document_id TEXT,
        document_number TEXT,
        amount_ils REAL NOT NULL,
        customer_email TEXT,
        error TEXT,
        created_at TEXT NOT NULL
      )`,
    )
    .run();
}

async function morningToken(env: MorningEnv): Promise<string> {
  const res = await fetch(`${morningBase(env)}/account/token`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ id: env.MORNING_API_KEY_ID, secret: env.MORNING_API_SECRET }),
  });
  if (!res.ok) throw new Error(`Morning token ${res.status}`);
  const data = (await res.json()) as { token?: string };
  if (!data.token) throw new Error("Morning token missing");
  return data.token;
}

export type InvoiceResult =
  | { status: "issued"; documentId: string; documentNumber: string | null }
  | { status: "already_issued" | "not_configured" }
  | { status: "failed"; error: string };

export async function issueTaxInvoiceReceipt(db: D1Database, env: MorningEnv, input: InvoiceInput): Promise<InvoiceResult> {
  if (!morningConfigured(env)) return { status: "not_configured" };
  await ensureTaxDocumentsTable(db);
  const claim = await db
    .prepare(
      `INSERT OR IGNORE INTO tax_documents (paypal_order_id, provider, status, amount_ils, customer_email, created_at)
       VALUES (?, 'morning', 'PENDING', ?, ?, ?)`,
    )
    .bind(input.paypalOrderId, input.amountIls, input.customerEmail, new Date().toISOString())
    .run();
  if (!claim.meta?.changes) return { status: "already_issued" };

  try {
    const token = await morningToken(env);
    const res = await fetch(`${morningBase(env)}/documents`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
      body: JSON.stringify(buildMorningDocumentBody(input)),
    });
    const data = (await res.json().catch(() => ({}))) as { id?: string; number?: string | number; errorMessage?: string };
    if (!res.ok || !data.id) throw new Error(`Morning document ${res.status} ${data.errorMessage ?? ""}`.trim());
    const number = data.number != null ? String(data.number) : null;
    await db
      .prepare(`UPDATE tax_documents SET status = 'ISSUED', document_id = ?, document_number = ?, error = NULL WHERE paypal_order_id = ?`)
      .bind(data.id, number, input.paypalOrderId)
      .run();
    return { status: "issued", documentId: data.id, documentNumber: number };
  } catch (e) {
    const error = e instanceof Error ? e.message : String(e);
    // Release the claim so the webhook retry (or the admin) can issue it later.
    await db.prepare(`DELETE FROM tax_documents WHERE paypal_order_id = ? AND status = 'PENDING'`).bind(input.paypalOrderId).run();
    return { status: "failed", error };
  }
}
