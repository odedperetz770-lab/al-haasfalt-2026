/** The receipt check against real SQLite and a fake Invoice4U. */
import assert from "node:assert/strict";
import { DatabaseSync } from "node:sqlite";
import { handleClearing, runClearingSweep } from "./clearing.ts";
import { documentProblem, runReceiptChecks } from "./receipt-check.ts";

const sqlite = new DatabaseSync(":memory:");
const DB: any = {
  prepare(sql: string) {
    let a: any[] = [];
    const st = { bind(...v: any[]) { a = v; return st; }, async run() { return { meta: { changes: Number(sqlite.prepare(sql).run(...a).changes) } }; }, async first() { return sqlite.prepare(sql).get(...a) ?? null; }, async all() { return { results: sqlite.prepare(sql).all(...a) }; } };
    return st;
  },
};
const KEY = "00000000-0000-0000-0000-000000000000";
const env: any = { DB, I4U_API_KEY: KEY, I4U_ENV: "live", I4U_DOCS: "on" };
const log: any[] = [], docs = new Map<string, any>(), calls: string[] = [];
let down = false, found: any[] = [];
globalThis.fetch = (async (url: any, init: any) => {
  const path = String(url).split("/").pop()!, body = JSON.parse(init.body);
  calls.push(path);
  if (down) throw new Error("down");
  assert.equal(body.token, KEY);
  const d = path === "GetClearingLogByParams" ? log : path === "GetDocument" ? (docs.get(body.docId) ?? null) : path === "GetDocuments" ? { Response: found.filter((x) => x.DocumentType === body.dr.DocumentType), Errors: [] } : assert.fail(path);
  return new Response(JSON.stringify({ d }));
}) as any;
let mails: any[] = [], mailDown = false;
const deps = { send: async (m: any) => { if (mailDown) throw new Error("mail"); mails.push(m); }, next: async () => new Response("") };
sqlite.exec(`CREATE TABLE payments (paypal_order_id TEXT, status TEXT); CREATE TABLE admin_sessions (token TEXT, created_at TEXT, expires_at TEXT); INSERT INTO admin_sessions VALUES ('adm','x','2999-01-01')`);
await runClearingSweep({ ...env, I4U_DOCS: undefined }, deps);
let n = 0;
/** One paid order. type null = no document registered. The log always says CreateDocumentType 0, as the live terminal does. */
const pay = (doc: { type: number; total?: number; number?: number } | null, extra: any = {}) => {
  const id = `ORDER${String(++n).padStart(8, "0")}`, trace = `T${n}`, docId = `${String(n).padStart(8, "0")}-1111-1111-1111-111111111111`, at = new Date().toISOString();
  sqlite.prepare(`INSERT INTO clearing_orders (id, custom_id, amount, description, charged_at, created_at) VALUES (?, 'right_timing:1', 29, 'x', ?, ?)`).run(id, at, at);
  sqlite.prepare(`INSERT INTO payments VALUES (?, 'COMPLETED')`).run(id);
  sqlite.prepare(`INSERT INTO clearing_attempts VALUES (?, ?, 'card', ?, 1)`).run(trace, id, at);
  log.push({ IsSuccess: true, Amount: 29, Currency: 1, PaymentId: "9", ClearingTraceId: trace, IsDocumentCreated: !!doc, CreateDocumentType: 0, DocId: doc ? docId : null, ...extra });
  if (doc) docs.set(docId, { ID: docId, DocumentType: doc.type, DocumentNumber: doc.number ?? 70000 + n, Total: doc.total ?? 29, Errors: [] });
  return { trace, docId };
};
const run = async (times: number) => { mails = []; for (let i = 0; i < times; i++) await runClearingSweep(env, deps); return mails; };
const row = (trace: string) => sqlite.prepare(`SELECT * FROM receipt_checks WHERE trace_id = ?`).get(trace) as any;

// a receipt, number 70001, while the log says type 0: no alert, and it is asked once
const a = pay({ type: 2 });
assert.equal((await run(5)).length, 0);
assert.deepEqual([row(a.trace).status, row(a.trace).doc_type, row(a.trace).doc_number, row(a.trace).doc_total], ["ok", 2, 70001, 29]);
assert.equal(calls.filter((c) => c === "GetDocument").length, 1);

// type 3 is what Invoice4U issues for this exempt dealer, confirmed by its support in writing (1.1.2027)
const three = pay({ type: 3, number: 70002 });
assert.equal((await run(5)).length, 0);
assert.deepEqual([row(three.trace).status, row(three.trace).doc_type], ["ok", 3]);
// reported while only type 2 was allowed: it was read already, so it turns fine without a new mail or a new look
sqlite.prepare(`UPDATE receipt_checks SET status = 'bad', problem = 'old' WHERE trace_id = ?`).run(three.trace);
calls.length = 0;
assert.equal((await run(1)).length, 0);
assert.deepEqual([row(three.trace).status, row(three.trace).problem, calls.length], ["ok", null, 0]);

// every other type: one alert, in words
for (const [type, name] of [[1, "חשבונית מס"], [4, "חשבונית זיכוי"]] as const) {
  pay({ type });
  const m = await run(4);
  assert.equal(m.length, 1, name);
  assert.ok(m[0].html.includes(name) && !/סוג "?\d/.test(m[0].html) && !JSON.stringify(m).includes(KEY));
}
// a wrong sum on the receipt
pay({ type: 2, total: 92 });
assert.ok((await run(4))[0].html.includes("92 ₪, ובהזמנה 29 ₪"));
assert.equal(documentProblem({ type: 2, number: 1, total: 29.01 }, 29), null);

// no document: silence for two looks, one alert on the third, never again
pay(null);
assert.equal((await run(2)).length, 0);
assert.equal((await run(4)).length, 1);
// registered between the looks: no alert
const late = pay({ type: 2, number: 0 });
assert.equal((await run(2)).length, 0);
docs.get(late.docId).DocumentNumber = 70050;
assert.equal((await run(3)).length, 0);
assert.equal(row(late.trace).doc_number, 70050);

// the log knows there is a document but not which: it is found by sum and time
const lost = pay({ type: 2 }, { DocId: null });
found = [{ DocumentType: 2, DocumentNumber: 70060, Total: 29 }];
assert.equal((await run(2)).length, 0);
assert.equal(row(lost.trace).doc_number, 70060);

// Invoice4U down is not a missing receipt; half an hour of it is worth one mail
const x = pay({ type: 2 });
down = true;
assert.equal((await run(10)).length, 0);
down = false;
assert.equal((await run(1)).length, 0);
assert.equal(row(x.trace).status, "ok");
pay({ type: 2 });
down = true;
assert.equal((await run(35)).length, 1);
down = false;

// a mail that did not leave is sent on the next minute
pay({ type: 1 });
mailDown = true;
await run(1);
mailDown = false;
assert.equal((await run(3)).length, 1);

// website orders use the same check
sqlite.exec(`CREATE TABLE site_order_payments (id TEXT, order_id TEXT, pulse INTEGER, amount INTEGER, provider TEXT, ref TEXT, status TEXT, created_at TEXT, paid_at TEXT); CREATE TABLE site_order_events (order_id TEXT, at TEXT, who TEXT, what TEXT, detail TEXT)`);
const web = (ref: string, provider: string) => sqlite.prepare(`INSERT INTO site_order_payments VALUES (?, 'S1', 0, 400, ?, ?, 'PAID', ?, NULL)`).run(ref, provider, ref, new Date().toISOString());
web("W1", "invoice4u:card"); web("M1", "manual");
log.push({ IsSuccess: true, Amount: 400, Currency: 1, ClearingTraceId: "W1", IsDocumentCreated: true, DocId: "99999999-1111-1111-1111-111111111111" });
docs.set("99999999-1111-1111-1111-111111111111", { DocumentType: 1, DocumentNumber: 5, Total: 400 });
mails = [];
await runReceiptChecks(env, deps); await runReceiptChecks(env, deps);
assert.equal(mails.length, 1);
assert.ok(mails[0].subject.includes("אתר תדמית"));
assert.equal(row("M1"), undefined, "a payment taken by hand has no Invoice4U document");
assert.equal((sqlite.prepare(`SELECT count(*) n FROM site_order_events`).get() as any).n, 1);

// Oded's screen shows the receipt number
const page = await (await handleClearing(new Request("https://al-haasfalt.com/admin/clearing", { headers: { Cookie: "admin_session=adm" } }), env, deps))!.text();
assert.ok(page.includes("קבלה 70001") && page.includes("<strong>הופק מסמך מסוג"));
console.log("ok");
