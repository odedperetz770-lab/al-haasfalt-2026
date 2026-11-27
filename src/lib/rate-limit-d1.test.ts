import assert from "node:assert/strict";
import { DatabaseSync } from "node:sqlite";
import { checkRateLimit, peekRateLimit, checkRateLimits, clearRateLimit, purgeOldRateLimits } from "./rate-limit-d1.ts";

function fakeD1() {
  const sqlite = new DatabaseSync(":memory:");
  const prepare = (sql: string) => {
    let args: unknown[] = [];
    const stmt = {
      bind(...values: unknown[]) { args = values; return stmt; },
      async run() { sqlite.prepare(sql).run(...(args as any[])); return { success: true }; },
      async first<T>() { return (sqlite.prepare(sql).get(...(args as any[])) as T) ?? null; },
    };
    return stmt;
  };
  return { prepare } as any;
}

const db = fakeD1();
const t0 = 1_700_000_000_000;
// lazily creates the table; first 3 pass, 4th is limited
for (let i = 1; i <= 3; i++) assert.equal((await checkRateLimit(db, "k", 3, 60, undefined, t0 + i)).limited, false);
const over = await checkRateLimit(db, "k", 3, 60, undefined, t0 + 10);
assert.equal(over.limited, true);
assert.equal(over.count, 4);
// other key unaffected
assert.equal((await checkRateLimit(db, "other", 3, 60, undefined, t0)).limited, false);
// window rolls over
assert.equal((await checkRateLimit(db, "k", 3, 60, undefined, t0 + 61_000)).limited, false);
// peek
for (let i = 0; i < 5; i++) await checkRateLimit(db, "f", 5, 3600, undefined, t0);
assert.equal(await peekRateLimit(db, "f", 5, 3600, t0 + 1000), true);
assert.equal(await peekRateLimit(db, "f", 5, 3600, t0 + 3_700_000), false);
assert.equal(await peekRateLimit(db, "nokey", 5, 3600, t0), false);
// missing DB falls back
assert.equal((await checkRateLimit(null, "k", 3, 60, () => true)).limited, true);
assert.equal((await checkRateLimit(null, "k", 3, 60)).limited, false);
// multi-limit
const hit = await checkRateLimits(db, "route", "1.2.3.4", [{ limit: 1, windowSec: 3600, tag: "h" }, { limit: 5, windowSec: 86400, tag: "d" }]);
assert.equal(hit, null);
const hit2 = await checkRateLimits(db, "route", "1.2.3.4", [{ limit: 1, windowSec: 3600, tag: "h" }]);
assert.equal(hit2?.limited, true);

// clear and purge
await checkRateLimit(db, "c1", 1, 60, undefined, t0);
await checkRateLimit(db, "c1", 1, 60, undefined, t0);
assert.equal(await peekRateLimit(db, "c1", 2, 60, t0), true);
await clearRateLimit(db, "c1");
assert.equal(await peekRateLimit(db, "c1", 2, 60, t0), false);
await checkRateLimit(db, "old", 5, 60, undefined, t0);
await checkRateLimit(db, "fresh", 5, 60, undefined, t0 + 3 * 86_400_000);
await purgeOldRateLimits(db, 2 * 86400, t0 + 3 * 86_400_000);
assert.equal(await peekRateLimit(db, "old", 1, 10 ** 9, t0 + 3 * 86_400_000), false, "old row purged");
assert.equal(await peekRateLimit(db, "fresh", 1, 10 ** 9, t0 + 3 * 86_400_000), true, "fresh row kept");
