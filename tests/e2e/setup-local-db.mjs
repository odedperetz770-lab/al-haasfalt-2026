#!/usr/bin/env node
// Builds a fresh LOCAL D1 database (wrangler --local, never remote) for the E2E suite.
//
// The migrations folder cannot be replayed on an empty database as-is: production
// drifted outside the migrations (tables/columns created by hand before the
// migration that formalised them). This script reproduces that historical shape
// so every migration applies, and marks a migration as applied only when its
// change already exists ("duplicate column" / "already exists").
//
// Usage: node tests/e2e/setup-local-db.mjs [--fresh]
import { readFileSync } from "node:fs";
import { execSync } from "node:child_process";
import { rmSync } from "node:fs";

const sh = (cmd) => {
  try {
    return { ok: true, out: execSync(cmd, { encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] }) };
  } catch (e) {
    return { ok: false, out: `${e.stdout ?? ""}${e.stderr ?? ""}` };
  }
};
const d1 = (sql) => sh(`npx wrangler d1 execute DB --local --command "${sql.replace(/"/g, '\\"')}"`);

if (process.argv.includes("--fresh")) rmSync(".wrangler/state/v3/d1", { recursive: true, force: true });

// 0028 renames service_name/price: production created service_prices before 0025 with that shape.
d1("CREATE TABLE IF NOT EXISTS service_prices (service_id TEXT PRIMARY KEY, price REAL NOT NULL, service_name TEXT NOT NULL, updated_at TEXT NOT NULL);");
// 0060 adds keep_requested to driver_shield_requests, a legacy table production created outside the migrations.
d1("CREATE TABLE IF NOT EXISTS driver_shield_requests (id TEXT PRIMARY KEY, created_at TEXT);");

const KNOWN_COLUMN_FIXES = {
  // 0052 copies company_id/phone_norm, which production added to local_businesses by hand.
  "0052_local_businesses_multi_category.sql": [
    "ALTER TABLE local_businesses ADD COLUMN company_id TEXT;",
    "ALTER TABLE local_businesses ADD COLUMN phone_norm TEXT;",
  ],
};

for (let i = 0; i < 40; i++) {
  const r = sh("npx wrangler d1 migrations apply DB --local");
  if (r.ok && !/ERROR/.test(r.out)) {
    // Production-only columns (prod-schema-parity.sql): without them order numbers, email retries and
    // secure-link expiry fail locally while they work live. A column that already exists is skipped.
    const parity = readFileSync(new URL("./prod-schema-parity.sql", import.meta.url), "utf8")
      .split("\n").filter((l) => /^(ALTER|CREATE)/.test(l));
    let added = 0;
    for (const stmt of parity) { const r2 = sh(`npx wrangler d1 execute DB --local --command "${stmt}"`); if (r2.ok) added++; }
    console.log(`local D1: all migrations applied; production parity: ${added}/${parity.length} statements`);
    process.exit(0);
  }
  const pending = (sh("npx wrangler d1 migrations list DB --local").out.match(/\d{4}_[a-z0-9_]+\.sql/) || [])[0];
  const err = (r.out.match(/ERROR[^\n]*/) || [""])[0];
  if (!pending) {
    console.error("migration failed and nothing pending?", err);
    process.exit(1);
  }
  if (/duplicate column|already exists/i.test(err)) {
    d1(`INSERT INTO d1_migrations (name) VALUES ('${pending}');`);
    console.log(`marked ${pending} as applied (its change already exists)`);
  } else if (KNOWN_COLUMN_FIXES[pending]) {
    for (const s of KNOWN_COLUMN_FIXES[pending]) d1(s);
    console.log(`prepared historical columns for ${pending}`);
    delete KNOWN_COLUMN_FIXES[pending];
  } else {
    console.error(`cannot apply ${pending}: ${err}`);
    process.exit(1);
  }
}
console.error("gave up after 40 rounds");
process.exit(1);
