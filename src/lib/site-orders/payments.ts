/**
 * Payments for website orders, behind one small interface.
 *
 * Today no provider is connected: the buttons are shown, an order is saved, and nobody is charged.
 * When the Israeli card + Bit provider arrives, write one PaymentProvider for it and return it from
 * activeProvider(). Nothing else in the flow changes.
 *
 * Rules a provider must keep:
 *  - `start` gets the amount from the stored order. The browser never sends an amount.
 *  - `confirm` asks the PROVIDER'S server whether the money arrived (never trusts the return URL),
 *    and gives back the amount that was really paid. settle() compares it with the order.
 */
import { pulseOf } from "../../data/site-order.ts";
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
  start(a: { order: OrderRow; pulse: number; amount: number; method: Method; paymentId: string; returnUrl: string }): Promise<{ ref: string; redirectUrl: string }>;
  confirm(payment: PaymentRow): Promise<{ paid: boolean; amount: number; currency: string }>;
}

export interface PaymentEnv {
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

export function activeProvider(env: PaymentEnv, host: string): PaymentProvider | null {
  // >>> the card + Bit provider goes here <<<
  if (env.SITE_ORDERS_PAYMENTS === "simulation" && !/(^|\.)al-haasfalt\.com$/i.test(host)) return simulation;
  return null;
}

export const amountOf = (order: OrderRow, pulse: number): number => (JSON.parse(order.pay_amounts) as number[])[pulse];

export async function openPayment(db: Db, provider: PaymentProvider, order: OrderRow, method: Method, returnUrl: (paymentId: string) => string, now: string): Promise<string | null> {
  const pulse = pulseOf(order.stage);
  if (pulse === null || !provider.methods.includes(method)) return null;
  const amount = amountOf(order, pulse);
  const paymentId = crypto.randomUUID();
  const { ref, redirectUrl } = await provider.start({ order, pulse, amount, method, paymentId, returnUrl: returnUrl(paymentId) });
  await db
    .prepare(`INSERT INTO site_order_payments (id, order_id, pulse, amount, provider, ref, status, created_at) VALUES (?, ?, ?, ?, ?, ?, 'OPEN', ?)`)
    .bind(paymentId, order.id, pulse, amount, `${provider.id}:${method}`, ref, now)
    .run();
  return redirectUrl;
}

export type Settled = { ok: true; order: OrderRow; payment: PaymentRow } | { ok: false; reason: "unknown" | "not_paid" | "mismatch" | "already" };

/** Money → next stage. Called from the return page and from the provider's notice; whichever comes first wins. */
export async function settle(db: Db, provider: PaymentProvider, order: OrderRow, paymentId: string, now: string): Promise<Settled> {
  const payment = await db.prepare(`SELECT * FROM site_order_payments WHERE id = ? AND order_id = ?`).bind(paymentId, order.id).first<PaymentRow>();
  if (!payment) return { ok: false, reason: "unknown" };
  if (payment.status === "PAID" || pulseOf(order.stage) !== payment.pulse) return { ok: false, reason: "already" };
  const fact = await provider.confirm(payment);
  if (!fact.paid) return { ok: false, reason: "not_paid" };
  if (fact.currency !== "ILS" || Math.abs(fact.amount - payment.amount) > 0.05) {
    await logEvent(db, order.id, "system", "סכום ששולם לא תואם להזמנה", `${fact.amount} ${fact.currency} במקום ${payment.amount} ILS`, now);
    return { ok: false, reason: "mismatch" };
  }
  return record(db, order, payment, now);
}

async function record(db: Db, order: OrderRow, payment: PaymentRow, now: string): Promise<Settled> {
  const moved = await advance(db, order, "paid", now);
  if (!moved) return { ok: false, reason: "already" };
  await db.prepare(`UPDATE site_order_payments SET status = 'PAID', paid_at = ? WHERE id = ?`).bind(now, payment.id).run();
  await logEvent(db, order.id, "system", `תשלום ${payment.pulse + 1} מתוך 3 התקבל`, `${payment.amount} ₪, ${payment.provider}`, now);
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
