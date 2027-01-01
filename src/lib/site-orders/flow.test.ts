/** The whole road against a real SQLite and a fake bucket: order → 3 payments → live, plus the ways it can go wrong. */
import assert from "node:assert/strict";
import { DatabaseSync } from "node:sqlite";
import { handleSiteOrders, runSiteOrdersDaily } from "./index.ts";
import { activeProvider, settle } from "./payments.ts";
import { byToken } from "./db.ts";

const sqlite = new DatabaseSync(":memory:");
sqlite.exec(`CREATE TABLE admin_sessions (token TEXT, created_at TEXT, expires_at TEXT)`);
sqlite.prepare(`INSERT INTO admin_sessions VALUES ('adm', 'x', '2999-01-01')`).run();
const DB: any = {
  prepare(sql: string) {
    let args: any[] = [];
    const st = {
      bind(...v: any[]) { args = v; return st; },
      async run() { return { meta: { changes: Number(sqlite.prepare(sql).run(...args).changes) } }; },
      async first() { return sqlite.prepare(sql).get(...args) ?? null; },
      async all() { return { results: sqlite.prepare(sql).all(...args) }; },
    };
    return st;
  },
};
const objects = new Map<string, number>();
const EVIDENCE_FILES: any = {
  async createMultipartUpload() { return { uploadId: "u" }; },
  resumeMultipartUpload(key: string) {
    return {
      async uploadPart(n: number, body: ArrayBuffer) { return { partNumber: n, etag: `e${n}-${body.byteLength}` }; },
      async complete(parts: any[]) { objects.set(key, parts.length); return { size: 1 }; },
      async abort() {},
    };
  },
  async get(key: string) { return objects.has(key) ? { body: new Response("x").body, size: 1 } : null; },
  async delete(key: string) { objects.delete(key); },
};
globalThis.fetch = (async () => new Response("", { status: 404 })) as any;

let clock = Date.parse("2026-12-28T10:00:00Z");
const mails: { to: string; subject: string; html: string }[] = [];
const deps = { send: async (m: any) => void mails.push(m), now: () => new Date(clock) };
const HOST = "https://preview.test";
const env: any = { DB, EVIDENCE_FILES, SITE_ORDERS_PAYMENTS: "simulation" };
async function call(method: string, path: string, o: { token?: string; body?: any; raw?: ArrayBuffer; origin?: string; env?: any; host?: string } = {}) {
  const host = o.host ?? HOST;
  const res = await handleSiteOrders(
    new Request(host + "/api/site-orders" + path, {
      method,
      headers: { ...(o.origin === "" ? {} : { Origin: o.origin ?? host }), ...(o.token ? { Authorization: `Bearer ${o.token}` } : {}), "CF-Connecting-IP": "1.1.1.1" },
      body: o.raw ?? (o.body === undefined ? undefined : JSON.stringify(o.body)),
    }),
    o.env ?? env,
    deps,
  );
  return { status: res!.status, ...((await res!.json()) as any) };
}
async function admin(fields: Record<string, string>, id: string, cookie = "admin_session=adm") {
  const form = new URLSearchParams(fields);
  const res = await handleSiteOrders(new Request(`${HOST}/admin/site-orders?id=${id}`, { method: "POST", headers: { Origin: HOST, Cookie: cookie, "Content-Type": "application/x-www-form-urlencoded" }, body: form }), env, deps);
  return decodeURIComponent(res!.headers.get("Location") ?? "");
}
const last = (to: string) => mails.filter((m) => m.to === to).at(-1)!;

const order = {
  answers: { what: "מספרה לגברים", bizName: "המספרה של דני", reach: "visit", place: "הרצל 5, חיפה", goal: "call", special: "<b>תספורת</b>", feel: "clinic", photos: "yes" },
  name: "דני כהן", email: "dani@example.com", phone: "050-1234567", style: "clinic", addons: ["images", "hack"], consent: true, total: 1,
};

// other paths are not ours; strangers get nothing
assert.equal(await handleSiteOrders(new Request(`${HOST}/api/paypal/config`), env, deps), null);
assert.equal((await call("POST", "/", { body: order, origin: "https://evil.test" })).status, 403);
assert.equal((await call("POST", "/", { body: { ...order, consent: false } })).status, 400);
assert.equal((await call("POST", "/", { body: { ...order, email: "x" } })).status, 400);
assert.equal((await call("GET", "/project", { token: "f".repeat(64) })).status, 404);

const made = await call("POST", "/", { body: order });
assert.equal(made.ok, true);
const T = made.token;
let p = (await call("GET", "/project", { token: T })).project;
assert.equal(p.total, 1348, "the price is ours, not the browser's");
assert.deepEqual(p.amounts, [450, 449, 449]);
assert.equal(p.stage, "pay1");
assert.ok(last("dani@example.com").html.includes(`#${T}`));
assert.ok(!last("oded").html.includes(T), "the owner's alert does not carry the client's key");

// nothing moves without its turn
assert.equal((await call("POST", "/file", { token: T, body: { name: "a.jpg", type: "image/jpeg", size: 4 } })).status, 409);
assert.equal((await call("POST", "/approve", { token: T })).status, 409);

// closed payments: a button that charges nobody and says so; simulation can never run on the real domain
const closed = await call("POST", "/pay", { token: T, body: { method: "bit", agree: true }, env: { ...env, SITE_ORDERS_PAYMENTS: undefined } });
assert.equal(closed.closed, true);
assert.equal(activeProvider({ SITE_ORDERS_PAYMENTS: "simulation" }, "al-haasfalt.com", true), null);
assert.equal(activeProvider({ SITE_ORDERS_PAYMENTS: "simulation" }, "www.al-haasfalt.com", true), null);
assert.equal((await call("GET", "/project", { token: T })).project.stage, "pay1");

assert.equal((await call("POST", "/pay", { token: T, body: { method: "card" } })).status, 400, "no payment without approving the stage");
const pay = async () => {
  const r = await call("POST", "/pay", { token: T, body: { method: "card", agree: true } });
  const id = new URL(r.redirect).searchParams.get("paid")!;
  return { id, r: await call("POST", "/paid", { token: T, body: { id } }) };
};
assert.equal((await call("POST", "/paid", { token: T, body: { id: "made-up" } })).status, 404);
// the provider says a different amount arrived → the order stays put
{
  const r = await call("POST", "/pay", { token: T, body: { method: "card", agree: true } });
  const row = (await byToken(DB, T))!;
  const cheat: any = { id: "x", methods: ["card"], confirm: async () => ({ paid: true, amount: 5, currency: "ILS" }) };
  assert.deepEqual(await settle(DB, cheat, row, new URL(r.redirect).searchParams.get("paid")!, "now"), { ok: false, reason: "mismatch" });
}
let n = mails.length;
const first = await pay();
assert.equal(first.r.project.stage, "materials");
assert.equal(mails.length, n + 2);
await call("POST", "/paid", { token: T, body: { id: first.id } });
assert.equal(mails.length, n + 2, "the same payment twice: one move, no second email");
assert.deepEqual((await call("GET", "/project", { token: T })).project.paid, [0]);

// files: real jpeg passes, a program called .jpg does not, a big file arrives in parts and can continue
const jpg = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 0, 16, 0x4a, 0x46, 0x49, 0x46, 0, 1]);
let f = await call("POST", "/file", { token: T, body: { name: "../../shop.jpg", type: "image/jpeg", size: jpg.length } });
assert.equal((await call("PUT", `/file?id=${f.id}&n=1`, { token: T, raw: jpg.buffer })).ok, true);
assert.equal((await call("POST", `/file/done?id=${f.id}`, { token: T })).name, "....shop.jpg");
f = await call("POST", "/file", { token: T, body: { name: "x.jpg", type: "image/jpeg", size: 4 } });
assert.equal((await call("PUT", `/file?id=${f.id}&n=1`, { token: T, raw: new Uint8Array([0x4d, 0x5a, 1, 2]).buffer })).status, 400);
const big = 8 * 1048576 + 5;
const head = new Uint8Array(8 * 1048576);
head.set([0, 0, 0, 0x18, 0x66, 0x74, 0x79, 0x70, 0x6d, 0x70, 0x34, 0x32]);
f = await call("POST", "/file", { token: T, body: { name: "v.mp4", type: "video/mp4", size: big } });
assert.equal((await call("PUT", `/file?id=${f.id}&n=1`, { token: T, raw: head.buffer })).ok, true);
assert.equal((await call("POST", `/file/done?id=${f.id}`, { token: T })).status, 409);
const again = await call("POST", "/file", { token: T, body: { name: "v.mp4", type: "video/mp4", size: big } });
assert.deepEqual([again.id, again.have], [f.id, [1]]);
const mats = { headline: "כ", about: "א", services: [], searches: [], phone: "050", rightsOk: true, reviews: "" };
assert.equal((await call("POST", "/materials", { token: T, body: mats })).status, 409, "a file is still on its way");
assert.equal((await call("PUT", `/file?id=${f.id}&n=2`, { token: T, raw: new Uint8Array(5).buffer })).ok, true);
assert.equal((await call("POST", `/file/done?id=${f.id}`, { token: T })).ok, true);
assert.equal((await call("POST", "/materials", { token: T, body: { ...mats, rightsOk: false } })).status, 400);
assert.equal((await call("POST", "/materials", { token: T, body: { ...mats, reviews: "מעולה" } })).status, 400);

// reminders: day 3 once, day 7 once, day 14 hold, then silence
const day = 86_400_000;
const start = clock;
const daily = (d: number) => { clock = start + d * day; return runSiteOrdersDaily(env, deps, HOST); };
assert.equal((await daily(1)).reminded, 0);
assert.equal((await daily(6)).reminded, 0);
assert.equal((await daily(7)).reminded, 1);
assert.equal((await daily(7)).reminded, 0);
assert.equal((await daily(14)).reminded, 1);
assert.equal((await daily(21)).held, 1);
assert.deepEqual(await daily(30), { reminded: 0, held: 0, purged: 0, deleted: 0 });

p = (await call("POST", "/materials", { token: T, body: mats })).project;
assert.equal(p.stage, "sketch_work");
const id = p.id;

// Oded's side
assert.match(await admin({ act: "show", url: "https://s.test/" }, id, "admin_session=nope"), /admin\/login/);
assert.match(await admin({ act: "show", url: "javascript:alert(1)" }, id), /https/);
await admin({ act: "show", url: "https://sketch.test/", note: "<script>x</script>" }, id);
assert.ok(last("dani@example.com").subject.startsWith("הסקיצה מוכנה"));
assert.ok(!last("dani@example.com").html.includes("<script>"));
const detail = await (await handleSiteOrders(new Request(`${HOST}/admin/site-orders?id=${id}`, { headers: { Cookie: "admin_session=adm" } }), env, deps))!.text();
assert.ok(detail.includes("&lt;b&gt;") && !detail.includes("<b>תספורת"));

assert.equal((await call("POST", "/pay", { token: T, body: { method: "card", agree: true } })).status, 409, "no second payment before approval");
assert.equal((await call("POST", "/notes", { token: T, body: { notes: "להגדיל את הטלפון" } })).project.stage, "sketch_fix");
assert.ok(last("oded").html.includes("להגדיל את הטלפון"));
await admin({ act: "show", url: "https://sketch.test/2" }, id);
assert.equal((await call("POST", "/approve", { token: T })).project.stage, "pay2");
assert.equal((await pay()).r.project.stage, "full_work");
await admin({ act: "show", url: "https://full.test/" }, id);
assert.equal((await call("POST", "/approve", { token: T })).project.stage, "pay3");

// money seen by hand: only the exact sum, only when ticked
assert.match(await admin({ act: "paid", amount: "449" }, id), /לסמן/);
assert.match(await admin({ act: "paid", amount: "44", sure: "1" }, id), /לא תואם/);
await admin({ act: "paid", amount: "449", sure: "1", how: "ביט" }, id);
assert.equal((await call("GET", "/project", { token: T })).project.stage, "launch");
await admin({ act: "live", url: "https://dani.com/" }, id);
p = (await call("GET", "/project", { token: T })).project;
assert.deepEqual([p.stage, p.liveUrl, p.paid], ["live", "https://dani.com/", [0, 1, 2]]);

// source files go 90 days after launch, the order stays
const liveAt = clock;
clock = liveAt + 89 * day;
assert.equal((await runSiteOrdersDaily(env, deps, HOST)).purged, 0);
assert.equal(objects.size, 2);
clock = liveAt + 91 * day;
assert.equal((await runSiteOrdersDaily(env, deps, HOST)).purged, 1);
assert.equal(objects.size, 0);

// the client changes his mind: free to stop at every stage, money back only before that stage's work began
const fresh = async (ip: string) => {
  const r = await handleSiteOrders(new Request(`${HOST}/api/site-orders`, { method: "POST", headers: { Origin: HOST, "CF-Connecting-IP": ip }, body: JSON.stringify(order) }), env, deps);
  return ((await r!.json()) as any).token as string;
};
const payAs = async (t: string) => {
  const r = await call("POST", "/pay", { token: t, body: { method: "card", agree: true } });
  return (await call("POST", "/paid", { token: t, body: { id: new URL(r.redirect).searchParams.get("paid") } })).project;
};
const stop = async (t: string) => (await call("POST", "/stop", { token: t, body: { sure: true } })).project;
const noFiles = { ...mats, rightsOk: false };
let t = await fresh("3.3.3.1");
await payAs(t);
assert.equal((await call("POST", "/stop", { token: t, body: {} })).status, 400);
p = await stop(t);
assert.deepEqual([p.stage, p.refund, p.refunded], ["stopped", 450, false]);
assert.ok(last("dani@example.com").html.includes("450 ₪") && last("oded").subject.includes("להחזיר 450"));
assert.equal((await call("POST", "/pay", { token: t, body: { method: "card", agree: true } })).status, 409);
await admin({ act: "refunded", sure: "1", how: "ביט" }, p.id);
assert.equal((await call("GET", "/project", { token: t })).project.refunded, true);

t = await fresh("3.3.3.2");
await payAs(t);
p = (await call("POST", "/materials", { token: t, body: noFiles })).project;
await admin({ act: "show", url: "https://s.test/" }, p.id);
p = await stop(t);
assert.deepEqual([p.stage, p.refund], ["stopped", 0], "after the sketch: first payment stays, nothing more is owed");
assert.ok(!last("dani@example.com").html.includes("החזר של"));

for (const [ip, started, refund] of [["3.3.3.3", false, 449], ["3.3.3.4", true, 0]] as const) {
  t = await fresh(ip);
  await payAs(t);
  p = (await call("POST", "/materials", { token: t, body: noFiles })).project;
  await admin({ act: "show", url: "https://s.test/" }, p.id);
  await call("POST", "/approve", { token: t });
  await payAs(t);
  if (started) await admin({ act: "start" }, p.id);
  assert.equal((await stop(t)).refund, refund);
}

// everything in advance: 7% off, one payment, approvals open the next stage, and a fair refund at every point
{
  const full = async (ip: string) => {
    const r = await handleSiteOrders(new Request(`${HOST}/api/site-orders`, { method: "POST", headers: { Origin: HOST, "CF-Connecting-IP": ip }, body: JSON.stringify({ ...order, addons: [], plan: "full" }) }), env, deps);
    return ((await r!.json()) as any).token as string;
  };
  const view = async (k: string) => (await call("GET", "/project", { token: k })).project;
  let k = await full("7.7.7.1");
  let v = await view(k);
  assert.deepEqual([v.total, v.amounts, v.refund, v.prepaid], [1115, [1115, 0, 0], 0, true]);
  await payAs(k);
  v = await view(k);
  assert.deepEqual([v.stage, v.refund], ["materials", 1115], "nothing begun: all of it goes back");
  await call("POST", "/materials", { token: k, body: mats });
  assert.equal((await view(k)).refund, 743);
  await admin({ act: "show", url: "https://s.test/" }, v.id);
  n = mails.length;
  v = (await call("POST", "/approve", { token: k })).project;
  assert.deepEqual([v.stage, v.refund, v.due], ["full_work", 743, null], "no second payment is asked for");
  assert.equal(mails.length, n + 2);
  await admin({ act: "start" }, v.id);
  assert.equal((await view(k)).refund, 371);
  await admin({ act: "show", url: "https://f.test/" }, v.id);
  v = (await call("POST", "/approve", { token: k })).project;
  assert.deepEqual([v.stage, v.refund], ["launch", 371]);
  await admin({ act: "live", url: "https://k.com/" }, v.id);
  assert.deepEqual([(await view(k)).stage, (await view(k)).refund], ["live", 0]);
  k = await full("7.7.7.2");
  assert.equal((await stop(k)).refund, 0, "nothing was paid yet");
}

// a domain he already has: 65 more, charged by his answer and never by the browser's list
for (const [own, addons, total] of [[true, [], 1264], [false, ["domain"], 1199]] as const) {
  const r = await handleSiteOrders(new Request(`${HOST}/api/site-orders`, { method: "POST", headers: { Origin: HOST, "CF-Connecting-IP": `7.7.8.${total % 9}` }, body: JSON.stringify({ ...order, answers: { ...order.answers, ownDomain: own, domain: "dani.co.il" }, addons }) }), env, deps);
  assert.equal((await call("GET", "/project", { token: ((await r!.json()) as any).token })).project.total, total);
}

// the real provider: fake Invoice4U, real flow
{
  const log: any[] = [];
  let trace = 0;
  const before = globalThis.fetch;
  globalThis.fetch = (async (url: any, init: any) => {
    if (String(url).endsWith("ProcessApiRequestV2")) return new Response(JSON.stringify({ d: { Errors: null, ClearingRedirectUrl: "https://pay.test/", OpenInfo: [{ Key: "ClearingTraceId", Value: `T${++trace}` }] } }));
    return new Response(JSON.stringify({ d: log }));
  }) as any;
  const live = { ...env, SITE_ORDERS_PAYMENTS: undefined, I4U_API_KEY: "00000000-0000-0000-0000-000000000000", I4U_DOCS: "on" };
  const P = "https://al-haasfalt.com";
  t = await fresh("4.4.4.4");
  const go = () => call("POST", "/pay", { token: t, body: { method: "card", agree: true }, env: live, host: P });
  assert.equal((await go()).closed, true, "a key alone opens nothing; the switch does");
  const flip = (to: string) => handleSiteOrders(new Request(`${P}/admin/site-orders`, { method: "POST", headers: { Origin: P, Cookie: "admin_session=adm" }, body: new URLSearchParams({ act: "switch", to, sure: "1" }) }), live, deps);
  await flip("on");
  assert.equal((await go()).redirect, "https://pay.test/");
  assert.equal((await go()).redirect, "https://pay.test/");
  assert.equal((await call("POST", "/pay", { token: t, body: { method: "bit", agree: true }, env: live, host: P })).status, 409, "bit stays shut until confirmed");
  const rows = sqlite.prepare("SELECT id, ref FROM site_order_payments WHERE provider = 'invoice4u:card' ORDER BY rowid").all() as any[];
  const notice = (id: string) => handleSiteOrders(new Request(`${P}/api/site-orders/callback`, { method: "POST", body: new URLSearchParams({ Data: JSON.stringify({ Success: "True", Amount: "1", OrderIdClientUsage: id }) }) }), live, deps);
  const at = async () => (await call("GET", "/project", { token: t, env: live, host: P })).project.stage;
  await notice(rows[0].id);
  assert.equal(await at(), "pay1", "a notice that lies opens nothing");
  assert.equal((await call("POST", "/paid", { token: t, body: { id: rows[0].id }, env: live, host: P })).waiting, true);
  const charge = (ref: string, doc: number) => log.push({ IsSuccess: true, Amount: 450, Currency: 1, ClearingTraceId: ref, IsDocumentCreated: true, CreateDocumentType: doc });
  charge(rows[0].ref, 3);
  n = mails.length;
  await notice(rows[0].id);
  assert.equal(await at(), "materials");
  assert.equal(mails.length, n + 2, "client and Oded; the document is checked apart, in receipt-check.ts");
  await notice(rows[0].id);
  assert.equal(mails.length, n + 2);
  charge(rows[1].ref, 2);
  await runSiteOrdersDaily(live, deps, P);
  assert.ok(last("oded").subject.includes("תשלום כפול"));
  assert.equal(await at(), "materials");
  assert.equal((await notice("nope"))!.status, 404);
  await flip("off");
  assert.equal(activeProvider(live, "al-haasfalt.com", false), null);
  globalThis.fetch = before;
}

// a mail server that is down does not lose an order
const down = await handleSiteOrders(new Request(`${HOST}/api/site-orders`, { method: "POST", headers: { Origin: HOST, "CF-Connecting-IP": "2.2.2.2" }, body: JSON.stringify(order) }), env, { ...deps, send: async () => { throw new Error("down"); } });
assert.equal(down!.status, 200);

// an order nobody paid for goes after 12 months; one with a payment on it never does
{
  const ids = (q: string) => (sqlite.prepare(q).all() as any[]).map((r) => r.id).sort();
  const base = clock = Math.max(clock, Date.parse("2030-01-01T00:00:00Z"));
  const unpaid = await fresh("3.3.3.1"), halted = await fresh("3.3.3.2"), paid = await fresh("3.3.3.3");
  await stop(halted);
  await payAs(paid);
  const id = (t: string) => (sqlite.prepare("SELECT id FROM site_orders WHERE token = ?").get(t) as any)?.id;
  const [u, h, p] = [id(unpaid), id(halted), id(paid)];
  clock = base + 364 * day;
  await runSiteOrdersDaily(env, deps, HOST);
  assert.ok(id(unpaid) && id(halted) && id(paid), "not a day early");
  const keep = ids("SELECT DISTINCT order_id id FROM site_order_payments WHERE status <> 'OPEN'");
  clock = base + 366 * day;
  assert.ok((await runSiteOrdersDaily(env, deps, HOST)).deleted >= 2);
  assert.ok(!id(unpaid) && !id(halted) && id(paid));
  assert.deepEqual(ids("SELECT id FROM site_orders").filter((x) => keep.includes(x)), keep, "every paid order is still there");
  for (const t of ["site_order_events", "site_order_payments", "site_order_files"]) for (const x of [u, h]) assert.equal((sqlite.prepare(`SELECT COUNT(*) n FROM ${t} WHERE order_id = ?`).get(x) as any).n, 0);
  assert.ok((sqlite.prepare("SELECT COUNT(*) n FROM site_order_events WHERE order_id = ?").get(p) as any).n > 0);
}
console.log("ok");
