/**
 * Card and Bit clearing for every paid service of the site, through Invoice4U (28.12.2026).
 *
 * It only replaces the way the money is taken. The order itself is opened by the existing create-order route, which
 * decides product, price and coupon on the server, and the service is activated by the existing confirm-capture /
 * order-return routes. Those routes ask paypal.ts about the order, and paypal.ts asks here first (chargedOrder).
 *
 * Off until Oded turns it on at /admin/clearing, for the whole site or service by service. While off, the pay box is
 * exactly what it was. An order already opened here is still completed after the switch is turned off.
 */
import { isAdminAuthorized } from "./admin-session.ts";
import { createInvoice4uCheckout, findInvoice4uCharge, invoice4uMethods, invoice4uReady, invoice4uReference, type Invoice4uEnv } from "./invoice4u.ts";
import { checkRateLimit, clientIp, RATE_LIMIT_MESSAGE } from "./rate-limit-d1.ts";
import { documentName, RECEIPT_TABLE, runReceiptChecks } from "./receipt-check.ts";
import { DEFAULT_SERVICE_PRICES } from "./service-prices.ts";
import { esc } from "./site-orders/emails.ts";

interface Stmt {
  bind(...v: unknown[]): Stmt;
  run(): Promise<{ meta?: { changes?: number } }>;
  first<T = unknown>(): Promise<T | null>;
  all<T = unknown>(): Promise<{ results: T[] }>;
}
interface Db {
  prepare(sql: string): Stmt;
}
export interface ClearingEnv extends Invoice4uEnv {
  DB?: Db;
}
export interface ClearingDeps {
  /** to: "oded" is the owner's alert inbox, resolved by the caller. */
  send(mail: { to: string; subject: string; html: string }): Promise<unknown>;
  /** Runs one of the site's own routes inside the Worker: (req) => worker.fetch(req, env, ctx). */
  next(request: Request): Promise<Response>;
  now?: () => Date;
}

interface OrderRow {
  id: string;
  custom_id: string;
  amount: number;
  description: string;
  name: string | null;
  email: string | null;
  charged_at: string | null;
  payment_id: string | null;
  delivered?: number;
  receipt?: string | null;
  tries: number;
  note: string | null;
  created_at: string;
}
const TABLES = [
  `CREATE TABLE IF NOT EXISTS clearing_orders (id TEXT PRIMARY KEY, custom_id TEXT NOT NULL, amount REAL NOT NULL, description TEXT NOT NULL, name TEXT, email TEXT,
    charged_at TEXT, payment_id TEXT, tries INTEGER NOT NULL DEFAULT 0, note TEXT, created_at TEXT NOT NULL)`,
  // Every payment page that was opened for an order. Two pages can both be paid, so each is checked.
  `CREATE TABLE IF NOT EXISTS clearing_attempts (trace_id TEXT PRIMARY KEY, order_id TEXT NOT NULL, method TEXT NOT NULL, opened_at TEXT NOT NULL, charged INTEGER NOT NULL DEFAULT 0)`,
  `CREATE TABLE IF NOT EXISTS clearing_settings (name TEXT PRIMARY KEY, value TEXT NOT NULL)`,
  RECEIPT_TABLE,
];
const ready = new WeakSet<object>();
async function tables(db: Db) {
  if (ready.has(db)) return;
  for (const sql of TABLES) await db.prepare(sql).bind().run();
  ready.add(db);
}
const byId = (db: Db, id: string) => db.prepare(`SELECT * FROM clearing_orders WHERE id = ?`).bind(id).first<OrderRow>();
const setting = async (db: Db, name: string) => (await db.prepare(`SELECT value FROM clearing_settings WHERE name = ?`).bind(name).first<{ value: string }>())?.value ?? "";
const serviceOf = (customId: string) => customId.split(":")[0];
/** The service name as the buyer knows it. It is printed on the receipt. */
const titleOf = (o: { custom_id: string; description: string }) => {
  const n = Number(/ x(\d+)$/.exec(o.description)?.[1] ?? 1);
  return (DEFAULT_SERVICE_PRICES.find((s) => s.serviceId === serviceOf(o.custom_id))?.labelHe ?? o.description) + (n > 1 ? `, כמות ${n}` : "");
};
/** For the admin table: "קבלה 70001", or the problem in bold, or empty while it is still being checked. */
const receiptOf = (r?: string | null) => {
  const m = /^(\d+):(\d+)$/.exec(r ?? "");
  return m ? `${documentName(Number(m[1]))} ${m[2]}` : r ? `<strong>${esc(r)}</strong>` : "";
};
const ORDER_ID = /^[A-Z0-9]{10,32}$/;

/** The site's own payments table says whether the service was really opened; nothing here guesses it. */
const DELIVERED = `EXISTS (SELECT 1 FROM payments p WHERE p.paypal_order_id = clearing_orders.id AND p.status = 'COMPLETED')`;

/** On for a service = the key is set, the site switch is on, and the service itself is on. */
export async function clearingOn(env: ClearingEnv, serviceId: string): Promise<boolean> {
  if (!env.DB || !invoice4uReady(env)) return false;
  await tables(env.DB);
  return (await setting(env.DB, "site")) === "on" && (await setting(env.DB, `service:${serviceId}`)) === "on";
}

/** Called by paypal.ts for every order it opens, so the amount and product are known here from the server only. */
export async function rememberOrder(env: object, o: { id: string; customId?: string; amount: number; currency: string; description: string }): Promise<void> {
  const db = (env as ClearingEnv).DB;
  if (!db || !o.customId || o.currency !== "ILS" || !(o.amount > 0)) return;
  try {
    await tables(db);
    await db.prepare(`INSERT OR IGNORE INTO clearing_orders (id, custom_id, amount, description, created_at) VALUES (?, ?, ?, ?, ?)`).bind(o.id, o.customId, o.amount, o.description.slice(0, 120), new Date().toISOString()).run();
  } catch (e) {
    console.warn("[clearing] order not remembered", e instanceof Error ? e.message : e);
  }
}

/** Looks at Invoice4U's log for every page opened for this order. The first charge found is the payment. */
async function check(env: ClearingEnv, order: OrderRow, now: Date): Promise<OrderRow> {
  const db = env.DB!;
  const { results } = await db.prepare(`SELECT trace_id, opened_at FROM clearing_attempts WHERE order_id = ? AND charged = 0 ORDER BY opened_at`).bind(order.id).all<{ trace_id: string; opened_at: string }>();
  for (const a of results) {
    const c = await findInvoice4uCharge(env, { traceId: a.trace_id, openedAt: a.opened_at, now: now.getTime() });
    if (!c) continue;
    const mine = await db.prepare(`UPDATE clearing_attempts SET charged = 1 WHERE trace_id = ? AND charged = 0`).bind(a.trace_id).run();
    if (!mine.meta?.changes) continue;
    const wrong = c.currency !== "ILS" || Math.abs(c.amount - order.amount) > 0.05;
    if (wrong) await addNote(db, order.id, `נגבו ${c.amount} ${c.currency} במקום ${order.amount} ₪. השירות לא נפתח`);
    else {
      const first = await db.prepare(`UPDATE clearing_orders SET charged_at = ?, payment_id = ? WHERE id = ? AND charged_at IS NULL`).bind(now.toISOString(), c.paymentId || a.trace_id, order.id).run();
      if (!first.meta?.changes) await addNote(db, order.id, "שולם פעמיים. צריך להחזיר תשלום אחד");
    }
  }
  return (await byId(db, order.id))!;
}
const addNote = (db: Db, id: string, note: string) => db.prepare(`UPDATE clearing_orders SET note = CASE WHEN note IS NULL THEN ? ELSE note || '. ' || ? END WHERE id = ?`).bind(note, note, id).run();

export interface ChargedOrder {
  id: string;
  status: string;
  amount?: { currencyCode: string; value: string };
  captureId?: string;
  customId?: string;
  payerEmail?: string;
  payerName?: string;
}
/** For paypal.ts: the order as paid here, or null = not paid here, ask PayPal as always. */
export async function chargedOrder(env: object, id: string): Promise<ChargedOrder | null> {
  const e = env as ClearingEnv;
  if (!e.DB || !ORDER_ID.test(id)) return null;
  let o: OrderRow | null;
  try {
    await tables(e.DB);
    o = await byId(e.DB, id);
  } catch {
    return null;
  }
  if (!o?.charged_at) return null;
  return { id, status: "COMPLETED", amount: { currencyCode: "ILS", value: o.amount.toFixed(2) }, captureId: `I4U-${o.payment_id}`, customId: o.custom_id, payerEmail: o.email ?? undefined, payerName: o.name ?? undefined };
}

const API = "/api/clearing";
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" } });
const fail = (error: string, status = 400) => json({ ok: false, error }, status);
const line = (v: unknown, max: number) => (typeof v === "string" ? v.replace(/[\u0000-\u001f<>]/g, " ").trim().slice(0, max) : "");

export async function handleClearing(request: Request, env: ClearingEnv, deps: ClearingDeps): Promise<Response | null> {
  const url = new URL(request.url);
  const admin = url.pathname === "/admin/clearing";
  if (!admin && !url.pathname.startsWith(`${API}/`)) return null;
  if (!env.DB) return fail("השירות לא זמין כרגע.", 503);
  const path = url.pathname.slice(API.length);
  if (request.method !== "GET" && path !== "/callback" && request.headers.get("Origin") !== url.origin) return fail("בקשה לא מורשית.", 403);
  await tables(env.DB);
  const now = deps.now?.() ?? new Date();
  try {
    if (admin) return await adminPage(request, url, env);
    if (request.method === "GET" && path === "/config") {
      const on = await clearingOn(env, line(url.searchParams.get("service"), 60));
      return json({ on, methods: on ? invoice4uMethods(env) : [] });
    }
    if (request.method === "GET" && path === "/status") {
      const id = url.searchParams.get("id") ?? "";
      const o = ORDER_ID.test(id) ? await byId(env.DB, id) : null;
      if (!o) return fail("ההזמנה לא נמצאה.", 404);
      if ((await checkRateLimit(env.DB as any, `clearing-status:${clientIp(request)}`, 90, 900)).limited) return fail(RATE_LIMIT_MESSAGE, 429);
      return json({ ok: true, paid: !!(o.charged_at ?? (await check(env, o, now)).charged_at) });
    }
    if (request.method === "POST" && path === "/callback") {
      const id = await invoice4uReference(request);
      const o = ORDER_ID.test(id) ? await byId(env.DB, id) : null;
      if (!o) return fail("לא נמצא.", 404);
      // The notice is only a hint to look now. Delivery is done by the buyer's own page, or by the sweep.
      if (!o.charged_at) await check(env, o, now);
      return json({ ok: true });
    }
    if (request.method === "POST" && path === "/open") return await open(request, url, env, now);
    return fail("לא נמצא.", 404);
  } catch (e) {
    console.error("[clearing]", e instanceof Error ? e.message : e);
    return fail("חברת הסליקה לא ענתה, ולא חויבת. נסו שוב בעוד רגע, או שלמו ב-PayPal.", 502);
  }
}

async function open(request: Request, url: URL, env: ClearingEnv, now: Date): Promise<Response> {
  const db = env.DB!;
  if ((await checkRateLimit(db as any, `clearing-open:${clientIp(request)}`, 15, 3600)).limited) return fail(RATE_LIMIT_MESSAGE, 429);
  const b = ((await request.json().catch(() => null)) ?? {}) as Record<string, unknown>;
  const id = line(b.orderId, 40);
  let o = ORDER_ID.test(id) ? await byId(db, id) : null;
  if (!o || now.getTime() - Date.parse(o.created_at) > 3 * 3_600_000) return fail("ההזמנה פגה. רעננו את העמוד ונסו שוב.", 404);
  if (!(await clearingOn(env, serviceOf(o.custom_id)))) return fail("התשלום בכרטיס סגור כרגע. אפשר לשלם ב-PayPal.", 409);
  const name = line(b.name, 80), phone = line(b.phone, 20), email = line(b.email, 120).toLowerCase();
  if (name.length < 2) return fail("חסר שם מלא.");
  if (!/^[+\d][\d\s-]{7,18}$/.test(phone)) return fail("מספר הטלפון לא תקין.");
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) return fail("כתובת המייל לא תקינה.");
  const method = b.method === "bit" ? "bit" : "card";
  if (!invoice4uMethods(env).includes(method)) return fail("אמצעי התשלום הזה לא זמין.");
  // Only a page of this site, never an address from the browser.
  const back = line(b.back, 200);
  if (!/^\/(?!\/)[\w\-./%֐-׿]*$/.test(back)) return fail("בקשה לא תקינה.");
  if (!o.charged_at) o = await check(env, o, now);
  if (o.charged_at) return fail("ההזמנה הזו כבר שולמה. רעננו את העמוד.", 409);
  await db.prepare(`UPDATE clearing_orders SET name = ?, email = ? WHERE id = ?`).bind(name, email, id).run();
  const page = await createInvoice4uCheckout(env, { amount: o.amount, description: titleOf(o), reference: id, name, phone, email, method, returnUrl: `${url.origin}${back}?clearing=${id}`, callbackUrl: `${url.origin}${API}/callback` });
  await db.prepare(`INSERT INTO clearing_attempts (trace_id, order_id, method, opened_at) VALUES (?, ?, ?, ?)`).bind(page.traceId, id, method, now.toISOString()).run();
  return json({ ok: true, url: page.url });
}

/**
 * From the every-minute cron. Finds orders that were paid while the buyer closed the tab, and delivers them through the
 * site's own order-return route. After five tries Oded is told, once. Nothing is ever charged here.
 */
export async function runClearingSweep(env: ClearingEnv, deps: ClearingDeps, origin = "https://al-haasfalt.com"): Promise<{ found: number; delivered: number; alerts: number }> {
  const out = { found: 0, delivered: 0, alerts: 0 };
  if (!env.DB || !invoice4uReady(env)) return out;
  const db = env.DB;
  await tables(db);
  const now = deps.now?.() ?? new Date();
  const ago = (min: number) => new Date(now.getTime() - min * 60_000).toISOString();
  // Pages opened 4 to 90 minutes ago and not paid yet as far as we know. Few by nature, and capped.
  const waiting = await db.prepare(`SELECT o.* FROM clearing_orders o WHERE o.charged_at IS NULL AND EXISTS (SELECT 1 FROM clearing_attempts a WHERE a.order_id = o.id AND a.opened_at BETWEEN ? AND ?) LIMIT 10`).bind(ago(90), ago(4)).all<OrderRow>();
  if (now.getUTCMinutes() % 5 === 0) for (const o of waiting.results) if ((await check(env, o, now).catch(() => o)).charged_at) out.found++;
  const stuck = await db.prepare(`SELECT * FROM clearing_orders WHERE charged_at IS NOT NULL AND charged_at < ? AND tries < 6 AND NOT ${DELIVERED} LIMIT 5`).bind(ago(3)).all<OrderRow>();
  for (const o of stuck.results) {
    await db.prepare(`UPDATE clearing_orders SET tries = tries + 1 WHERE id = ?`).bind(o.id).run();
    // The sixth look comes a minute after the fifth try: still not opened, so a person has to look.
    if (o.tries === 5) {
      await addNote(db, o.id, "שולם, אבל השירות לא נפתח");
      continue;
    }
    const res = await deps.next(new Request(`${origin}/order/success?token=${o.id}`)).catch(() => null);
    if (res && res.status < 400) out.delivered++;
  }
  const alerts = await db.prepare(`SELECT * FROM clearing_orders WHERE note IS NOT NULL AND id NOT IN (SELECT substr(name, 6) FROM clearing_settings WHERE name LIKE 'told:%') LIMIT 5`).bind().all<OrderRow>();
  for (const o of alerts.results) {
    const label = DEFAULT_SERVICE_PRICES.find((s) => s.serviceId === serviceOf(o.custom_id))?.labelHe ?? serviceOf(o.custom_id);
    await deps.send({ to: "oded", subject: `[סליקה] צריך טיפול: ${label}, ${o.amount} ₪`, html: `<div dir="rtl"><p>${esc(o.note!)}</p><p>הזמנה ${o.id}, ${esc(o.name ?? "")}, ${esc(o.email ?? "")}</p><p>לא מחייבים את הלקוח שוב. בודקים את העסקה ב-Invoice4U.</p></div>` });
    await db.prepare(`INSERT OR IGNORE INTO clearing_settings (name, value) VALUES (?, 'yes')`).bind(`told:${o.id}`).run();
    out.alerts++;
  }
  // The receipt is checked apart from the money: nothing above depends on it.
  await runReceiptChecks(env, deps).catch((e) => console.warn("[receipt-check]", e instanceof Error ? e.message : "failed"));
  return out;
}

/* ---------- Oded ---------- */
async function adminPage(request: Request, url: URL, env: ClearingEnv): Promise<Response> {
  const db = env.DB!;
  if (!(await isAdminAuthorized(db as any, request))) return Response.redirect(`${url.origin}/admin/login?next=/admin/clearing`, 302);
  if (request.method === "POST") {
    const f = await request.formData();
    const name = String(f.get("name")), known = name === "site" || DEFAULT_SERVICE_PRICES.some((s) => `service:${s.serviceId}` === name);
    if (known) await db.prepare(`INSERT INTO clearing_settings (name, value) VALUES (?, ?) ON CONFLICT(name) DO UPDATE SET value = excluded.value`).bind(name, f.get("to") === "on" ? "on" : "off").run();
    return Response.redirect(`${url.origin}/admin/clearing`, 303);
  }
  const set = new Map((await db.prepare(`SELECT name, value FROM clearing_settings`).bind().all<{ name: string; value: string }>()).results.map((r) => [r.name, r.value]));
  const paid = (await db.prepare(`SELECT *, ${DELIVERED} AS delivered, (SELECT coalesce(r.problem, r.doc_type || ':' || r.doc_number) FROM receipt_checks r WHERE r.order_id = clearing_orders.id AND r.status <> 'wait' ORDER BY r.status LIMIT 1) AS receipt FROM clearing_orders WHERE charged_at IS NOT NULL OR note IS NOT NULL ORDER BY created_at DESC LIMIT 60`).bind().all<OrderRow>()).results;
  const key = invoice4uReady(env), on = set.get("site") === "on";
  const flip = (name: string, isOn: boolean, what: string) => `<form method="post"><input type="hidden" name="name" value="${name}"><input type="hidden" name="to" value="${isOn ? "off" : "on"}"><button class="${isOn ? "on" : ""}" aria-label="${isOn ? "לסגור" : "לפתוח"}: ${what}">${isOn ? "פתוח, לסגור" : "סגור, לפתוח"}</button></form>`;
  const ok = new Set(paid.filter((o) => o.delivered && !o.note).map((o) => serviceOf(o.custom_id)));
  const when = (iso: string) => new Date(iso).toLocaleString("he-IL", { timeZone: "Asia/Jerusalem", dateStyle: "short", timeStyle: "short" });
  const body = `<h1>סליקה בכרטיס ובביט</h1>
<div class="now"><p>${key ? `המפתח של Invoice4U מוגדר, ${env.I4U_ENV === "live" ? "מסוף אמיתי" : "סביבת בדיקה, בלי כסף אמיתי"}. אמצעי תשלום: ${invoice4uMethods(env).map((m) => (m === "bit" ? "ביט" : "כרטיס")).join(", ")}.` : "המפתח של Invoice4U חסר או לא תקין. כל האתר נשאר על PayPal."}</p>
<p><strong>מתג ראשי:</strong> ${on ? "פתוח" : "סגור"}. כשהוא סגור, כל השירותים חוזרים ל-PayPal מיד.</p>${flip("site", on, "כל האתר")}</div>
<h2>שירותים</h2><p>פותחים שירות אחרי שבדקתם אותו. "אומת" מופיע אחרי תשלום אחד שעבר ופתח את השירות.</p>
<table><tr><th>שירות</th><th>מחיר</th><th>אומת</th><th></th></tr>${DEFAULT_SERVICE_PRICES.map((s) => `<tr><td>${esc(s.labelHe)}</td><td>${s.amountIls} ₪</td><td>${ok.has(s.serviceId) ? "כן" : ""}</td><td>${flip(`service:${s.serviceId}`, set.get(`service:${s.serviceId}`) === "on", esc(s.labelHe))}</td></tr>`).join("")}</table>
<h2>תשלומים אחרונים</h2>${paid.length ? `<table>${paid.map((o) => `<tr><td>${when(o.created_at)}</td><td>${esc(titleOf(o))}</td><td>${o.amount} ₪</td><td>${esc(o.name ?? "")}</td><td>${o.note ? `<strong>${esc(o.note)}</strong>` : o.delivered ? "שולם ונפתח" : "שולם, השירות נפתח עכשיו"}</td><td>${receiptOf(o.receipt)}</td></tr>`).join("")}</table>` : "<p>עוד אין.</p>"}`;
  return new Response(`<!doctype html><html lang="he" dir="rtl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="robots" content="noindex, nofollow"><title>סליקה</title><style>*{box-sizing:border-box}body{margin:0;color:#222120;font:17px/1.55 Assistant,Arial,sans-serif}main{max-width:980px;margin:auto;padding:28px 16px 80px}h1{margin:0 0 16px;font-size:34px}h2{margin:40px 0 6px}.now{padding:20px 24px;background:#e4e3de;border-top:4px solid #222120}p{margin:0 0 12px}table{width:100%;border-collapse:collapse}td,th{padding:10px 8px;border-top:1px solid #cfcdc6;text-align:start}button{min-height:44px;padding:0 18px;border:2px solid #3f4a28;border-radius:6px;background:#fff;color:#3f4a28;font:inherit;font-weight:700;cursor:pointer}button.on{background:#3f4a28;color:#fff}form{margin:0}@media(max-width:640px){th{display:none}td{display:inline-block;border:0;padding:4px 6px}tr{display:block;padding:12px 0;border-top:1px solid #cfcdc6}}</style></head><body><main>${body}</main></body></html>`, { headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store" } });
}
