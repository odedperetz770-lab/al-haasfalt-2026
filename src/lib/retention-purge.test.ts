// Retention / early-deletion tests. Dummy data only (node:sqlite in memory, R2 as a Set).
import assert from "node:assert/strict";
import { DatabaseSync } from "node:sqlite";
import { PENDING_APPROVAL, type RetentionOptions } from "./retention.ts";
import { findDueCases, payloadFileKeys, planCasePurge, purgeCase, retryPendingFileDeletes, scanUncoveredTables, UNCOVERED_TABLES } from "./retention-purge.ts";

const OFF: RetentionOptions = { ...PENDING_APPROVAL };
const ON = (over: Partial<RetentionOptions>): RetentionOptions => ({ ...OFF, ...over });
const ALL_ON: RetentionOptions = { fullQueueScan: true, purgeDeliveredAwaitingClient: true, purgeDocImages: true, clearUnpaidContact: true, purgeRevisionMessages: true, earlyDeletionTool: true };

/** D1 surface over node:sqlite. batch() is one transaction, like D1. beforeBatch simulates a concurrent writer. */
function fakeD1(sqlite: DatabaseSync, hooks: { beforeBatch?: () => void } = {}) {
  const make = (sql: string) => {
    let args: unknown[] = [];
    const stmt = {
      sql,
      get args() { return args; },
      bind(...values: unknown[]) { args = values; return stmt; },
      async run() { sqlite.prepare(sql).run(...(args as any[])); return { success: true }; },
      async all<T>() { return { results: sqlite.prepare(sql).all(...(args as any[])) as T[] }; },
      async first<T>() { return (sqlite.prepare(sql).get(...(args as any[])) as T) ?? null; },
    };
    return stmt;
  };
  return {
    prepare: make,
    async batch(statements: Array<ReturnType<typeof make>>) {
      hooks.beforeBatch?.();
      sqlite.exec("BEGIN");
      try {
        for (const s of statements) sqlite.prepare(s.sql).run(...(s.args as any[]));
        sqlite.exec("COMMIT");
      } catch (e) {
        sqlite.exec("ROLLBACK");
        throw e;
      }
      return [];
    },
  };
}
function fakeBucket(keys: string[], failOn: string[] = []) {
  const store = new Set(keys);
  const fail = new Set(failOn);
  return {
    store,
    fail,
    async delete(key: string) {
      if (fail.has(key)) throw new Error("R2 down (dummy)");
      store.delete(key);
    },
  };
}

const NOW = Date.parse("2026-11-19T12:00:00Z");
const ago = (d: number) => new Date(NOW - d * 86_400_000).toISOString();

function freshDb(hooks: { beforeBatch?: () => void } = {}) {
  const sqlite = new DatabaseSync(":memory:");
  sqlite.exec(`
    CREATE TABLE service_requests (id TEXT PRIMARY KEY, service_type TEXT, status TEXT NOT NULL, contact_name TEXT NOT NULL,
      contact_email TEXT NOT NULL, contact_phone TEXT NOT NULL, payload_json TEXT NOT NULL, revision_count INTEGER NOT NULL DEFAULT 0,
      created_at TEXT, updated_at TEXT NOT NULL, delivered_at TEXT);
    CREATE TABLE cv_files (id TEXT PRIMARY KEY, service_request_id TEXT NOT NULL, storage_key TEXT NOT NULL);
    CREATE TABLE secure_links (id TEXT PRIMARY KEY, token TEXT, service_request_id TEXT NOT NULL);
    CREATE TABLE revision_requests (id TEXT PRIMARY KEY, service_request_id TEXT NOT NULL, message TEXT);
    CREATE TABLE payments (id TEXT PRIMARY KEY, service_request_id TEXT, status TEXT NOT NULL);
    CREATE TABLE audit_logs (id INTEGER PRIMARY KEY, action_type TEXT, entity_id TEXT, description TEXT);
    CREATE TABLE concierge_log (id TEXT PRIMARY KEY, created_at TEXT NOT NULL, message TEXT);
  `);
  const add = (id: string, status: string, updated: number, delivered: number | null, payload: object = {}) =>
    sqlite.prepare(`INSERT INTO service_requests (id, service_type, status, contact_name, contact_email, contact_phone, payload_json, created_at, updated_at, delivered_at)
                    VALUES (?, 'cv_polish', ?, 'שם דמה', 'demo@example.test', '050-0000000', ?, ?, ?, ?)`)
      .run(id, status, JSON.stringify(payload), ago(updated), ago(updated), delivered === null ? null : ago(delivered));
  return { sqlite, db: fakeD1(sqlite, hooks), add };
}
const n = (s: DatabaseSync, sql: string) => (s.prepare(sql).get() as any).n as number;
const payloadOf = (s: DatabaseSync, id: string) => JSON.parse((s.prepare(`SELECT payload_json p FROM service_requests WHERE id=?`).get(id) as any).p);

// --- 1. Selection: base window vs full scan; aiJob rows cannot block the queue (item 3) ---
{
  const { db, add } = freshDb();
  for (let i = 0; i < 200; i++) add(`job-${i}`, "COMPLETED", 400 + i, 400 + i, { aiJob: { kind: "cv" } }); // old, final, but a job is pending
  add("due-behind", "COMPLETED", 120, 120, { cvText: "דמה" });
  // Full scan (fix behind fullQueueScan): the due case is found even with limit 50 and 200 blocked rows ahead.
  const full = await findDueCases(db, NOW, 50, ON({ fullQueueScan: true }));
  assert.deepEqual(full.map((d) => d.row.id), ["due-behind"], "aiJob rows are excluded in SQL, so they cannot fill the batch");
  // Base window (switch off): 200 rows still fit in the base 500 window, so the due case is found too...
  assert.deepEqual((await findDueCases(db, NOW, 50)).map((d) => d.row.id), ["due-behind"]);
  // ...but with 500+ older never-due rows the base window never reaches it (the old behaviour, kept until approval).
  for (let i = 0; i < 500; i++) add(`active-${i}`, "IN_PROGRESS", 700 + i, null, {});
  assert.deepEqual((await findDueCases(db, NOW, 50)).map((d) => d.row.id), [], "base window: blocked, as before 19.11");
  assert.deepEqual((await findDueCases(db, NOW, 50, ON({ fullQueueScan: true }))).map((d) => d.row.id), ["due-behind"], "full scan: reached");
}
{
  const { db, add } = freshDb();
  add("done-old", "COMPLETED", 120, 120);
  add("revision-active", "IN_PROGRESS", 3, 200);
  add("revised-recent", "COMPLETED", 5, 200);
  add("partial", "PAID", 300, null);
  add("waiting", "WAITING_FOR_CLIENT", 100, 100);
  add("unpaid-old", "AWAITING_PAYMENT", 40, null);
  add("unpaid-recent", "AWAITING_PAYMENT", 5, null);
  assert.deepEqual((await findDueCases(db, NOW, 50)).map((d) => `${d.row.id}:${d.why}`).sort(), ["done-old:delivered", "unpaid-old:unpaid"]);
  assert.deepEqual((await findDueCases(db, NOW, 50, ALL_ON)).map((d) => d.row.id).sort(), ["done-old", "unpaid-old", "waiting"]);
}

// --- 2. Keys: docImages only behind purgeDocImages ---
const pl = { aiJob: { storageKey: "a" }, photoKey: "b", cvCustomFiles: [{ key: "c" }], docImages: [{ key: "d" }, { key: "" }], evidenceFilesJson: '[{"storageKey":"e"}]' };
assert.deepEqual(payloadFileKeys(pl).sort(), ["a", "b", "c", "e"], "base keys only");
assert.deepEqual(payloadFileKeys(pl, { purgeDocImages: true }).sort(), ["a", "b", "c", "d", "e"]);

// --- 3. A revision starts DURING the purge, before the commit (item 1) ---
{
  let fire = true;
  let sqliteRef: DatabaseSync;
  const { sqlite, db, add } = freshDb({
    beforeBatch: () => {
      if (!fire) return;
      fire = false;
      // The customer asks for a revision and the job writes a new file, between plan and commit.
      sqliteRef.prepare(`UPDATE service_requests SET revision_count = revision_count + 1, status='IN_PROGRESS', updated_at=? WHERE id='case-r'`).run(new Date(NOW).toISOString());
      sqliteRef.prepare(`UPDATE service_requests SET payload_json=? WHERE id='case-r'`).run(JSON.stringify({ cvText: "תוכן חדש מהתיקון" }));
      sqliteRef.prepare(`INSERT INTO cv_files VALUES ('new','case-r','cv/r-v2.docx')`).run();
    },
  });
  sqliteRef = sqlite;
  add("case-r", "COMPLETED", 120, 120, { cvText: "ישן" });
  sqlite.exec(`INSERT INTO cv_files VALUES ('old','case-r','cv/r-v1.docx'); INSERT INTO secure_links VALUES ('l','tok','case-r');`);
  const bucket = fakeBucket(["cv/r-v1.docx", "cv/r-v2.docx"]);
  const res = await purgeCase(db, [bucket], "case-r", "delivered");
  assert.equal(res.purged, false);
  assert.equal(res.conflict, true, "commit refused: the case changed");
  assert.deepEqual(payloadOf(sqlite, "case-r"), { cvText: "תוכן חדש מהתיקון" }, "new content kept");
  assert.equal(bucket.store.size, 2, "no file deleted, old or new");
  assert.equal(n(sqlite, `SELECT COUNT(*) n FROM cv_files WHERE service_request_id='case-r'`), 2);
  assert.equal(n(sqlite, `SELECT COUNT(*) n FROM secure_links`), 1, "portal link kept");
}
// A new file alone (no status change) also blocks the commit.
{
  let fire = true;
  let sqliteRef: DatabaseSync;
  const { sqlite, db, add } = freshDb({ beforeBatch: () => { if (fire) { fire = false; sqliteRef.prepare(`INSERT INTO cv_files VALUES ('x','case-f','cv/f-new.pdf')`).run(); } } });
  sqliteRef = sqlite;
  add("case-f", "COMPLETED", 120, 120, { cvText: "דמה" });
  const res = await purgeCase(db, [fakeBucket(["cv/f-new.pdf"])], "case-f", "delivered");
  assert.equal(res.conflict, true);
  assert.equal(payloadOf(sqlite, "case-f").cvText, "דמה");
}
// After the commit, a revision cannot start (portal link gone, revision counter refuses a purged row),
// and a file written after the plan is never in the delete list.
{
  const { sqlite, db, add } = freshDb();
  add("case-p", "COMPLETED", 120, 120, { cvText: "דמה" });
  sqlite.exec(`INSERT INTO cv_files VALUES ('o','case-p','cv/p-v1.pdf')`);
  const bucket = fakeBucket(["cv/p-v1.pdf"]);
  const res = await purgeCase(db, [bucket], "case-p", "delivered", "2026-11-19T12:00:00.000Z", OFF, {
    afterFileDelete: async () => {
      sqlite.prepare(`INSERT INTO cv_files VALUES ('late','case-p','cv/p-late.pdf')`).run();
      bucket.store.add("cv/p-late.pdf");
    },
  });
  assert.equal(res.purged, true);
  assert.ok(bucket.store.has("cv/p-late.pdf"), "a file created mid-purge is not deleted");
  // The revision counter's guard (cv-polish-db.ts tryIncrementRevisionCount) on the purged row:
  const inc = sqlite.prepare(`UPDATE service_requests SET revision_count = revision_count + 1 WHERE id = ? AND revision_count < 2 AND payload_json NOT LIKE '%"purgedAt"%' RETURNING revision_count`).get("case-p");
  assert.equal(inc, undefined, "no revision on a purged case");
}

// --- 3b. Changes AFTER the scan picked the case and BEFORE the plan: eligibility is re-checked on fresh state ---
{
  const T = new Date(NOW).toISOString();
  const { sqlite, db, add } = freshDb();
  add("rev", "COMPLETED", 120, 120, { cvText: "ישן" });
  add("paid-now", "AWAITING_PAYMENT", 40, null, { freeText: "דמה" });
  add("paid-lag", "AWAITING_PAYMENT", 40, null, { freeText: "דמה" });
  add("touched", "COMPLETED", 120, 120, { cvText: "דמה" });
  add("job", "COMPLETED", 120, 120, { cvText: "דמה" });
  const picked = await findDueCases(db, NOW, 50);
  assert.deepEqual(picked.map((d) => d.row.id).sort(), ["job", "paid-lag", "paid-now", "rev", "touched"]);
  // In between: a revision with new content; a payment (status + payment row); a payment row only
  // (webhook ahead of the status); a fresh update; an AI job starting.
  sqlite.prepare(`UPDATE service_requests SET status='IN_PROGRESS', revision_count=1, updated_at=?, payload_json=? WHERE id='rev'`).run(T, JSON.stringify({ cvText: "תוכן חדש" }));
  sqlite.prepare(`UPDATE service_requests SET status='PAID', updated_at=? WHERE id='paid-now'`).run(T);
  sqlite.exec(`INSERT INTO payments VALUES ('p-now','paid-now','COMPLETED'), ('p-lag','paid-lag','COMPLETED');`);
  sqlite.prepare(`UPDATE service_requests SET updated_at=? WHERE id='touched'`).run(T);
  sqlite.prepare(`UPDATE service_requests SET payload_json=? WHERE id='job'`).run(JSON.stringify({ cvText: "דמה", aiJob: { kind: "cv" } }));
  for (const { row, why } of picked) {
    const r = await purgeCase(db, [fakeBucket([])], row.id, why, T);
    assert.equal(r.purged, false, `${row.id} not purged`);
    assert.equal(r.notEligible, true, `${row.id}: stale scan reason refused`);
  }
  assert.equal(payloadOf(sqlite, "rev").cvText, "תוכן חדש", "revision content kept");
  assert.equal(n(sqlite, `SELECT COUNT(*) n FROM service_requests WHERE payload_json LIKE '%purgedAt%'`), 0, "nothing purged");
  // A manual request ignores the period (by design) but still goes through the same commit.
  assert.equal((await purgeCase(db, [fakeBucket([])], "touched", "request", T)).purged, true);
}

// --- 3c. Between plan and commit: a payment row only (the service_requests row is unchanged),
// and a changed storage_key on an existing file row. Only the atomic conditions catch these.
{
  let fire: (() => void) | null = null;
  const { sqlite, db, add } = freshDb({ beforeBatch: () => { const f = fire; fire = null; f?.(); } });
  add("unpaid", "AWAITING_PAYMENT", 40, null, { freeText: "דמה" });
  fire = () => sqlite.exec(`INSERT INTO payments VALUES ('late','unpaid','COMPLETED')`);
  const r1 = await purgeCase(db, [fakeBucket([])], "unpaid", "unpaid", new Date(NOW).toISOString());
  assert.equal(r1.purged, false);
  assert.equal(r1.conflict, true, "eligibility inside the commit: a completed payment blocks the unpaid purge");
  assert.equal(payloadOf(sqlite, "unpaid").freeText, "דמה");

  add("keychg", "COMPLETED", 120, 120, { cvText: "דמה" });
  sqlite.exec(`INSERT INTO cv_files VALUES ('k1','keychg','cv/k-old.pdf')`);
  fire = () => sqlite.exec(`UPDATE cv_files SET storage_key='cv/k-new.pdf' WHERE id='k1'`);
  const b = fakeBucket(["cv/k-old.pdf", "cv/k-new.pdf"]);
  const r2 = await purgeCase(db, [b], "keychg", "delivered", new Date(NOW).toISOString());
  assert.equal(r2.conflict, true, "same row id, different key: conflict");
  assert.equal(b.store.size, 2, "no file deleted");
  assert.equal((sqlite.prepare(`SELECT storage_key k FROM cv_files WHERE id='k1'`).get() as any).k, "cv/k-new.pdf", "new mapping kept");
}

// --- 4. Storage: each bucket missing in turn, failure mid-way, recovery (item 2) ---
{
  const { sqlite, db, add } = freshDb();
  add("case-s", "COMPLETED", 120, 120, { cvText: "דמה", photoKey: "photo/s.jpg", evidenceFilesJson: JSON.stringify([{ storageKey: "ev/s.pdf" }]) });
  sqlite.exec(`INSERT INTO cv_files VALUES ('s1','case-s','cv/s.pdf'); INSERT INTO secure_links VALUES ('ls','tok-s','case-s');`);
  const cv = fakeBucket(["cv/s.pdf", "photo/s.jpg"]); // files live in CV_FILES ...
  const ev = fakeBucket(["ev/s.pdf"]); // ... and in EVIDENCE_FILES
  const unchanged = () => {
    assert.equal(payloadOf(sqlite, "case-s").cvText, "דמה", "content kept");
    assert.equal(n(sqlite, `SELECT COUNT(*) n FROM cv_files`), 1, "references kept");
    assert.equal(n(sqlite, `SELECT COUNT(*) n FROM secure_links`), 1);
    assert.equal(cv.store.size + ev.store.size, 3, "no file deleted");
  };
  for (const [label, pair] of [["CV_FILES missing", [undefined, ev]], ["EVIDENCE_FILES missing", [cv, undefined]], ["both missing", [undefined, undefined]]] as const) {
    const r = await purgeCase(db, pair as any, "case-s", "delivered");
    assert.equal(r.purged, false, label);
    assert.equal(r.storageUnavailable, true, `${label}: stop, no false success`);
    unchanged();
  }

  // Mid-way: CV_FILES fails on one key after the commit -> that key stays pending.
  cv.fail.add("photo/s.jpg");
  const mid = await purgeCase(db, [cv, ev], "case-s", "delivered", "2026-11-19T12:00:00.000Z");
  assert.equal(mid.purged, true);
  assert.deepEqual(mid.pendingKeys, ["photo/s.jpg"]);
  assert.deepEqual(payloadOf(sqlite, "case-s").pendingFileKeys, ["photo/s.jpg"], "pending key kept for retry");
  assert.ok(cv.store.has("photo/s.jpg") && !cv.store.has("cv/s.pdf") && ev.store.size === 0);

  // Retry with either bucket missing: nothing changes, still pending, not reported as done.
  for (const pair of [[undefined, ev], [cv, undefined]] as const) {
    const r = await retryPendingFileDeletes(db, pair as any);
    assert.equal(r.storageUnavailable, true);
    assert.equal(r.stillPending, 1);
    assert.deepEqual(payloadOf(sqlite, "case-s").pendingFileKeys, ["photo/s.jpg"]);
  }
  // Retry with storage back but the key still failing: still pending.
  assert.equal((await retryPendingFileDeletes(db, [cv, ev])).stillPending, 1);
  // Recovery: cleared; a second retry has nothing to do.
  cv.fail.clear();
  assert.equal((await retryPendingFileDeletes(db, [cv, ev])).stillPending, 0);
  assert.equal(cv.store.size, 0);
  assert.deepEqual(payloadOf(sqlite, "case-s"), { purgedAt: "2026-11-19T12:00:00.000Z", purgeReason: "delivered" });
  assert.equal((await retryPendingFileDeletes(db, [cv, ev])).cases, 0);
  assert.equal((await purgeCase(db, [cv, ev], "case-s", "delivered")).alreadyPurged, true, "purging again is a no-op");
}

// --- 5. Exact case, required records kept, dry run = execution ---
{
  const { sqlite, db, add } = freshDb();
  add("case-a", "COMPLETED", 120, 120, { cvText: "דמה", evidenceFilesJson: JSON.stringify([{ storageKey: "ev/a.pdf" }]), docImages: [{ key: "img/a-selfie.jpg", role: "selfie" }] });
  add("case-b", "COMPLETED", 120, 120, { cvText: "דמה ב" });
  sqlite.exec(`INSERT INTO cv_files VALUES ('f1','case-a','cv/a-v0.pdf'),('f2','case-a','cv/a-v1.docx'),('f9','case-b','cv/b.pdf');
    INSERT INTO secure_links VALUES ('l1','tok-a','case-a'),('l9','tok-b','case-b');
    INSERT INTO revision_requests VALUES ('r1','case-a','תיקון דמה');
    INSERT INTO payments VALUES ('p1','case-a','COMPLETED');
    INSERT INTO audit_logs (action_type, entity_id, description) VALUES ('SELF_HELP_ACK','order-a','ackVersion=2026-11-05');`);
  const cv = fakeBucket(["cv/a-v0.pdf", "cv/a-v1.docx", "img/a-selfie.jpg", "cv/b.pdf"]);
  const ev = fakeBucket(["ev/a.pdf"]);
  const plan = await planCasePurge(db, "case-a");
  assert.deepEqual(plan.fileKeys.sort(), ["cv/a-v0.pdf", "cv/a-v1.docx", "ev/a.pdf"], "docImages not in the base purge");
  const res = await purgeCase(db, [cv, ev], "case-a", "delivered");
  assert.deepEqual(res.fileKeys.sort(), plan.fileKeys.sort(), "execution = dry run");
  assert.deepEqual([...cv.store].sort(), ["cv/b.pdf", "img/a-selfie.jpg"], "neighbour's file and docImages (switch off) kept");
  assert.equal(n(sqlite, `SELECT COUNT(*) n FROM cv_files WHERE service_request_id='case-b'`), 1);
  assert.equal(n(sqlite, `SELECT COUNT(*) n FROM secure_links WHERE service_request_id='case-b'`), 1);
  assert.equal(n(sqlite, `SELECT COUNT(*) n FROM secure_links WHERE service_request_id='case-a'`), 0);
  assert.equal(n(sqlite, `SELECT COUNT(*) n FROM revision_requests`), 1, "revision message kept (switch off)");
  assert.equal(n(sqlite, `SELECT COUNT(*) n FROM payments`), 1);
  assert.equal(n(sqlite, `SELECT COUNT(*) n FROM audit_logs`), 1);
  assert.equal((sqlite.prepare(`SELECT contact_email e FROM service_requests WHERE id='case-a'`).get() as any).e, "demo@example.test");
  assert.equal(payloadOf(sqlite, "case-b").cvText, "דמה ב");
  assert.equal((await planCasePurge(db, "case-")).found, false, "no prefix match");
}

// --- 6. Switches on (only after approval) ---
{
  const { sqlite, db, add } = freshDb();
  add("unpaid", "AWAITING_PAYMENT", 40, null, { freeText: "דמה" });
  add("paid", "COMPLETED", 120, 120, { docImages: [{ key: "img/p.jpg" }] });
  sqlite.exec(`INSERT INTO revision_requests VALUES ('r1','paid','תיקון דמה'); INSERT INTO payments VALUES ('p1','paid','COMPLETED');`);
  const b = fakeBucket(["img/p.jpg"]);
  await purgeCase(db, [b], "unpaid", "unpaid", undefined, ALL_ON);
  const u = sqlite.prepare(`SELECT * FROM service_requests WHERE id='unpaid'`).get() as any;
  assert.equal(u.contact_name + u.contact_email + u.contact_phone, "");
  await purgeCase(db, [b], "paid", "delivered", undefined, ALL_ON);
  assert.equal((sqlite.prepare(`SELECT contact_email e FROM service_requests WHERE id='paid'`).get() as any).e, "demo@example.test", "paid keeps contact even with switches on");
  assert.equal(n(sqlite, `SELECT COUNT(*) n FROM revision_requests`), 0);
  assert.equal(b.store.size, 0, "docImages deleted with the switch on");
}

// --- 7. Report-only scan ---
{
  const { sqlite, db } = freshDb();
  sqlite.prepare(`INSERT INTO concierge_log VALUES ('c1', ?, 'שאלה דמה'), ('c2', ?, 'שאלה דמה')`).run(ago(120), ago(3));
  const report = await scanUncoveredTables(db, NOW);
  assert.equal(report.length, UNCOVERED_TABLES.length);
  assert.equal(report.find((r) => r.table === "concierge_log")?.count, 1);
  assert.equal(report.find((r) => r.table === "lt_cases")?.count, null);
  assert.equal(n(sqlite, `SELECT COUNT(*) n FROM concierge_log`), 2);
}

console.log("retention-purge tests passed");
