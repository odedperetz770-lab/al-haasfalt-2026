// Service flow on a LOCAL worker (22.11.2026): wrangler dev --local with a PayPal mock (PAYPAL_API_BASE_OVERRIDE on
// 127.0.0.1), DOC_AI_FIXTURE=1 and no email key (emails are only written to the local email_log). Dummy data only.
// Covers cv_polish end to end: missing input, missing consent, submit, create-order without / with the self-help
// acknowledgement (v2 stored server-side), the PayPal capture, confirm-capture, a duplicate capture event, the
// generated files (checked like the delivery check does), and which emails would go out (recipient + subject only).
// Usage: node --experimental-strip-types --import <test-resolve-hook register> scripts/flow-check-local.mts <worker-url> <paypal-mock-url> <wrangler-config> <persist-dir> <out-dir>
import fs from "node:fs";
import path from "node:path";
import JSZip from "jszip";
import { SAMPLE_CV } from "../src/data/cv-sample.ts";
import { cvToDocx } from "../src/lib/cv-docx.ts";
import { checkCvPdf, checkCvDocx } from "../src/lib/cv-deliverable-check.ts";
import { LIVE_ACK_VERSION } from "../src/content/consent-archive.ts";

const [BASE, MOCK, CONFIG, PERSIST, OUT] = process.argv.slice(2);
fs.mkdirSync(OUT, { recursive: true });
const R: Record<string, unknown> = {};
// Local D1 is a SQLite file under <persist-dir>/v3/d1; read it read-only (the worker keeps writing to it).
import { DatabaseSync } from "node:sqlite";
const d1Dir = path.join(PERSIST, "v3", "d1", "miniflare-D1DatabaseObject");
const d1File = fs.readdirSync(d1Dir).filter((f) => f.endsWith(".sqlite")).map((f) => path.join(d1Dir, f)).sort((a, b) => fs.statSync(b).size - fs.statSync(a).size)[0];
const sql = (q: string): any[] => { const db = new DatabaseSync(d1File, { readOnly: true }); try { return db.prepare(q).all() as any[]; } finally { db.close(); } };
const post = async (p: string, body: unknown, form = false) => {
  const r = await fetch(BASE + p, form ? { method: "POST", body: body as FormData } : { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
  let j: any = null; try { j = await r.json(); } catch { /* */ }
  return { status: r.status, j };
};
// Dummy contact (reserved example domain; never a real person).
const contact = { name: "בדיקת זרימה מקומית", email: ["flow-check", "example.com"].join("@"), phone: "0501234567" };
const sampleText = [SAMPLE_CV.basics.name, SAMPLE_CV.basics.label, SAMPLE_CV.basics.summary, ...SAMPLE_CV.work.flatMap((w) => [`${w.position} — ${w.name} (${w.startDate}–${w.endDate ?? "היום"})`, ...w.highlights])].join("\n");
const cvBytes = await cvToDocx(SAMPLE_CV);
const fd = (extra: Record<string, string> = {}, withFile = true) => {
  const f = new FormData();
  for (const [k, v] of Object.entries({ name: contact.name, email: contact.email, phone: contact.phone, track: "field_agent", desiredRole: "מנהל תיק לקוחות", workArea: "צפון", extractedText: sampleText, consent: "on", consentVersion: "2026-11-05", cv_template: "sidebar", cv_fit_density: "compact", cv_fit_fontsize: "94%", ...extra })) f.set(k, v);
  if (withFile) f.set("cvFile", new File([cvBytes as unknown as BlobPart], "cv-sample.docx", { type: "application/vnd.openxmlformats-officedocument.wordprocessingml.document" }));
  return f;
};

// 1. Missing input and missing consent
R.missingFile = (await post("/api/submit-cv-polish", fd({}, false), true)).status;
R.missingConsent = (await post("/api/submit-cv-polish", fd({ consent: "" }), true)).status;
// 2. Submit
const sub = await post("/api/submit-cv-polish", fd(), true);
R.submit = { status: sub.status, keys: Object.keys(sub.j ?? {}) };
const requestId: string = sub.j?.requestId ?? sub.j?.serviceRequestId ?? "";
const serviceId: string = sub.j?.serviceId ?? "cv_polish";
R.requestId = requestId ? "yes" : "no";
const payload0 = requestId ? JSON.parse(sql(`SELECT payload_json p FROM service_requests WHERE id='${requestId}'`)[0]?.p ?? "{}") : {};
R.storedChoice = { cvTemplate: payload0.cvTemplate, cvVariant: payload0.cvVariant, cvFitDensity: payload0.cvFitDensity, cvFitFontSize: payload0.cvFitFontSize };
// 3. create-order: refused without the acknowledgement, accepted with v2
R.orderWithoutAck = (await post("/api/paypal/create-order", { serviceId, requestId, selfHelpAck: false })).status;
const ord = await post("/api/paypal/create-order", { serviceId, requestId, selfHelpAck: true, ackVersion: LIVE_ACK_VERSION });
R.orderWithAck = { status: ord.status, id: ord.j?.id ? "yes" : "no" };
const orderId: string = ord.j?.id ?? "";
R.ackStored = sql(`SELECT count(*) n FROM audit_logs WHERE action_type='SELF_HELP_ACK' AND entity_id='${orderId}' AND description LIKE '%ackVersion=${LIVE_ACK_VERSION}%'`)[0]?.n ?? 0;
// 4. The buyer approves at PayPal (the mock captures), then the site confirms; then the same event once more
const cap = await fetch(`${MOCK}/v2/checkout/orders/${orderId}/capture`, { method: "POST" });
R.mockCapture = cap.status;
const c1 = await post("/api/paypal/confirm-capture", { orderId, serviceRequestId: requestId });
R.confirm1 = { status: c1.status, verified: c1.j?.verified ?? null };
const c2 = await post("/api/paypal/confirm-capture", { orderId, serviceRequestId: requestId });
R.confirm2Duplicate = { status: c2.status, alreadyProcessed: c2.j?.alreadyProcessed ?? null };
R.paymentsRows = sql(`SELECT count(*) n FROM payments WHERE paypal_order_id='${orderId}'`)[0]?.n ?? 0;
// 5. Generation (fixture AI): wait for files
let files: any[] = [];
for (let i = 0; i < 40 && files.length < 2; i++) {
  await new Promise((r) => setTimeout(r, 3000));
  files = sql(`SELECT original_filename f, storage_key k, file_size s FROM cv_files WHERE service_request_id='${requestId}' AND uploaded_by='system'`);
}
const sr = sql(`SELECT status, delivered_at FROM service_requests WHERE id='${requestId}'`)[0] ?? {};
const payload1 = JSON.parse(sql(`SELECT payload_json p FROM service_requests WHERE id='${requestId}'`)[0]?.p ?? "{}");
R.afterGeneration = { status: sr.status, delivered: !!sr.delivered_at, files: files.map((f) => `${f.f} (${f.s} B)`), aiJobFailed: payload1.aiJobFailed ?? null };
// 6. The files themselves, read back from the local R2 (same checks as the delivery)
const r2 = path.join(PERSIST, "v3", "r2");
const findBlob = (size: number) => {
  const hits: string[] = [];
  const walk = (d: string) => { for (const n of fs.readdirSync(d)) { const p = path.join(d, n); const st = fs.statSync(p); if (st.isDirectory()) walk(p); else if (st.size === size) hits.push(p); } };
  if (fs.existsSync(r2)) walk(r2);
  return hits[0];
};
for (const f of files) {
  const blob = findBlob(Number(f.s));
  if (!blob) { R[`file:${f.f}`] = "not found in local R2"; continue; }
  const bytes = new Uint8Array(fs.readFileSync(blob));
  fs.writeFileSync(path.join(OUT, f.f), bytes);
  R[`file:${f.f}`] = f.f.endsWith(".pdf") ? checkCvPdf(bytes, 2) : await checkCvDocx(bytes, payload1.cvData ?? SAMPLE_CV, (b) => JSZip.loadAsync(b)).catch((e) => String(e));
}
// 7. Emails that would have gone out (recipient kind + subject; not sent: no key locally)
R.emails = sql(`SELECT subject, (to_email='${contact.email}') AS toCustomer, ok FROM email_log WHERE created_at > datetime('now','-30 minutes') ORDER BY id`).map((e) => `${e.toCustomer ? "customer" : "ops"} | ${String(e.subject).slice(0, 90)} | sent=${e.ok}`);
R.mockLog = fs.existsSync(path.join(path.dirname(OUT), "paypal-mock.log")) ? "see paypal-mock.log" : "";
fs.writeFileSync(path.join(OUT, "flow-check.json"), JSON.stringify(R, null, 1));
console.log(JSON.stringify(R, null, 1));
