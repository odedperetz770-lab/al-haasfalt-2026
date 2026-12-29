/** Site-wide clearing against real SQLite, a fake PayPal and a fake Invoice4U. */
import assert from "node:assert/strict";
import { DatabaseSync } from "node:sqlite";
import { chargedOrder, clearingOn, handleClearing, runClearingSweep } from "./clearing.ts";
import { capturePayPalOrder, createCheckoutOrder, fetchOrderDetails } from "./paypal.ts";

const sqlite = new DatabaseSync(":memory:");
sqlite.exec(`CREATE TABLE admin_sessions (token TEXT, created_at TEXT, expires_at TEXT); CREATE TABLE payments (paypal_order_id TEXT, status TEXT)`);
sqlite.prepare(`INSERT INTO admin_sessions VALUES ('adm','x','2999-01-01')`).run();
const DB: any = {
  prepare(sql: string) {
    let a: any[] = [];
    const st = { bind(...v: any[]) { a = v; return st; }, async run() { return { meta: { changes: Number(sqlite.prepare(sql).run(...a).changes) } }; }, async first() { return sqlite.prepare(sql).get(...a) ?? null; }, async all() { return { results: sqlite.prepare(sql).all(...a) }; } };
    return st;
  },
};
let seq = 0, trace = 0, paypalLookups = 0;
const log: any[] = [];
let sentSum = 0, sentDoc: any[] = [];
let returnUrl = "";
globalThis.fetch = (async (url: any, init: any) => {
  const u = String(url), J = (b: unknown) => new Response(JSON.stringify(b), { headers: { "Content-Type": "application/json" } });
  if (u.includes("/oauth2/token")) return J({ access_token: "t", expires_in: 3000 });
  if (u.endsWith("/v2/checkout/orders")) return J({ id: `ORDER${String(++seq).padStart(12, "0")}`, links: [] });
  if (u.includes("/v2/checkout/orders/")) { paypalLookups++; return J({ id: "x", status: "CREATED", purchase_units: [{}] }); }
  if (u.endsWith("ProcessApiRequestV2")) { const r = JSON.parse(init.body).request; sentSum = r.Sum; sentDoc = [r.Description, r.DocHeadline]; returnUrl = r.ReturnUrl; return J({ d: { Errors: null, ClearingRedirectUrl: "https://pay.test/x", OpenInfo: [{ Key: "ClearingTraceId", Value: `T${++trace}` }] } }); }
  if (u.endsWith("GetClearingLogByParams")) return J({ d: log });
  throw new Error(u);
}) as any;

const env: any = { DB, PAYPAL_CLIENT_ID: "c", PAYPAL_CLIENT_SECRET: "s", I4U_API_KEY: "00000000-0000-0000-0000-000000000000", I4U_ENV: "live" };
const O = "https://al-haasfalt.com";
let clock = new Date();
const mails: any[] = [], delivered: string[] = [];
let deliver = true;
const deps = {
  now: () => clock,
  send: async (m: any) => void mails.push(m),
  next: async (r: Request) => { const id = new URL(r.url).searchParams.get("token")!; delivered.push(id); if (deliver) sqlite.prepare(`INSERT INTO payments VALUES (?, 'COMPLETED')`).run(id); return new Response("", { status: deliver ? 200 : 500 }); },
};
const call = async (method: string, path: string, body?: any, headers: any = {}) => {
  const r = (await handleClearing(new Request(O + path, { method, headers: { Origin: O, "CF-Connecting-IP": "1.1.1.1", ...headers }, body: body instanceof URLSearchParams ? body : body && JSON.stringify(body) }), env, deps))!;
  return { status: r.status, body: r.headers.get("Content-Type")?.includes("json") ? ((await r.json()) as any) : null };
};
const flip = (name: string, to: string, cookie = "admin_session=adm") => call("POST", "/admin/clearing", new URLSearchParams({ name, to }), { Cookie: cookie });
const order = (custom: string, amount: string) => createCheckoutOrder(env, { amount, currency: "ILS", description: "כל מכתב ומכתב", customId: custom });
const who = { name: "לקוחה", phone: "052-1234567", email: "client@example.com", back: "/documents/letters/" };
const charge = (t: string, amount: number, extra = {}) => log.push({ IsSuccess: true, Amount: amount, Currency: 1, PaymentId: `P${t}`, ClearingTraceId: t, ...extra });

// closed until opened, by Oded only, for the site and for the service
assert.equal(await handleClearing(new Request(`${O}/api/paypal/config`), env, deps), null);
assert.equal((await call("GET", "/api/clearing/config?service=doc_document")).body.on, false);
await flip("site", "on", "admin_session=nope");
assert.equal(await clearingOn(env, "doc_document"), false);
await flip("site", "on");
assert.equal(await clearingOn(env, "doc_document"), false, "a service that was not opened stays on PayPal");
const o1 = await order("doc_document:1::::p20261203", "25.00");
assert.equal((await call("POST", "/api/clearing/open", { orderId: o1.id, ...who })).status, 409);
await flip("service:doc_document", "on");
await flip("service:made_up", "on");
assert.equal(sqlite.prepare(`SELECT COUNT(*) n FROM clearing_settings WHERE name LIKE '%made_up'`).get()!.n, 0);
assert.deepEqual((await call("GET", "/api/clearing/config?service=doc_document")).body, { on: true, methods: ["card"] });

// the amount is the server's; bad input and strangers get nowhere
const bad = async (b: any, h = {}) => (await call("POST", "/api/clearing/open", { orderId: o1.id, ...who, ...b }, h)).status;
assert.equal(await bad({}, { Origin: "https://evil.test" }), 403);
assert.equal(await bad({ orderId: "ORDER999999999999" }), 404);
assert.equal(await bad({ phone: "1" }), 400);
assert.equal(await bad({ method: "bit" }), 400, "bit only when configured");
for (const back of ["https://evil.test/", "//evil.test/", "/a?x=1", "javascript:1"]) assert.equal(await bad({ back }), 400, back);
const opened = await call("POST", "/api/clearing/open", { orderId: o1.id, ...who, amount: 1 });
assert.equal(opened.body.url, "https://pay.test/x");
assert.equal(sentSum, 25);
assert.equal(returnUrl, `${O}/documents/letters/?clearing=${o1.id}`);

// not paid: status says so, and the site's routes still ask PayPal
assert.equal((await call("GET", `/api/clearing/status?id=${o1.id}`)).body.paid, false);
await call("POST", "/api/clearing/callback", new URLSearchParams({ Data: JSON.stringify({ Success: "True", OrderIdClientUsage: o1.id }) }), { Origin: "" });
assert.equal(await chargedOrder(env, o1.id), null, "a notice that lies opens nothing");
await fetchOrderDetails(env, o1.id);
assert.equal(paypalLookups, 1);

// paid: the existing routes see a completed order with the server's product and price, and PayPal is not asked
charge("T1", 25);
assert.equal((await call("GET", `/api/clearing/status?id=${o1.id}`)).body.paid, true);
const seen = await fetchOrderDetails(env, o1.id);
assert.deepEqual([seen.status, seen.amount, seen.customId, seen.payerEmail], ["COMPLETED", { currencyCode: "ILS", value: "25.00" }, "doc_document:1::::p20261203", who.email]);
assert.equal((await capturePayPalOrder(env, o1.id)).captureId, "I4U-PT1");
assert.equal(paypalLookups, 1);
assert.equal(await bad({}), 409, "already paid");

// closed tab: delivered by the sweep, once
const later = (min: number) => (clock = new Date(clock.getTime() + min * 60_000));
await runClearingSweep(env, deps);
assert.equal(delivered.length, 0, "the buyer's page gets three minutes first");
later(4);
await runClearingSweep(env, deps);
await runClearingSweep(env, deps);
assert.deepEqual(delivered, [o1.id]);
assert.equal(mails.length, 0);

// wrong sum opens nothing and tells Oded once; a second charge tells him too
const o2 = await order("doc_document:1::::p20261203", "25.00");
sqlite.prepare("UPDATE clearing_orders SET created_at = ? WHERE id = ?").run(clock.toISOString(), o2.id);
await call("POST", "/api/clearing/open", { orderId: o2.id, ...who });
charge("T2", 5);
assert.equal((await call("GET", `/api/clearing/status?id=${o2.id}`)).body.paid, false);
assert.equal(await chargedOrder(env, o2.id), null);
await runClearingSweep(env, deps);
await runClearingSweep(env, deps);
assert.equal(mails.length, 1);
assert.ok(mails[0].html.includes("5 ILS במקום 25"));
const o3 = await order("doc_document:1::::p20261203", "25.00");
sqlite.prepare("UPDATE clearing_orders SET created_at = ? WHERE id = ?").run(clock.toISOString(), o3.id);
await call("POST", "/api/clearing/open", { orderId: o3.id, ...who });
await call("POST", "/api/clearing/open", { orderId: o3.id, ...who });
charge("T3", 25); charge("T4", 25);
await call("GET", `/api/clearing/status?id=${o3.id}`);
await runClearingSweep(env, deps);
assert.ok(mails[1].html.includes("שולם פעמיים"));

// paid, but the site keeps failing to open the service: five tries, then a person
deliver = false; delivered.length = 0;
for (let i = 0; i < 9; i++) { later(4); await runClearingSweep(env, deps); }
assert.equal(delivered.length, 5);
assert.equal(mails.length, 2, "one alert per order");
assert.ok(String(sqlite.prepare("SELECT note FROM clearing_orders WHERE id = ?").get(o3.id)!.note).includes("השירות לא נפתח"));

// the document: the service name in Hebrew; the exempt dealer's receipt (logged as 0) is fine, a tax invoice or nothing is not
env.I4U_DOCS = "on";
for (const [i, [doc, note]] of ([[0, null], [2, null], [3, "מסמך מסוג 3"], [null, "לא הופקה קבלה"]] as const).entries()) {
  const x = await createCheckoutOrder(env, { amount: "25.00", currency: "ILS", description: i ? "doc_document x1" : "doc_document x2", customId: "doc_document:1::::p20261203" });
  sqlite.prepare("UPDATE clearing_orders SET created_at = ? WHERE id = ?").run(clock.toISOString(), x.id);
  assert.equal((await handleClearing(new Request(O + "/api/clearing/open", { method: "POST", headers: { Origin: O, "CF-Connecting-IP": "2.2.2.2" }, body: JSON.stringify({ orderId: x.id, ...who }) }), env, deps))!.status, 200);
  const name = "כל מכתב ומכתב" + (i ? "" : ", כמות 2");
  assert.deepEqual(sentDoc, [name, name]);
  charge(`T${trace}`, 25, doc === null ? {} : { IsDocumentCreated: true, CreateDocumentType: doc });
  await call("GET", `/api/clearing/status?id=${x.id}`);
  const got = sqlite.prepare("SELECT note FROM clearing_orders WHERE id = ?").get(x.id)!.note as string | null;
  assert.ok(note ? got?.includes(note) : got === null, String(got));
}
env.I4U_DOCS = undefined;

// turned off: new payments go to PayPal at once, money already taken still counts
await flip("site", "off");
assert.equal((await call("GET", "/api/clearing/config?service=doc_document")).body.on, false);
assert.equal((await chargedOrder(env, o1.id))!.status, "COMPLETED");
// a site without the table or the key behaves as before
assert.equal(await chargedOrder({}, o1.id), null);
assert.equal(await clearingOn({ DB } as any, "doc_document"), false);
console.log("ok");
