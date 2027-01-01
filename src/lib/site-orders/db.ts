/** D1 storage for website orders. Tables are created on first use, like the other late additions in this repo. */
import { generateSecureToken } from "../secure-token.ts";
import { nextStage, type FileKind, type SiteAnswers, type Stage, type StageEvent } from "../../data/site-order.ts";

export interface Db {
  prepare(sql: string): Stmt;
}
interface Stmt {
  bind(...v: unknown[]): Stmt;
  run(): Promise<{ meta?: { changes?: number } }>;
  first<T = unknown>(): Promise<T | null>;
  all<T = unknown>(): Promise<{ results: T[] }>;
}

export interface OrderRow {
  id: string;
  token: string;
  stage: Stage;
  name: string;
  email: string;
  phone: string;
  answers: string;
  style: string;
  addons: string;
  total: number;
  pay_amounts: string;
  texts: string | null;
  sketch_url: string | null;
  full_url: string | null;
  live_url: string | null;
  note: string | null;
  sketch_rounds: number;
  full_rounds: number;
  ai_uses: number;
  consent: string;
  waiting_since: string;
  nudges: number;
  on_hold: number;
  created_at: string;
  updated_at: string;
  live_at: string | null;
  build_started_at: string | null;
  refund_due: number;
  refunded_at: string | null;
  files_purged_at: string | null;
}
export interface FileRow {
  id: string;
  order_id: string;
  kind: FileKind;
  name: string;
  type: string;
  size: number;
  r2_key: string;
  upload_id: string | null;
  parts: string;
  done: number;
  created_at: string;
}
export interface EventRow {
  at: string;
  who: string;
  what: string;
  detail: string | null;
}
export interface PaymentRow {
  id: string;
  order_id: string;
  pulse: number;
  amount: number;
  provider: string;
  ref: string | null;
  status: "OPEN" | "PAID" | "EXTRA";
  created_at: string;
  paid_at: string | null;
}

const TABLES = [
  `CREATE TABLE IF NOT EXISTS site_orders (id TEXT PRIMARY KEY, token TEXT NOT NULL UNIQUE, stage TEXT NOT NULL, name TEXT NOT NULL, email TEXT NOT NULL, phone TEXT NOT NULL,
    answers TEXT NOT NULL, style TEXT NOT NULL, addons TEXT NOT NULL, total INTEGER NOT NULL, pay_amounts TEXT NOT NULL, texts TEXT, sketch_url TEXT, full_url TEXT, live_url TEXT, note TEXT,
    sketch_rounds INTEGER NOT NULL DEFAULT 0, full_rounds INTEGER NOT NULL DEFAULT 0, ai_uses INTEGER NOT NULL DEFAULT 0, consent TEXT NOT NULL,
    waiting_since TEXT NOT NULL, nudges INTEGER NOT NULL DEFAULT 0, on_hold INTEGER NOT NULL DEFAULT 0, created_at TEXT NOT NULL, updated_at TEXT NOT NULL, live_at TEXT, build_started_at TEXT, refund_due INTEGER NOT NULL DEFAULT 0, refunded_at TEXT, files_purged_at TEXT)`,
  `CREATE TABLE IF NOT EXISTS site_order_files (id TEXT PRIMARY KEY, order_id TEXT NOT NULL, kind TEXT NOT NULL, name TEXT NOT NULL, type TEXT NOT NULL, size INTEGER NOT NULL, r2_key TEXT NOT NULL, upload_id TEXT, parts TEXT NOT NULL DEFAULT '{}', done INTEGER NOT NULL DEFAULT 0, created_at TEXT NOT NULL)`,
  `CREATE TABLE IF NOT EXISTS site_order_events (order_id TEXT NOT NULL, at TEXT NOT NULL, who TEXT NOT NULL, what TEXT NOT NULL, detail TEXT)`,
  `CREATE TABLE IF NOT EXISTS site_order_settings (name TEXT PRIMARY KEY, value TEXT NOT NULL)`,
  `CREATE TABLE IF NOT EXISTS site_order_payments (id TEXT PRIMARY KEY, order_id TEXT NOT NULL, pulse INTEGER NOT NULL, amount INTEGER NOT NULL, provider TEXT NOT NULL, ref TEXT, status TEXT NOT NULL, created_at TEXT NOT NULL, paid_at TEXT)`,
];
const ready = new WeakSet<object>();
export async function ensureTables(db: Db): Promise<void> {
  if (ready.has(db)) return;
  for (const sql of TABLES) await db.prepare(sql).bind().run();
  ready.add(db);
}

export interface NewOrder {
  name: string;
  email: string;
  phone: string;
  answers: SiteAnswers;
  style: string;
  addons: string[];
  total: number;
  payAmounts: readonly number[];
  consent: string;
}
export async function createOrder(db: Db, o: NewOrder, now: string): Promise<OrderRow> {
  const id = `WS-${crypto.randomUUID().replace(/-/g, "").slice(0, 10).toUpperCase()}`;
  await db
    .prepare(`INSERT INTO site_orders (id, token, stage, name, email, phone, answers, style, addons, total, pay_amounts, consent, waiting_since, created_at, updated_at) VALUES (?, ?, 'pay1', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`)
    .bind(id, generateSecureToken(), o.name, o.email, o.phone, JSON.stringify(o.answers), o.style, JSON.stringify(o.addons), o.total, JSON.stringify(o.payAmounts), o.consent, now, now, now)
    .run();
  await logEvent(db, id, "client", "הזמנה חדשה", null, now);
  return (await byId(db, id))!;
}

export const byId = (db: Db, id: string) => db.prepare(`SELECT * FROM site_orders WHERE id = ?`).bind(id).first<OrderRow>();
export const byToken = (db: Db, token: string) => db.prepare(`SELECT * FROM site_orders WHERE token = ?`).bind(token).first<OrderRow>();
export const listOrders = async (db: Db) => (await db.prepare(`SELECT * FROM site_orders ORDER BY updated_at DESC LIMIT 200`).bind().all<OrderRow>()).results;
export const listFiles = async (db: Db, orderId: string) => (await db.prepare(`SELECT * FROM site_order_files WHERE order_id = ? ORDER BY created_at`).bind(orderId).all<FileRow>()).results;
export const fileById = (db: Db, orderId: string, id: string) => db.prepare(`SELECT * FROM site_order_files WHERE order_id = ? AND id = ?`).bind(orderId, id).first<FileRow>();
export const listEvents = async (db: Db, orderId: string) => (await db.prepare(`SELECT at, who, what, detail FROM site_order_events WHERE order_id = ? ORDER BY at DESC, rowid DESC LIMIT 100`).bind(orderId).all<EventRow>()).results;
export const listPayments = async (db: Db, orderId: string) => (await db.prepare(`SELECT * FROM site_order_payments WHERE order_id = ? ORDER BY pulse`).bind(orderId).all<PaymentRow>()).results;

export async function logEvent(db: Db, orderId: string, who: "client" | "oded" | "system", what: string, detail: string | null, now: string): Promise<void> {
  await db.prepare(`INSERT INTO site_order_events (order_id, at, who, what, detail) VALUES (?, ?, ?, ?, ?)`).bind(orderId, now, who, what, detail).run();
}

const FIELDS = ["texts", "sketch_url", "full_url", "live_url", "note", "sketch_rounds", "full_rounds", "live_at", "build_started_at", "refund_due", "refunded_at", "files_purged_at", "answers"] as const;
type Patch = Partial<Pick<OrderRow, (typeof FIELDS)[number]>>;

/**
 * Moves an order one stage on. The UPDATE names the stage it expects to find, so two clicks (or a payment
 * notice that arrives twice) move it once: the second call gets null and sends no second email.
 */
export async function advance(db: Db, order: OrderRow, event: StageEvent, now: string, patch: Patch = {}): Promise<OrderRow | null> {
  const to = nextStage(order.stage, event);
  if (!to) return null;
  const keys = FIELDS.filter((k) => k in patch);
  const res = await db
    .prepare(`UPDATE site_orders SET stage = ?, waiting_since = ?, updated_at = ?, nudges = 0, on_hold = 0${keys.map((k) => `, ${k} = ?`).join("")} WHERE id = ? AND stage = ?`)
    .bind(to, now, now, ...keys.map((k) => patch[k] ?? null), order.id, order.stage)
    .run();
  return res.meta?.changes ? byId(db, order.id) : null;
}

export async function savePatch(db: Db, id: string, patch: Patch, now: string): Promise<void> {
  const keys = FIELDS.filter((k) => k in patch);
  if (!keys.length) return;
  await db.prepare(`UPDATE site_orders SET updated_at = ?${keys.map((k) => `, ${k} = ?`).join("")} WHERE id = ?`).bind(now, ...keys.map((k) => patch[k] ?? null), id).run();
}

/** Counts one AI call for the order; false when its allowance is used up. */
export async function spendAi(db: Db, id: string, max: number): Promise<boolean> {
  return !!(await db.prepare(`UPDATE site_orders SET ai_uses = ai_uses + 1 WHERE id = ? AND ai_uses < ?`).bind(id, max).run()).meta?.changes;
}

const NEVER_PAID = `stage IN ('pay1', 'stopped') AND NOT EXISTS (SELECT 1 FROM site_order_payments p WHERE p.order_id = site_orders.id AND p.status <> 'OPEN')`;
/** Orders without any payment, untouched since the given moment. */
export const unpaidSince = async (db: Db, before: string) =>
  (await db.prepare(`SELECT id FROM site_orders WHERE ${NEVER_PAID} AND waiting_since < ? AND (stage = 'stopped' OR updated_at < ?) LIMIT 100`).bind(before, before).all<{ id: string }>()).results;
/** The order, its log and its unpaid payment attempts. The condition is checked again here, so a paid order can never go. */
export async function deleteUnpaidOrder(db: Db, id: string): Promise<void> {
  const res = await db.prepare(`DELETE FROM site_orders WHERE id = ? AND ${NEVER_PAID}`).bind(id).run();
  if (!res.meta?.changes) return;
  await db.prepare(`DELETE FROM site_order_events WHERE order_id = ?`).bind(id).run();
  await db.prepare(`DELETE FROM site_order_payments WHERE order_id = ?`).bind(id).run();
}
