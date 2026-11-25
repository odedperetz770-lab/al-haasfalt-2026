import assert from "node:assert/strict";
import { logSourceFetch, pruneSourceFetchLog } from "./source-fetch-log.ts";

const calls: Array<{ sql: string; args: unknown[] }> = [];
const okDb: any = {
  prepare(sql: string) {
    return { bind: (...args: unknown[]) => ({ run: async () => { calls.push({ sql, args }); } }), sql };
  },
  batch: async () => [],
};
await logSourceFetch(okDb, { url: "https://x.example/a", kind: "html", ok: true, items: 1234, httpStatus: 200, at: "2026-11-12T00:00:00.000Z" });
const insert = calls.find((c) => c.sql.includes("INSERT INTO source_fetch_log"))!;
assert.deepEqual(insert.args, ["https://x.example/a", "html", "2026-11-12T00:00:00.000Z", 1, 1234, 200, null]);

// Logging never throws, even when the database is broken or missing.
const badDb: any = { prepare() { throw new Error("boom"); }, batch: async () => { throw new Error("boom"); } };
const warn = console.warn;
console.warn = () => {};
await logSourceFetch(badDb, { url: "u", kind: "k", ok: false, error: "x" });
await logSourceFetch(undefined, { url: "u", kind: "k", ok: false });
console.warn = warn;

// Prune: rows older than 90 days.
calls.length = 0;
const cutoff = await pruneSourceFetchLog(okDb, new Date("2026-11-12T00:00:00.000Z"));
assert.equal(cutoff, "2026-08-14T00:00:00.000Z");
assert.deepEqual(calls.find((c) => c.sql.includes("DELETE FROM source_fetch_log"))!.args, [cutoff]);

console.log("source-fetch-log: ok");
