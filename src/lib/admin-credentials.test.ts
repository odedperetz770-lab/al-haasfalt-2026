import assert from "node:assert/strict";
import { DatabaseSync } from "node:sqlite";
async function sha256Hex(v: string) {
  return Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(v))), (b) => b.toString(16).padStart(2, "0")).join("");
}
import { setAdminPassword, verifyAdminPassword, getAdminCredentials, isLegacyHash } from "./admin-credentials.ts";

const sqlite = new DatabaseSync(":memory:");
sqlite.exec(`CREATE TABLE admin_credentials (id TEXT PRIMARY KEY, password_hash TEXT, salt TEXT, updated_at TEXT)`);
const db: any = {
  prepare(sql: string) {
    let args: unknown[] = [];
    const st = {
      bind(...v: unknown[]) { args = v; return st; },
      async run() { sqlite.prepare(sql).run(...(args as any[])); return {}; },
      async first() { return sqlite.prepare(sql).get(...(args as any[])) ?? null; },
    };
    return st;
  },
};

const salt = "abcd1234";
sqlite.prepare(`INSERT INTO admin_credentials VALUES ('singleton', ?, ?, 'x')`).run(await sha256Hex(`${salt}:old-pass`), salt);
assert.equal(isLegacyHash((await getAdminCredentials(db))!.password_hash), true);
assert.equal(await verifyAdminPassword(db, "wrong"), false);
assert.equal(isLegacyHash((await getAdminCredentials(db))!.password_hash), true, "wrong pw does not upgrade");
assert.equal(await verifyAdminPassword(db, "old-pass"), true);
const upgraded = (await getAdminCredentials(db))!;
assert.equal(isLegacyHash(upgraded.password_hash), false);
assert.match(upgraded.password_hash, /^pbkdf2\$100000\$[0-9a-f]{64}$/);
assert.match(upgraded.salt, /^[0-9a-f]{32}$/);
assert.equal(await verifyAdminPassword(db, "old-pass"), true);
assert.equal(await verifyAdminPassword(db, "nope"), false);

await setAdminPassword(db, "new-pass-123");
assert.equal(await verifyAdminPassword(db, "new-pass-123"), true);
assert.equal(await verifyAdminPassword(db, "old-pass"), false);
assert.equal(await verifyAdminPassword(db, ""), false);

// a stored hash keeps its own iteration count; out-of-range counts never verify
const { pbkdf2Hash, verifyStoredHash } = await import("./admin-credentials.ts");
const h50 = await pbkdf2Hash("pw", "00112233445566778899aabbccddeeff", 50_000);
assert.equal(await verifyStoredHash("pw", h50, "00112233445566778899aabbccddeeff"), true);
assert.equal(await verifyStoredHash("pw", h50.replace("$50000$", "$150000$"), "00112233445566778899aabbccddeeff"), false);
