import type { D1Database } from "@cloudflare/workers-types";
import { isOrderNo } from "./order-number";
import { resolveRevisionWindow } from "./revision-window";
import { escapeHtml } from "./admin-shell";

/**
 * X4 stage 11: link a refund request to a real order before it is saved.
 * Read-only. Never calls PayPal and never moves money: it only finds the order,
 * checks the email and builds a link for Oded's manual refund.
 */

export interface RefundOrderPayment {
  paypalOrderId: string | null;
  captureId: string | null;
  amount: string | null;
  currency: string | null;
  status: string | null;
}

export interface RefundLinkedOrder {
  source: "service_request" | "lt_case";
  id: string;
  orderNo: string | null;
  serviceType: string;
  status: string;
  createdAt: string | null;
  payment: RefundOrderPayment | null;
}

export type RefundLookupResult =
  | { kind: "unlinked" }
  | { kind: "matched"; order: RefundLinkedOrder }
  | { kind: "invalid" | "not_found" | "email_mismatch" };

const normEmail = (v: unknown) => String(v ?? "").trim().toLowerCase();

/** A 64-hex revision token, alone or inside a pasted /revise/<token> or ?token= link. */
export function extractRevisionToken(raw: unknown): string {
  const s = String(raw ?? "").trim().toLowerCase();
  if (!s) return "";
  const m = s.match(/(?:^|[^a-f0-9])([a-f0-9]{64})(?:[^a-f0-9]|$)/);
  return m ? m[1] : "";
}

async function paymentFor(db: D1Database, id: string, source: RefundLinkedOrder["source"]): Promise<RefundOrderPayment | null> {
  try {
    const p = await db
      .prepare(
        `SELECT paypal_order_id, paypal_capture_id, amount, currency, status FROM payments
         WHERE service_request_id = ? ORDER BY (status = 'COMPLETED') DESC, created_at DESC LIMIT 1`,
      )
      .bind(id)
      .first<any>();
    if (p) {
      return {
        paypalOrderId: p.paypal_order_id ? String(p.paypal_order_id) : null,
        captureId: p.paypal_capture_id ? String(p.paypal_capture_id) : null,
        amount: p.amount != null ? String(p.amount) : null,
        currency: p.currency ? String(p.currency) : null,
        status: p.status ? String(p.status) : null,
      };
    }
  } catch {
    /* no payments table: fall through */
  }
  if (source !== "lt_case") return null;
  try {
    const p = await db
      .prepare(
        `SELECT order_id, transaction_id, amount, currency, status FROM lt_case_payments
         WHERE case_id = ? ORDER BY (status = 'COMPLETED') DESC, created_at DESC LIMIT 1`,
      )
      .bind(id)
      .first<any>();
    if (p) {
      return {
        paypalOrderId: p.order_id ? String(p.order_id) : null,
        captureId: p.transaction_id ? String(p.transaction_id) : null,
        amount: p.amount != null ? String(p.amount) : null,
        currency: p.currency ? String(p.currency) : null,
        status: p.status ? String(p.status) : null,
      };
    }
  } catch {
    /* no lt_case_payments table */
  }
  return null;
}

async function ltCaseEmailMatches(db: D1Database, caseId: string, caseEmail: unknown, email: string): Promise<boolean> {
  if (normEmail(caseEmail) === email) return true;
  try {
    const r = await db
      .prepare(`SELECT 1 AS ok FROM lt_case_payments WHERE case_id = ? AND lower(trim(payer_email)) = ? LIMIT 1`)
      .bind(caseId, email)
      .first<any>();
    return !!r;
  } catch {
    return false;
  }
}

async function fromServiceRequest(db: D1Database, row: any, email: string): Promise<RefundLookupResult> {
  if (normEmail(row.contact_email) !== email) return { kind: "email_mismatch" };
  const id = String(row.id);
  return {
    kind: "matched",
    order: {
      source: "service_request",
      id,
      orderNo: row.order_no ? String(row.order_no) : null,
      serviceType: String(row.service_type ?? ""),
      status: String(row.status ?? ""),
      createdAt: row.created_at ? String(row.created_at) : null,
      payment: await paymentFor(db, id, "service_request"),
    },
  };
}

/**
 * orderNo (AS-######) wins over revisionToken. Neither given → "unlinked" (the request
 * is still accepted, as before stage 11). Given but malformed / unknown / other email →
 * a failure kind; the caller must not save the request.
 */
export async function lookupRefundOrder(
  db: D1Database,
  input: { orderNo?: unknown; revisionToken?: unknown; email: unknown },
): Promise<RefundLookupResult> {
  const rawOrder = String(input.orderNo ?? "").trim().toUpperCase();
  const rawToken = String(input.revisionToken ?? "").trim();
  const email = normEmail(input.email);
  if (!rawOrder && !rawToken) return { kind: "unlinked" };
  if (!email) return { kind: "invalid" };

  if (rawOrder) {
    if (!isOrderNo(rawOrder)) return { kind: "invalid" };
    const sr = await db
      .prepare(
        `SELECT id, order_no, service_type, status, contact_email, created_at FROM service_requests
         WHERE order_no = ? AND service_type != 'refund_request' LIMIT 1`,
      )
      .bind(rawOrder)
      .first<any>()
      .catch(() => null);
    if (sr) return fromServiceRequest(db, sr, email);
    const lt = await db
      .prepare(`SELECT id, order_no, case_type, status, customer_email, created_at FROM lt_cases WHERE order_no = ? LIMIT 1`)
      .bind(rawOrder)
      .first<any>()
      .catch(() => null);
    if (!lt) return { kind: "not_found" };
    const id = String(lt.id);
    if (!(await ltCaseEmailMatches(db, id, lt.customer_email, email))) return { kind: "email_mismatch" };
    return {
      kind: "matched",
      order: {
        source: "lt_case",
        id,
        orderNo: lt.order_no ? String(lt.order_no) : null,
        serviceType: String(lt.case_type ?? ""),
        status: String(lt.status ?? ""),
        createdAt: lt.created_at ? String(lt.created_at) : null,
        payment: await paymentFor(db, id, "lt_case"),
      },
    };
  }

  const token = extractRevisionToken(rawToken);
  if (!token) return { kind: "invalid" };
  const win = await resolveRevisionWindow(db, token).catch(() => null);
  if (!win) return { kind: "not_found" };
  const sr = await db
    .prepare(`SELECT id, order_no, service_type, status, contact_email, created_at FROM service_requests WHERE id = ? LIMIT 1`)
    .bind(win.service_request_id)
    .first<any>()
    .catch(() => null);
  if (!sr) return { kind: "not_found" };
  return fromServiceRequest(db, sr, email);
}

/**
 * The order block in Oded's refund mail (internal mail, same dark style as the rest of it).
 * TODO: תוכן ממתין לאישור עודד (the labels below are new).
 */
export function refundOrderBlockHtml(order: RefundLinkedOrder | null): string {
  const box = "background-color: #0f172a; border: 1px solid #334155; border-radius: 12px; padding: 18px; margin-bottom: 24px;";
  const button = (href: string, text: string) =>
    `<p style="margin: 12px 0 0 0;"><a href="${escapeHtml(href)}" style="color: #ffffff; background-color: #1F5FBF; padding: 8px 14px; border-radius: 8px; font-size: 13px; font-weight: 700; text-decoration: none; display: inline-block;">${text}</a></p>`;
  const manual = `<p style="margin: 8px 0 0 0; font-size: 11px; color: #94a3b8;">ההחזר מתבצע ידנית ב-PayPal. האתר לא מבצע שום פעולה כספית.</p>`;
  if (!order) {
    return `<div style="${box}"><p style="margin: 0; font-size: 14px; font-weight: 700; color: #fca5a5;">לא מקושרת להזמנה</p><p style="margin: 6px 0 0 0; font-size: 12px; color: #94a3b8;">הלקוח לא מסר מספר הזמנה או קישור תיקון. יש לאתר את התשלום ב-PayPal לפי האימייל והסכום.</p>${button(paypalActivityUrl(null), "פתיחת הפעילות ב-PayPal")}${manual}</div>`;
  }
  const p = order.payment;
  const row = (label: string, value: string) =>
    `<tr><td style="padding: 6px 0; color: #94a3b8; font-size: 12px; width: 130px;">${label}</td><td style="padding: 6px 0; color: #f8fafc; font-size: 13px; font-weight: 700;">${escapeHtml(value)}</td></tr>`;
  const rows = [
    row("הזמנה מקושרת:", order.orderNo ?? order.id),
    row("סוג השירות:", order.serviceType),
    row("סטטוס ההזמנה:", order.status),
    order.createdAt ? row("נוצרה:", order.createdAt.slice(0, 10)) : "",
    p ? row("תשלום בפועל:", `${p.amount ?? "?"} ${p.currency ?? ""} (${p.status ?? "?"})`) : row("תשלום בפועל:", "לא נמצא תשלום PayPal להזמנה"),
    p?.paypalOrderId ? row("PayPal order id:", p.paypalOrderId) : "",
    p?.captureId ? row("PayPal capture id:", p.captureId) : "",
  ].join("");
  const label = p?.captureId ? "פתיחת העסקה ב-PayPal" : "פתיחת הפעילות ב-PayPal";
  return `<div style="${box}"><p style="margin: 0 0 8px 0; font-size: 12px; font-weight: 700; color: #94a3b8;">ההזמנה נמצאה והאימייל תואם</p><table style="width: 100%; border-collapse: collapse;">${rows}</table>${button(paypalActivityUrl(p), label)}${manual}</div>`;
}

/** Where Oded opens the payment in PayPal (manual refund). A link only, no API call. */
export function paypalActivityUrl(payment: RefundOrderPayment | null): string {
  const capture = payment?.captureId ?? "";
  if (/^[A-Z0-9]{6,40}$/i.test(capture)) return `https://www.paypal.com/activity/payment/${encodeURIComponent(capture)}`;
  return "https://www.paypal.com/myaccount/activities/";
}
