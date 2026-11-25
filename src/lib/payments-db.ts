import type { D1Database } from "@cloudflare/workers-types";

export interface PaymentRecord {
  id: string;
  service_request_id: string | null;
  paypal_order_id: string;
  paypal_capture_id: string | null;
  status: "PENDING" | "COMPLETED" | "FAILED";
  amount: string;
  currency: string;
  item_name: string | null;
}

export interface PaymentListRow {
  id: string;
  service_request_id: string | null;
  paypal_order_id: string;
  status: string;
  amount: string;
  currency: string;
  item_name: string | null;
  created_at: string;
}

export async function listRecentPayments(db: D1Database, limit = 40): Promise<PaymentListRow[]> {
  const { results } = await db
    .prepare(
      `SELECT id, service_request_id, paypal_order_id, status, amount, currency, item_name, created_at
       FROM payments ORDER BY created_at DESC LIMIT ?`,
    )
    .bind(limit)
    .all<PaymentListRow>();
  return results ?? [];
}

export async function findPaymentByOrderId(
  db: D1Database,
  paypalOrderId: string,
): Promise<{ id: string; status: string; service_request_id: string | null; verification_source: string | null } | null> {
  const row = await db
    .prepare(`SELECT id, status, service_request_id, verification_source FROM payments WHERE paypal_order_id = ?`)
    .bind(paypalOrderId)
    .first<{ id: string; status: string; service_request_id: string | null; verification_source: string | null }>();
  return row ?? null;
}

export type PaymentVerificationSource = "order_capture_confirm" | "order_return_capture" | "webhook" | "test_bypass" | "bit_admin_confirm";

export async function upsertPayment(db: D1Database, payment: PaymentRecord, verificationSource: PaymentVerificationSource, rawEvent?: unknown): Promise<void> {
  const now = new Date().toISOString();
  const existing = await findPaymentByOrderId(db, payment.paypal_order_id);
  if (existing) {
    // If the webhook arrived first (no request id) and confirm-capture
    // later supplies one, attach it even when the row is already COMPLETED.
    if (payment.service_request_id && !existing.service_request_id) {
      await db
        .prepare(`UPDATE payments SET service_request_id = ?, updated_at = ? WHERE paypal_order_id = ?`)
        .bind(payment.service_request_id, now, payment.paypal_order_id)
        .run();
    }
    // Idempotent: the same order can legitimately be confirmed twice (once
    // by the client-side confirm call, once by the async webhook) - only
    // ever move status forward, never overwrite a COMPLETED record.
    if (existing.status === "COMPLETED") {
      // A webhook-first COMPLETED row is processed once by confirm-capture;
      // record that so a replayed confirm returns "already_processed".
      if (verificationSource === "order_capture_confirm" && existing.verification_source !== "order_capture_confirm") {
        await db
          .prepare(`UPDATE payments SET verification_source = ?, updated_at = ? WHERE paypal_order_id = ?`)
          .bind(verificationSource, now, payment.paypal_order_id)
          .run();
      }
      return;
    }
    await db
      .prepare(
        `UPDATE payments SET status = ?, paypal_capture_id = COALESCE(?, paypal_capture_id), verification_source = ?, raw_event_json = ?, updated_at = ? WHERE paypal_order_id = ?`,
      )
      .bind(payment.status, payment.paypal_capture_id, verificationSource, rawEvent ? JSON.stringify(rawEvent) : null, now, payment.paypal_order_id)
      .run();
    return;
  }
  await db
    .prepare(
      `INSERT INTO payments (id, service_request_id, paypal_order_id, paypal_capture_id, status, amount, currency, item_name, verification_source, raw_event_json, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    )
    .bind(
      payment.id,
      payment.service_request_id,
      payment.paypal_order_id,
      payment.paypal_capture_id,
      payment.status,
      payment.amount,
      payment.currency,
      payment.item_name,
      verificationSource,
      rawEvent ? JSON.stringify(rawEvent) : null,
      now,
      now,
    )
    .run();
}
