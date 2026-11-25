import assert from "node:assert/strict";
import { backupCrm, candidateKeys, countsDiffer, deleteCrm, readManifest, CRM_RESET_TABLES } from "./crm-reset.ts";

// Keys are found in plain columns and inside JSON payloads; URLs and dates are not keys.
const keys = candidateKeys({ storage_key: "cv/abc/file.pdf", payload_json: JSON.stringify({ photoKey: "cvcustom/photo/x.jpg", site: "https://a.com/b", d: "2026/10/02" }) });
assert.deepEqual(keys.sort(), ["cv/abc/file.pdf", "cvcustom/photo/x.jpg"]);

// In-memory D1 + R2 stand-ins.
const tables: Record<string, Record<string, unknown>[]> = {
  service_requests: [{ id: "r1", payload_json: JSON.stringify({ photoKey: "cvcustom/photo/x.jpg" }) }],
  cv_files: [{ id: "f1", service_request_id: "r1", storage_key: "cv/abc/file.pdf" }],
  local_businesses: [{ id: "b1" }],
};
const db = {
  prepare(sql: string) {
    let args: unknown[] = [];
    const q = {
      bind: (...a: unknown[]) => ((args = a), q),
      async first() {
        if (sql.includes("sqlite_master")) return tables[args[0] as string] ? { ok: 1 } : null;
        const t = sql.match(/FROM (\w+)/)![1];
        if (!tables[t]) throw new Error("no such table");
        return { n: tables[t].length };
      },
      async all() {
        const t = sql.match(/FROM (\w+)/)![1];
        const off = Number(sql.match(/OFFSET (\d+)/)?.[1] ?? 0);
        return { results: (tables[t] ?? []).slice(off, off + 500) };
      },
      async run() {
        const t = sql.match(/DELETE FROM (\w+)/)![1];
        // Foreign key: service_requests cannot go while cv_files still point at it.
        if (t === "service_requests" && tables.cv_files.length) throw new Error("FOREIGN KEY constraint failed");
        tables[t] = [];
      },
    };
    return q;
  },
};
const store = new Map<string, string>([["cv/abc/file.pdf", "PDF"], ["cvcustom/photo/x.jpg", "JPG"]]);
const bucket = {
  async head(k: string) { return store.has(k) ? {} : null; },
  async get(k: string) { return store.has(k) ? { body: new Response(store.get(k)).body! } : null; },
  async put(k: string, v: ReadableStream | string) { store.set(k, typeof v === "string" ? v : await new Response(v).text()); },
  async delete(k: string) { store.delete(k); },
};

const m = await backupCrm(db as any, { CV_FILES: bucket }, new Date("2026-10-02T10:30:00Z"));
assert.equal(m.backupId, "crm-202610021030");
assert.deepEqual(m.counts, { service_requests: 1, cv_files: 1 }, "only CRM tables, never the business directory");
assert.equal(store.get("backup/crm-202610021030/files/CV_FILES/cv/abc/file.pdf"), "PDF", "files are copied");
assert.ok(store.has("backup/crm-202610021030/db/service_requests.json"));
assert.ok(store.has("backup/crm-202610021030/RESTORE.txt"));
assert.equal((await readManifest(bucket as any, m.backupId))?.files.length, 2);
assert.equal(await readManifest(bucket as any, "../etc"), null, "only real backup ids");

assert.deepEqual(countsDiffer(m.counts, { service_requests: 2, cv_files: 1 }), ["service_requests"], "new record since backup blocks delete");

const done = await deleteCrm(db as any, { CV_FILES: bucket }, m);
assert.deepEqual(done, { rows: 2, files: 2, failed: [] }, "foreign keys handled in passes");
assert.equal(tables.local_businesses.length, 1, "business directory untouched");
assert.ok(!store.has("cv/abc/file.pdf") && store.has("backup/crm-202610021030/files/CV_FILES/cv/abc/file.pdf"), "originals gone, backup kept");
assert.ok(!CRM_RESET_TABLES.includes("local_businesses" as any));
console.log("crm-reset ok");
