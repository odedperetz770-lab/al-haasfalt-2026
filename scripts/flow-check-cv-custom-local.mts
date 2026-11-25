// cv_custom on a LOCAL worker (22.11.2026). The tailoring needs a real AI key, so this starts at the step after it:
// a request created through the real submit endpoint (with the preview's layout choice), then its payload in the
// LOCAL database is given a tailored CV (the fictional sample) and the "waiting for your approval" status, as the
// tailoring job would leave it. Then the customer clicks "approve" (the real endpoint). Locally Browser Rendering
// has no quickAction, so the PDF fails: the order must NOT be completed with Word only (the old behaviour), the
// customer gets the "production failed" answer, no "files ready" email goes out, and ops gets the alert.
// Usage: node --experimental-strip-types --experimental-sqlite --import <hook> scripts/flow-check-cv-custom-local.mts <worker-url> <wrangler-config> <persist-dir> <out-dir>
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { DatabaseSync } from "node:sqlite";
import { SAMPLE_CV } from "../src/data/cv-sample.ts";

const [BASE, CONFIG, PERSIST, OUT] = process.argv.slice(2);
fs.mkdirSync(OUT, { recursive: true });
const d1Dir = path.join(PERSIST, "v3", "d1", "miniflare-D1DatabaseObject");
const d1File = fs.readdirSync(d1Dir).filter((f) => f.length > 40 && f.endsWith(".sqlite")).map((f) => path.join(d1Dir, f))[0];
const read = (q: string): any[] => { const db = new DatabaseSync(d1File, { readOnly: true }); try { return db.prepare(q).all() as any[]; } finally { db.close(); } };
const exec = (sqlText: string) => {
  const f = path.join(OUT, "_seed.sql"); fs.writeFileSync(f, sqlText);
  execFileSync(process.platform === "win32" ? "npx.cmd" : "npx", ["wrangler", "d1", "execute", "al-haasfalt-services", "--local", "--config", `"${CONFIG}"`, "--persist-to", `"${PERSIST}"`, "--file", `"${f}"`], { stdio: "ignore", shell: true });
};
const R: Record<string, unknown> = {};
const contact = { name: "בדיקת זרימה מקומית", email: ["flow-check", "example.com"].join("@"), phone: "0501234567" };
const cvText = [SAMPLE_CV.basics.summary, ...SAMPLE_CV.work.flatMap((w) => [w.position, w.name, ...w.highlights])].join("\n").repeat(2);

// 1. Submit (real endpoint): missing privacy is refused; then a valid request with a layout choice.
const sub = async (extra: Record<string, unknown>) => {
  const r = await fetch(BASE + "/api/submit-cv-custom", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ ...contact, cvText, lang: "he", template: "summit", mode: "file", cvFit: { density: "compact", fontSize: "94%" }, privacy: true, ...extra }) });
  return { status: r.status, j: (await r.json().catch(() => ({}))) as any };
};
R.noPrivacy = (await sub({ privacy: false })).status;
R.badFit = (await sub({ cvFit: { density: "huge", fontSize: "7%" } })).status;
const ok = await sub({});
const id: string = ok.j.requestId;
R.submit = ok.status;
const p0 = JSON.parse(read(`SELECT payload_json p FROM service_requests WHERE id='${id}'`)[0].p);
R.storedFit = p0.cvFit ?? null;
R.storedFitWhitelisted = JSON.parse(read(`SELECT payload_json p FROM service_requests ORDER BY created_at DESC LIMIT 1 OFFSET 1`)[0].p).cvFit ?? "none (default)";
// 2. As the tailoring job leaves it (LOCAL database only): tailored CV + waiting for approval.
const tailored = { ...structuredClone(SAMPLE_CV), basics: { ...SAMPLE_CV.basics, name: contact.name, email: contact.email, phone: contact.phone } };
const payload = { ...p0, cvBase: tailored, cvTailored: tailored, report: { score: 80 }, removedLines: [], bilingualConfirmed: false, reviewReadyAt: new Date().toISOString() };
delete (payload as any).aiJob;
exec(`UPDATE service_requests SET status='WAITING_FOR_CLIENT', payload_json='${JSON.stringify(payload).replace(/'/g, "''")}' WHERE id='${id}';`);
const token = read(`SELECT token FROM secure_links WHERE service_request_id='${id}' LIMIT 1`)[0]?.token;
const emailsBefore = read("SELECT count(*) n FROM email_log")[0].n;
// 3. The customer approves.
const dec = await fetch(BASE + "/api/cv-custom/decision", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ token, action: "approve" }) });
const dj = (await dec.json().catch(() => ({}))) as any;
R.approve = { status: dec.status, ok: dj.ok ?? null, message: dj.error ?? dj.message ?? null };
const after = read(`SELECT status, delivered_at, payload_json p FROM service_requests WHERE id='${id}'`)[0];
R.afterApprove = { status: after.status, delivered: !!after.delivered_at, filesInPayload: (JSON.parse(after.p).cvCustomFiles ?? []).length };
R.emailsAfterApprove = read(`SELECT substr(subject,1,80) s, (to_email='${contact.email}') AS toCustomer FROM email_log ORDER BY id DESC LIMIT ${Math.max(0, read("SELECT count(*) n FROM email_log")[0].n - emailsBefore)}`).map((e) => `${e.toCustomer ? "customer" : "ops"} | ${e.s}`);
// 4. A second click (the customer tries again): same safe answer, still not completed.
const dec2 = await fetch(BASE + "/api/cv-custom/decision", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ token, action: "approve" }) });
R.approveAgain = dec2.status;
R.statusAfterSecond = read(`SELECT status FROM service_requests WHERE id='${id}'`)[0].status;
fs.writeFileSync(path.join(OUT, "flow-cv-custom.json"), JSON.stringify(R, null, 1));
console.log(JSON.stringify(R, null, 1));
