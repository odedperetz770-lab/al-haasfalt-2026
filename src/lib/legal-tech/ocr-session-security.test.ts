import assert from "node:assert/strict";
import { DatabaseSync } from "node:sqlite";
import { handleInitCase, handleOcrUpload, OCR_MAX_BYTES } from "./api-handlers.ts";
import { handleSessionCacheApi, issueSessionId, isValidSessionId } from "./session-cache.ts";

const sqlite = new DatabaseSync(":memory:");
sqlite.exec(`
  CREATE TABLE lt_cases (id TEXT PRIMARY KEY, case_type TEXT, service_slug TEXT, user_id TEXT, customer_name TEXT, customer_email TEXT,
    customer_phone TEXT, customer_id_number TEXT, claim_amount REAL, status TEXT DEFAULT 'DRAFT', access_token TEXT, access_token_expires_at TEXT,
    disclaimer_accepted_at TEXT, privacy_accepted_at TEXT, terms_accepted_at TEXT);
  CREATE TABLE lt_ocr_artifacts (id TEXT PRIMARY KEY, case_id TEXT, r2_key TEXT, original_filename TEXT, mime_type TEXT, file_size INTEGER,
    ocr_provider TEXT, ocr_status TEXT, raw_ocr_response TEXT);
`);
const db: any = {
  prepare(sql: string) {
    let args: unknown[] = [];
    const st: any = {
      bind(...v: unknown[]) { args = v; return st; },
      async run() { sqlite.prepare(sql.replace(/datetime\('now'\)/g, "'now'")).run(...(args as any[])); return {}; },
      async first() { return sqlite.prepare(sql).get(...(args as any[])) ?? null; },
    };
    return st;
  },
};
const puts: string[] = [];
const env: any = { DB: db, CV_FILES: { put: async (k: string) => { puts.push(k); } } };

const init = await (await handleInitCase(new Request("https://al-haasfalt.com/x", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ case_type: "small_claim" }) }), env)).json() as any;

const pdf = new Uint8Array([0x25, 0x50, 0x44, 0x46, 0x2d, 0x31, 0x2e, 0x34, 0x0a, 0x25, 0xe2, 0xe3, 0xcf, 0xd3, 0x0a, 0x31, 0x20, 0x30, 0x20, 0x6f, 0x62, 0x6a]);
function upload(opts: { caseId?: string; token?: string; name?: string; type?: string; bytes?: Uint8Array }) {
  const fd = new FormData();
  fd.append("case_id", opts.caseId ?? init.caseId);
  if (opts.token) fd.append("access_token", opts.token);
  fd.append("file", new File([(opts.bytes ?? pdf) as BlobPart], opts.name ?? "slip.pdf", { type: opts.type ?? "application/pdf" }));
  return handleOcrUpload(new Request("https://al-haasfalt.com/api/legal-tech/ocr-upload", { method: "POST", body: fd }), env);
}

// auth
assert.equal((await upload({})).status, 403, "no token");
assert.equal((await upload({ token: "nope" })).status, 403, "wrong token");
assert.equal((await upload({ caseId: "anonymous", token: init.accessToken })).status, 404, "no anonymous fallback");
assert.equal((await upload({ caseId: "lt_case_0123456789abcdef", token: init.accessToken })).status, 404, "unknown case");
assert.equal(puts.length, 0, "nothing stored before authorization");

// happy path with a sanitized R2 key
const ok = await upload({ token: init.accessToken, name: "../../etc/pass wd?.pdf" });
assert.equal(ok.status, 200);
assert.equal(puts.length, 1);
assert.ok(puts[0].startsWith(`legal-tech/${init.caseId}/lt_art_`), puts[0]);
assert.ok(!/\.\.|\s|\?/.test(puts[0]), "key has no traversal or odd characters");
assert.ok(!puts[0].includes("anonymous") && !puts[0].includes("unassigned"));

// type and content checks
assert.equal((await upload({ token: init.accessToken, name: "a.exe", type: "application/octet-stream", bytes: new Uint8Array([0x4d, 0x5a, 0, 0]) })).status, 415, "exe refused");
assert.equal((await upload({ token: init.accessToken, name: "fake.pdf", bytes: new Uint8Array([1, 2, 3, 4, 5, 6, 7, 8]) })).status, 415, "bad signature refused");
assert.equal((await upload({ token: init.accessToken, name: "doc.docx", type: "application/vnd.openxmlformats-officedocument.wordprocessingml.document", bytes: new Uint8Array([0x50, 0x4b, 3, 4, 0, 0, 0, 0]) })).status, 415, "docx not in the OCR allowlist");
const big = new Uint8Array(OCR_MAX_BYTES + 1);
big.set(pdf);
assert.equal((await upload({ token: init.accessToken, bytes: big })).status, 413, "over 8MB refused");
const png = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 13, 0x49, 0x48, 0x44, 0x52]);
assert.equal((await upload({ token: init.accessToken, name: "scan.png", type: "image/png", bytes: png })).status, 200, "png accepted");

// session cache: server-issued ids only
const secretEnv = { LINK_SIGNING_KEY: "k".repeat(40) };
const post = (body: unknown, e: any = secretEnv) => handleSessionCacheApi(new Request("https://al-haasfalt.com/api/legal-tech/session", { method: "POST", body: JSON.stringify(body) }), e);
const issued = await (await post({ wizard_type: "small_claim", current_step: 1, form_data: { a: "b" } })).json() as any;
assert.match(issued.session_id, /^[a-f0-9]{48}$/, "server issues the id");
assert.equal((await post({ session_id: "lt_case_0123456789abcdef", wizard_type: "small_claim", current_step: 1, form_data: {} })).status, 403, "case-like id refused");
assert.equal((await post({ session_id: "abc", wizard_type: "small_claim", current_step: 1, form_data: {} })).status, 403, "short id refused");
assert.equal((await post({ session_id: "a".repeat(48), wizard_type: "small_claim", current_step: 1, form_data: {} })).status, 403, "forged id refused");
assert.equal((await post({ session_id: issued.session_id, wizard_type: "small_claim", current_step: 2, form_data: { a: "c" } })).status, 200, "own id accepted");
const read = await handleSessionCacheApi(new Request(`https://al-haasfalt.com/api/legal-tech/session?session_id=${issued.session_id}`), secretEnv);
assert.equal(read.status, 200);
const badRead = await handleSessionCacheApi(new Request(`https://al-haasfalt.com/api/legal-tech/session?session_id=${"a".repeat(48)}`), secretEnv);
assert.equal(badRead.status, 404, "forged id cannot read");
assert.equal((await handleSessionCacheApi(new Request("https://al-haasfalt.com/api/legal-tech/session/lt_case_0123456789abcdef"), secretEnv)).status, 404, "case id cannot be read through the session API");
assert.equal(await isValidSessionId(await issueSessionId(""), ""), true);
assert.equal(await isValidSessionId("lt_case_" + "a".repeat(40), ""), false);
