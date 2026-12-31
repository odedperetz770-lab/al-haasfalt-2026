import assert from "node:assert/strict";
import { createInvoice4uCheckout, findInvoice4uCharge, invoice4uMethods, invoice4uReady, invoice4uReference } from "./invoice4u.ts";

const env = { I4U_API_KEY: "00000000-0000-0000-0000-000000000000" };
let sent: any;
const reply = (body: unknown, status = 200) => (async (url: any, init: any) => ((sent = { url: String(url), body: JSON.parse(init.body) }), new Response(JSON.stringify(body), { status }))) as typeof fetch;
const ask = { amount: 400, description: "סקיצה", reference: "p1", name: "א ב", phone: "052-1234567", email: "client@example.com", returnUrl: "https://x.test/r", callbackUrl: "https://x.test/c", method: "card" as const };

assert.equal(invoice4uReady({}), false);
assert.equal(invoice4uReady(env), true);
assert.deepEqual(invoice4uMethods(env), ["card"]);
assert.deepEqual(invoice4uMethods({ I4U_METHODS: "card,bit" }), ["card", "bit"]);

const good = { d: { Errors: null, ClearingRedirectUrl: "https://pay.test/1", OpenInfo: [{ Key: "PaymentId", Value: "0" }, { Key: "ClearingTraceId", Value: "T1" }] } };
assert.deepEqual(await createInvoice4uCheckout(env, ask, reply(good)), { url: "https://pay.test/1", traceId: "T1" });
assert.match(sent.url, /^https:\/\/apiqa\.invoice4u\.co\.il\/.*\/ProcessApiRequestV2$/, "QA unless told otherwise");
assert.equal(sent.body.request.Sum, 400);
assert.equal(sent.body.request.IsQaMode, true);
assert.equal(sent.body.request.IsDocCreate, false, "no document until a receipt was proven in QA");
assert.equal("IsBitPayment" in sent.body.request, false);
await createInvoice4uCheckout({ ...env, I4U_ENV: "live", I4U_DOCS: "on" }, { ...ask, method: "bit" }, reply(good));
assert.match(sent.url, /^https:\/\/api\.invoice4u/);
assert.deepEqual([sent.body.request.IsQaMode, sent.body.request.IsBitPayment, sent.body.request.IsDocCreate, sent.body.request.TaxPercentage], [false, true, true, 0]);
// errors: a message, never the key
for (const bad of [{ d: { ...good.d, ClearingRedirectUrl: "Terminal error" } }, { d: { Errors: [{ ID: 80, Error: "UnauthorizedUser" }], Invoice4UUserApiKey: env.I4U_API_KEY } }])
  await assert.rejects(createInvoice4uCheckout(env, ask, reply(bad)), (e: Error) => !e.message.includes(env.I4U_API_KEY));

const row = { IsSuccess: true, Amount: 400, Currency: 1, PaymentId: "9", ClearingTraceId: "T1", IsDocumentCreated: true, CreateDocumentType: 0, DocId: "11111111-1111-1111-1111-111111111111" };
const q = { traceId: "T1", openedAt: "2026-12-28T10:00:00.000Z", now: Date.parse("2026-12-28T10:05:00Z") };
assert.deepEqual(await findInvoice4uCharge(env, q, reply({ d: [{ ...row, ClearingTraceId: "other" }, row] })), { amount: 400, currency: "ILS", paymentId: "9", documentId: row.DocId, documentCreated: true });
assert.equal(await findInvoice4uCharge(env, q, reply({ d: [{ ...row, IsSuccess: false }] })), null);
assert.equal(await findInvoice4uCharge(env, q, reply({ d: [] })), null);
await assert.rejects(findInvoice4uCharge(env, q, reply({}, 500)));

const cb = (d: string) => new Request("https://x.test/c", { method: "POST", body: new URLSearchParams({ Data: d }) });
assert.equal(await invoice4uReference(cb(JSON.stringify({ Success: "True", OrderIdClientUsage: "p1" }))), "p1");
assert.equal(await invoice4uReference(cb("not json")), "");
console.log("ok");
