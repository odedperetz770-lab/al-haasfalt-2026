/**
 * Payments for website orders, behind one small interface. Invoice4U is the provider; it is used only when its
 * key is set AND the switch on the admin screen is on. Otherwise the buttons are shown and nobody is charged.
 *
 * Rules a provider must keep:
 *  - `start` gets the amount from the stored order. The browser never sends an amount.
 *  - `confirm` asks the PROVIDER'S server whether the money arrived (never trusts the return URL),
 *    and gives back the amount that was really paid. settle() compares it with the order.
 */
import { pulses } from "../../data/business-website.ts";
import { PAYMENT_FOR, pulseOf, refundablePulse, STAGES } from "../../data/site-order.ts";
import { createInvoice4uCheckout, findInvoice4uCharge, invoice4uMethods, invoice4uReady, isReceipt, type Invoice4uEnv } from "../invoice4u.ts";
import { advance, logEvent, type Db, type OrderRow, type PaymentRow } from "./db.ts";

export const METHODS = [
  { id: "card", title: "כרטיס אשראי" },
  { id: "bit", title: "ביט" },
  { id: "paypal", title: "PayPal" },
] as const;
export type Method = (typeof METHODS)[number]["id"];

export interface PaymentProvider {
  id: string;
  methods: readonly Method[];
  /** Opens a payment page at the provider. `ref` is the provider's own number for it. */
  /** Takes money for real. False only for the simulation. */
  start(a: { order: OrderRow; pulse: number; amount: number; method: Method; paymentId: string; returnUrl: string; callbackUrl: string }): Promise<{ ref: string; redirectUrl: string }>;
  confirm(payment: PaymentRow, now: string): Promise<{ paid: boolean; amount: number; currency: string; warning?: string }>;
}

export interface PaymentEnv extends Invoice4uEnv {
  /** "simulation" walks the whole flow with no money, for previews only. Anything else = closed. */
  SITE_ORDERS_PAYMENTS?: string;
}

/** No money moves here. Confirms whatever it was asked to, so it must never run on the public site. */
const simulation: PaymentProvider = {
  id: "simulation",
  methods: ["card", "bit", "paypal"],
  async start({ paymentId, returnUrl }) {
    return { ref: `SIM-${paymentId}`, redirectUrl: `${returnUrl}` };
  },
  async confirm(payment) {
    return { paid: true, amount: payment.amount, currency: "ILS" };
  },
};

const invoice4u = (env: PaymentEnv): PaymentProvider => ({
  id: "invoice4u",
  methods: invoice4uMethods(env),
  async start({ order, pulse, amount, method, paymentId, returnUrl, callbackUrl }) {
    const { url, traceId } = await createInvoice4uCheckout(env, {
      amount,
      description: `אתר לעסק, ${payName(order, pulse)}`,
      reference: paymentId,
      name: order.name,
      phone: order.phone,
      email: order.email,
      returnUrl,
      callbackUrl,
      method: method === "bit" ? "bit" : "card",
    });
    return { ref: traceId, redirectUrl: url };
  },
  async confirm(payment, now) {
    const c = await findInvoice4uCharge(env, { traceId: payment.ref ?? "", openedAt: payment.created_at, now: Date.parse(now) });
    if (!c) return { paid: false, amount: 0, currency: "ILS" };
    const warning =
      env.I4U_DOCS === "on" && !isReceipt(c.documentType)
        ? c.documentType === null ? "התשלום עבר, אבל לא הופקה קבלה" : `הופק מסמך מסוג ${c.documentType} במקום קבלה. עוסק פטור לא מוציא חשבונית מס`
        : undefined;
    return { paid: true, amount: c.amount, currency: c.currency, warning };
  },
});

/** The switch lives in the database, so Oded stops payments from his screen without a deploy. Off until he turns it on. */
export async function paymentsOn(db: Db): Promise<boolean> {
  return (await db.prepare(`SELECT value FROM site_order_settings WHERE name = 'payments'`).bind().first<{ value: string }>())?.value === "on";
}
export async function setPayments(db: Db, on: boolean): Promise<void> {
  await db.prepare(`INSERT INTO site_order_settings (name, value) VALUES ('payments', ?) ON CONFLICT(name) DO UPDATE SET value = excluded.value`).bind(on ? "on" : "off").run();
}

export function activeProvider(env: PaymentEnv, host: string, on: boolean): PaymentProvider | null {
  if (on && invoice4uReady(env)) return invoice4u(env);
  if (env.SITE_ORDERS_PAYMENTS === "simulation" && !/(^|\.)al-haasfalt\.com$/i.test(host)) return simulation;
  return null;
}

export const amountOf = (order: OrderRow, pulse: number): number => (JSON.parse(order.pay_amounts) as number[])[pulse];
/** Paid the whole package in advance: the first payment holds everything, the other two are 0. */
export const isPrepaid = (order: OrderRow): boolean => amountOf(order, 1) === 0 && amountOf(order, 2) === 0;
export const payName = (order: OrderRow, pulse: number): string => (isPrepaid(order) ? "תשלום מלא מראש" : `תשלום ${pulse + 1} מתוך 3: ${PAYMENT_FOR[pulse as 0].title}`);
/**
 * What goes back if the project stops now. In stages: the last payment, if its work has not begun.
 * Paid in advance: the share of every stage whose work has not begun, out of what was really paid.
 */
export function refundOf(order: OrderRow): number {
  if (order.stage === "pay1" || STAGES[order.stage].client === "done") return 0;
  const back = refundablePulse(order.stage, !!order.build_started_at);
  if (!isPrepaid(order)) return back === null ? 0 : amountOf(order, back);
  const from = back ?? (/^(sketch|pay2)/.test(order.stage) ? 1 : 2);
  return pulses(order.total).slice(from).reduce((a, b) => a + b, 0);
}

export async function openPayment(db: Db, provider: PaymentProvider, order: OrderRow, method: Method, urls: { back: (paymentId: string) => string; callback: string }, now: string): Promise<string | null> {
  const pulse = pulseOf(order.stage);
  if (pulse === null || !provider.methods.includes(method)) return null;
  const amount = amountOf(order, pulse);
  const paymentId = crypto.randomUUID();
  const { ref, redirectUrl } = await provider.start({ order, pulse, amount, method, paymentId, returnUrl: urls.back(paymentId), callbackUrl: urls.callback });
  await db
    .prepare(`INSERT INTO site_order_payments (id, order_id, pulse, amount, provider, ref, status, created_at) VALUES (?, ?, ?, ?, ?, ?, 'OPEN', ?)`)
    .bind(paymentId, order.id, pulse, amount, `${provider.id}:${method}`, ref, now)
    .run();
  return redirectUrl;
}

export type Settled = { ok: true; order: OrderRow; payment: PaymentRow; warning?: string } | { ok: false; reason: "unknown" | "not_paid" | "mismatch" | "already" | "twice" };

/** Money → next stage. Called from the return page and from the provider's notice; whichever comes first wins. */
export async function settle(db: Db, provider: PaymentProvider, order: OrderRow, paymentId: string, now: string): Promise<Settled> {
  const payment = await db.prepare(`SELECT * FROM site_order_payments WHERE id = ? AND order_id = ?`).bind(paymentId, order.id).first<PaymentRow>();
  if (!payment) return { ok: false, reason: "unknown" };
  if (payment.status !== "OPEN") return { ok: false, reason: "already" };
  const fact = await provider.confirm(payment, now);
  if (pulseOf(order.stage) !== payment.pulse) {
    // Two payment pages were opened and both were paid: nothing moves, and Oded returns the second one.
    if (!fact.paid) return { ok: false, reason: "already" };
    const first = await db.prepare(`UPDATE site_order_payments SET status = 'EXTRA', paid_at = ? WHERE id = ? AND status = 'OPEN'`).bind(now, payment.id).run();
    if (!first.meta?.changes) return { ok: false, reason: "already" };
    await logEvent(db, order.id, "system", "התקבל תשלום מיותר, צריך להחזיר", `${fact.amount} ₪ על תשלום ${payment.pulse + 1}`, now);
    return { ok: false, reason: "twice" };
  }
  if (!fact.paid) return { ok: false, reason: "not_paid" };
  if (fact.currency !== "ILS" || Math.abs(fact.amount - payment.amount) > 0.05) {
    await logEvent(db, order.id, "system", "סכום ששולם לא תואם להזמנה", `${fact.amount} ${fact.currency} במקום ${payment.amount} ILS`, now);
    return { ok: false, reason: "mismatch" };
  }
  const done = await record(db, order, payment, now);
  if (done.ok && fact.warning) {
    await logEvent(db, order.id, "system", "צריך לבדוק את המסמך", fact.warning, now);
    return { ...done, warning: fact.warning };
  }
  return done;
}

async function record(db: Db, order: OrderRow, payment: PaymentRow, now: string): Promise<Settled> {
  const moved = await advance(db, order, "paid", now);
  if (!moved) return { ok: false, reason: "already" };
  await db.prepare(`UPDATE site_order_payments SET status = 'PAID', paid_at = ? WHERE id = ?`).bind(now, payment.id).run();
  await logEvent(db, order.id, "system", `${isPrepaid(order) ? "תשלום מלא מראש" : `תשלום ${payment.pulse + 1} מתוך 3`} התקבל`, `${payment.amount} ₪, ${payment.provider}`, now);
  return { ok: true, order: moved, payment: { ...payment, status: "PAID", paid_at: now } };
}

/** Oded saw the money himself (Bit or bank transfer) and types the amount he received. */
export async function settleByHand(db: Db, order: OrderRow, received: number, how: string, now: string): Promise<Settled> {
  const pulse = pulseOf(order.stage);
  if (pulse === null) return { ok: false, reason: "already" };
  const amount = amountOf(order, pulse);
  if (Math.abs(received - amount) > 0.05) return { ok: false, reason: "mismatch" };
  const payment: PaymentRow = { id: crypto.randomUUID(), order_id: order.id, pulse, amount, provider: "manual", ref: how.slice(0, 80) || null, status: "OPEN", created_at: now, paid_at: null };
  await db
    .prepare(`INSERT INTO site_order_payments (id, order_id, pulse, amount, provider, ref, status, created_at) VALUES (?, ?, ?, ?, 'manual', ?, 'OPEN', ?)`)
    .bind(payment.id, order.id, pulse, amount, payment.ref, now)
    .run();
  return record(db, order, payment, now);
}
