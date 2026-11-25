import { DatabaseSync } from "node:sqlite";
import {
  openRevisionWindow,
  recordRevisionSubmission,
  resolveRevisionWindow,
  MAX_REVISION_SUBMISSIONS,
  REVISION_WINDOW_HOURS,
} from "./revision-window.ts";

function assert(cond: unknown, message: string) {
  if (!cond) throw new Error(message);
}

/** Minimal D1 surface over node:sqlite - enough for revision-window.ts. */
function fakeD1() {
  const sqlite = new DatabaseSync(":memory:");
  const prepare = (sql: string) => {
    let args: unknown[] = [];
    const stmt = {
      bind(...values: unknown[]) {
        args = values;
        return stmt;
      },
      async run() {
        sqlite.prepare(sql).run(...(args as any[]));
        return { success: true };
      },
      async first<T>() {
        return (sqlite.prepare(sql).get(...(args as any[])) as T) ?? null;
      },
      async all<T>() {
        return { results: sqlite.prepare(sql).all(...(args as any[])) as T[] };
      },
    };
    return stmt;
  };
  return { prepare } as any;
}

const db = fakeD1();
const t0 = Date.parse("2026-10-01T09:00:00Z");
const hour = 60 * 60 * 1000;

// First email opens a fresh 72h window.
const first = await openRevisionWindow(db, "sr-1", "payment", t0);
assert(!first.reused, "first window is fresh");
assert(Date.parse(first.expiresAt) === t0 + REVISION_WINDOW_HOURS * hour, "72h from first open");

// A later email for the same order reuses the open window: no extension.
const second = await openRevisionWindow(db, "sr-1", "delivery", t0 + 10 * hour);
assert(second.reused, "second email reuses the open window");
assert(second.expiresAt === first.expiresAt, "expiry is not extended");
assert(second.token !== first.token, "a new link token is issued");

// Other orders are unaffected.
const other = await openRevisionWindow(db, "sr-2", "payment", t0 + 10 * hour);
assert(!other.reused && Date.parse(other.expiresAt) === t0 + 82 * hour, "other order gets its own window");

// Both links share one submission quota.
const w1 = await resolveRevisionWindow(db, first.token);
const w2 = await resolveRevisionWindow(db, second.token);
assert(w1 && w2, "both tokens resolve");
let accepted = 0;
for (let i = 0; i < MAX_REVISION_SUBMISSIONS + 2; i++) {
  const id = i % 2 === 0 ? w1!.id : w2!.id;
  if (await recordRevisionSubmission(db, id, t0 + 11 * hour)) accepted++;
}
assert(accepted === MAX_REVISION_SUBMISSIONS, `quota shared across links, accepted ${accepted}`);
assert((await recordRevisionSubmission(db, (await resolveRevisionWindow(db, other.token))!.id, t0 + 11 * hour)) === true, "other order quota untouched");

// A token opened later inherits the used-up count (no quota reset by email).
const third = await openRevisionWindow(db, "sr-1", "delivery", t0 + 20 * hour);
const w3 = await resolveRevisionWindow(db, third.token);
assert(third.reused && w3!.submission_count === MAX_REVISION_SUBMISSIONS, "new token inherits the count");
assert(!(await recordRevisionSubmission(db, w3!.id, t0 + 21 * hour)), "exhausted window stays exhausted");

// After expiry, the next email opens a fresh window.
const fresh = await openRevisionWindow(db, "sr-1", "delivery", t0 + 73 * hour);
assert(!fresh.reused && Date.parse(fresh.expiresAt) === t0 + 145 * hour, "expired window is replaced by a fresh one");
assert(!(await recordRevisionSubmission(db, w1!.id, t0 + 73 * hour)), "expired token cannot submit");

console.log("revision-window: ok");
