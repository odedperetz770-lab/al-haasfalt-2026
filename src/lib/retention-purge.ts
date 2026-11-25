/**
 * Purging customer content: the weekly sweep and the early deletion that the
 * privacy policy promises on request.
 *
 * What is deleted (base scope): the case's R2 files that the base purge listed
 * (cv_files rows + aiJob/photo/cvCustomFiles/evidence keys in the payload), its
 * cv_files rows, its portal links (secure_links) and the payload (CV text, answers).
 * What stays: the service_requests row (service, status, dates, name/contact today),
 * payments, tax_documents and the SELF_HELP_ACK consent rows. Wider deletion is
 * behind PENDING_APPROVAL in retention.ts.
 *
 * How a purge is done safely (19.11.2026):
 *  1. Plan: read the row and its file rows; nothing changes.
 *  2. Commit, in ONE transaction (D1 batch), and only if nothing changed since the
 *     plan (status, updated_at, revision_count, payload and the set of file rows):
 *     the payload becomes a marker that lists the file keys still to delete, the
 *     planned file rows and the portal links go. A revision, a new file or a status
 *     change in between makes the commit a no-op: nothing is deleted.
 *  3. Only then the R2 objects are deleted. Keys that fail (or have no bucket) stay
 *     in the marker's pendingFileKeys and the next run retries them.
 *  If files are referenced but no storage binding is available, step 2 is not done.
 */
import { DELIVERED_RETENTION_DAYS, PENDING_APPROVAL, UNPAID_RETENTION_DAYS, UNPAID_STATUSES, finalStatuses, purgeReason, type PurgeReason, type RetentionOptions } from "./retention.ts";

export interface DbStatement {
  bind(...values: unknown[]): DbStatement;
  run(): Promise<unknown>;
  all<T = Record<string, unknown>>(): Promise<{ results?: T[] }>;
  first<T = Record<string, unknown>>(): Promise<T | null>;
}
export interface DbLike {
  prepare(sql: string): DbStatement;
  /** D1: runs the statements as one transaction (all or nothing). */
  batch(statements: DbStatement[]): Promise<unknown>;
}
export interface BucketLike {
  delete(key: string): Promise<unknown>;
}

export type PurgeCause = PurgeReason | "request";

export interface CaseRow {
  id: string;
  service_type?: string;
  status: string;
  updated_at: string;
  delivered_at?: string | null;
  payload_json?: string | null;
  revision_count?: number | null;
}

const DAY = 86_400_000;
const BASE_WINDOW = 500;

/**
 * Cases due now.
 * - Base (fullQueueScan off): exactly the old selection - the 500 oldest non-purged
 *   rows, filtered by the rule. Due cases behind them wait, as before.
 * - fullQueueScan on: the SQL holds the whole rule (incl. aiJob), so every returned
 *   row is due and rows that are never due cannot fill the batch.
 */
export async function findDueCases(
  db: DbLike,
  nowMs = Date.now(),
  limit = 50,
  opts: RetentionOptions = PENDING_APPROVAL,
): Promise<Array<{ row: CaseRow; why: PurgeReason }>> {
  const keep = (rows: CaseRow[]) => {
    const out: Array<{ row: CaseRow; why: PurgeReason }> = [];
    for (const row of rows) {
      const why = purgeReason(row, nowMs, opts);
      if (why) out.push({ row, why });
      if (out.length >= limit) break;
    }
    return out;
  };
  if (!opts.fullQueueScan) {
    const { results } = await db
      .prepare(`SELECT id, service_type, status, updated_at, delivered_at, payload_json FROM service_requests
                 WHERE payload_json NOT LIKE '%"purgedAt"%' ORDER BY updated_at LIMIT ${BASE_WINDOW}`)
      .all<CaseRow>();
    return keep(results ?? []);
  }
  const deliveredCut = new Date(nowMs - DELIVERED_RETENTION_DAYS * DAY).toISOString();
  const unpaidCut = new Date(nowMs - UNPAID_RETENTION_DAYS * DAY).toISOString();
  const finals = finalStatuses(opts);
  const marks = (n: number) => Array.from({ length: n }, () => "?").join(",");
  const { results } = await db
    .prepare(
      `SELECT id, service_type, status, updated_at, delivered_at, payload_json FROM service_requests
        WHERE payload_json NOT LIKE '%"purgedAt"%' AND payload_json NOT LIKE '%"aiJob"%'
          AND ((status IN (${marks(finals.length)}) AND updated_at < ? AND (delivered_at IS NULL OR delivered_at < ?))
            OR (status IN (${marks(UNPAID_STATUSES.length)}) AND delivered_at IS NULL AND updated_at < ?))
        ORDER BY updated_at LIMIT ?`,
    )
    .bind(...finals, deliveredCut, deliveredCut, ...UNPAID_STATUSES, unpaidCut, limit)
    .all<CaseRow>();
  return keep(results ?? []);
}

export async function hasCompletedPayment(db: DbLike, id: string): Promise<boolean> {
  const row = await db
    .prepare(`SELECT 1 AS ok FROM payments WHERE service_request_id = ? AND status = 'COMPLETED' LIMIT 1`)
    .bind(id)
    .first<{ ok: number }>()
    .catch(() => null);
  return Boolean(row);
}

function parse(json: string | null | undefined): Record<string, any> {
  try {
    const v = JSON.parse(json || "{}");
    return v && typeof v === "object" ? v : {};
  } catch {
    return {};
  }
}

/** Storage keys kept in the payload. docImages only with purgeDocImages (not in the base purge). */
export function payloadFileKeys(payload: Record<string, any>, opts: Pick<RetentionOptions, "purgeDocImages"> = PENDING_APPROVAL): string[] {
  const keys: unknown[] = [payload.aiJob?.storageKey, payload.photoKey];
  for (const f of Array.isArray(payload.cvCustomFiles) ? payload.cvCustomFiles : []) keys.push(f?.key);
  if (opts.purgeDocImages) for (const img of Array.isArray(payload.docImages) ? payload.docImages : []) keys.push(img?.key);
  let evidence: unknown = payload.evidenceFilesJson;
  if (typeof evidence === "string") evidence = parse(`{"v":${evidence || "[]"}}`).v;
  for (const e of Array.isArray(evidence) ? evidence : []) keys.push(e?.storageKey);
  return [...new Set(keys.filter((k): k is string => typeof k === "string" && k.length > 0))];
}

export interface PurgePlan {
  id: string;
  found: boolean;
  alreadyPurged: boolean;
  fileKeys: string[];
  fileRowIds: string[];
  /** cv_files rows as (id, storage_key) pairs: the commit is conditioned on this exact mapping. */
  fileRows: Array<{ id: string; storage_key: string }>;
  paid: boolean;
  /** Contact details are cleared only for an unpaid case, and only once clearUnpaidContact is approved. */
  clearsContact: boolean;
  deletesRevisionMessages: boolean;
  /** Snapshot the commit is conditioned on. */
  snapshot: { status: string; updated_at: string; delivered_at: string | null; revision_count: number; payload_json: string } | null;
}

export async function planCasePurge(db: DbLike, id: string, opts: RetentionOptions = PENDING_APPROVAL): Promise<PurgePlan> {
  const row = await db
    .prepare(`SELECT id, status, updated_at, delivered_at, payload_json, revision_count FROM service_requests WHERE id = ?`)
    .bind(id)
    .first<CaseRow>();
  const empty: PurgePlan = { id, found: false, alreadyPurged: false, fileKeys: [], fileRowIds: [], fileRows: [], paid: false, clearsContact: false, deletesRevisionMessages: false, snapshot: null };
  if (!row) return empty;
  const payload = parse(row.payload_json);
  const { results: files } = await db
    .prepare(`SELECT id, storage_key FROM cv_files WHERE service_request_id = ?`)
    .bind(id)
    .all<{ id: string; storage_key: string }>();
  const fileKeys = [...new Set([...(files ?? []).map((f) => f.storage_key), ...payloadFileKeys(payload, opts)])];
  const paid = await hasCompletedPayment(db, id);
  return {
    id,
    found: true,
    alreadyPurged: "purgedAt" in payload,
    fileKeys,
    fileRowIds: (files ?? []).map((f) => f.id),
    fileRows: (files ?? []).map((f) => ({ id: f.id, storage_key: f.storage_key })),
    paid,
    clearsContact: opts.clearUnpaidContact && !paid,
    deletesRevisionMessages: opts.purgeRevisionMessages,
    snapshot: {
      status: row.status,
      updated_at: row.updated_at,
      delivered_at: row.delivered_at ?? null,
      revision_count: Number(row.revision_count ?? 0),
      payload_json: row.payload_json ?? "",
    },
  };
}

export interface PurgeResult extends Omit<PurgePlan, "snapshot"> {
  purged: boolean;
  /** Something changed between plan and commit (revision, new file, status, file key): nothing was deleted. */
  conflict: boolean;
  /** Automatic purge: the case's CURRENT state is not due (changed after the scan picked it): nothing was deleted. */
  notEligible: boolean;
  /** Files referenced but not every storage binding is available: nothing was deleted. */
  storageUnavailable: boolean;
  /** Keys whose R2 delete failed after the commit; kept in the marker for the next run. */
  pendingKeys: string[];
}

/**
 * Storage rule: a key is not tied to one bucket (cv_files rows and payload keys do not
 * record which bucket holds them, and the base purge deleted every key from both). So a
 * purge or a retry runs only when EVERY configured bucket is available, and a key counts
 * as deleted only when every bucket accepted the delete. One missing bucket = stop.
 */
function allBuckets(buckets: Array<BucketLike | undefined>): BucketLike[] | null {
  return buckets.length > 0 && buckets.every((b) => Boolean(b)) ? (buckets as BucketLike[]) : null;
}

/** Deletes each key from every bucket; returns the keys that could not be deleted. */
async function deleteKeys(buckets: BucketLike[], keys: string[], afterEach?: (key: string) => Promise<void>): Promise<string[]> {
  if (!buckets.length) return [...keys];
  const failed: string[] = [];
  for (const key of keys) {
    let ok = true;
    for (const b of buckets) {
      const done = await b.delete(key).then(() => true).catch(() => false);
      if (!done) ok = false;
    }
    if (!ok) failed.push(key);
    if (afterEach) await afterEach(key);
  }
  return failed;
}

export interface PurgeHooks {
  /** Test hook: runs after each R2 delete (simulates work that starts mid-purge). */
  afterFileDelete?: (key: string) => Promise<void>;
}

export async function purgeCase(
  db: DbLike,
  buckets: Array<BucketLike | undefined>,
  id: string,
  cause: PurgeCause,
  nowIso = new Date().toISOString(),
  opts: RetentionOptions = PENDING_APPROVAL,
  hooks: PurgeHooks = {},
): Promise<PurgeResult> {
  const { snapshot, ...plan } = await planCasePurge(db, id, opts);
  const result = (over: Partial<PurgeResult>): PurgeResult => ({ ...plan, purged: false, conflict: false, notEligible: false, storageUnavailable: false, pendingKeys: [], ...over });
  if (!plan.found || plan.alreadyPurged || !snapshot) return result({});

  // Automatic purge: re-check eligibility on the state read NOW (the scan's reason may be stale:
  // a revision, a payment or any update can land between the scan and this plan).
  const nowMs = Date.parse(nowIso);
  if (cause !== "request") {
    const fresh = purgeReason({ id, status: snapshot.status, updated_at: snapshot.updated_at, delivered_at: snapshot.delivered_at, payload_json: snapshot.payload_json }, nowMs, opts);
    if (fresh !== cause) return result({ notEligible: true });
    if (cause === "unpaid" && plan.paid) return result({ notEligible: true });
  }
  const live = allBuckets(buckets);
  if (plan.fileKeys.length && !live) return result({ storageUnavailable: true });

  const token = crypto.randomUUID();
  const marker = JSON.stringify({ purgedAt: nowIso, purgeReason: cause, purgeToken: token, pendingFileKeys: plan.fileKeys });
  // The file snapshot is the (id, storage_key) PAIRS: a new row, or a changed key on a planned row, is a conflict.
  const pairs = plan.fileRows;
  const pairSql = pairs.map(() => `(id = ? AND storage_key = ?)`).join(" OR ");
  const pairArgs = pairs.flatMap((p) => [p.id, p.storage_key]);
  const sameFiles = pairs.length
    ? `NOT EXISTS (SELECT 1 FROM cv_files WHERE service_request_id = ? AND NOT (${pairSql}))`
    : `NOT EXISTS (SELECT 1 FROM cv_files WHERE service_request_id = ?)`;
  // Eligibility again, inside the atomic statement (automatic causes only).
  const finals = finalStatuses(opts);
  const marks = (n: number) => Array.from({ length: n }, () => "?").join(",");
  let eligibleSql = "";
  let eligibleArgs: unknown[] = [];
  if (cause === "delivered") {
    const cut = new Date(nowMs - DELIVERED_RETENTION_DAYS * DAY).toISOString();
    eligibleSql = ` AND payload_json NOT LIKE '%"aiJob"%' AND status IN (${marks(finals.length)}) AND updated_at < ? AND (delivered_at IS NULL OR delivered_at < ?)`;
    eligibleArgs = [...finals, cut, cut];
  } else if (cause === "unpaid") {
    const cut = new Date(nowMs - UNPAID_RETENTION_DAYS * DAY).toISOString();
    eligibleSql = ` AND payload_json NOT LIKE '%"aiJob"%' AND status IN (${marks(UNPAID_STATUSES.length)}) AND delivered_at IS NULL AND updated_at < ?
      AND NOT EXISTS (SELECT 1 FROM payments WHERE service_request_id = ? AND status = 'COMPLETED')`;
    eligibleArgs = [...UNPAID_STATUSES, cut, id];
  }
  const contactSql = plan.clearsContact ? `, contact_name = '', contact_email = '', contact_phone = ''` : "";
  const committed = `EXISTS (SELECT 1 FROM service_requests WHERE id = ? AND payload_json = ?)`;
  const statements: DbStatement[] = [
    db
      .prepare(
        `UPDATE service_requests SET payload_json = ?${contactSql}
          WHERE id = ? AND status = ? AND updated_at = ? AND COALESCE(revision_count, 0) = ? AND payload_json = ?
            AND COALESCE(delivered_at, '') = ? AND ${sameFiles}${eligibleSql}`,
      )
      .bind(marker, id, snapshot.status, snapshot.updated_at, snapshot.revision_count, snapshot.payload_json, snapshot.delivered_at ?? "", id, ...pairArgs, ...eligibleArgs),
  ];
  if (pairs.length) {
    statements.push(db.prepare(`DELETE FROM cv_files WHERE service_request_id = ? AND (${pairSql}) AND ${committed}`).bind(id, ...pairArgs, id, marker));
  }
  statements.push(db.prepare(`DELETE FROM secure_links WHERE service_request_id = ? AND ${committed}`).bind(id, id, marker));
  if (plan.deletesRevisionMessages) {
    statements.push(db.prepare(`DELETE FROM revision_requests WHERE service_request_id = ? AND ${committed}`).bind(id, id, marker));
  }
  await db.batch(statements);
  const after = await db.prepare(`SELECT payload_json FROM service_requests WHERE id = ?`).bind(id).first<{ payload_json: string }>();
  if (after?.payload_json !== marker) return result({ conflict: true });

  const pendingKeys = await deleteKeys(live ?? [], plan.fileKeys, hooks.afterFileDelete);
  await setPending(db, id, marker, pendingKeys);
  return result({ purged: true, pendingKeys });
}

async function setPending(db: DbLike, id: string, currentMarker: string, pending: string[]): Promise<void> {
  const m = parse(currentMarker);
  const next = JSON.stringify({ purgedAt: m.purgedAt, purgeReason: m.purgeReason, ...(pending.length ? { purgeToken: m.purgeToken, pendingFileKeys: pending } : {}) });
  await db.prepare(`UPDATE service_requests SET payload_json = ? WHERE id = ? AND payload_json = ?`).bind(next, id, currentMarker).run();
}

/** Retries R2 deletes that failed after an earlier commit. Without storage: nothing changes. */
export async function retryPendingFileDeletes(db: DbLike, buckets: Array<BucketLike | undefined>, limit = 50): Promise<{ cases: number; stillPending: number; storageUnavailable: boolean }> {
  const live = allBuckets(buckets);
  const { results } = await db
    .prepare(`SELECT id, payload_json FROM service_requests WHERE payload_json LIKE '%"purgedAt"%' AND payload_json LIKE '%"pendingFileKeys"%' LIMIT ?`)
    .bind(limit)
    .all<{ id: string; payload_json: string }>();
  const rows = results ?? [];
  if (!rows.length) return { cases: 0, stillPending: 0, storageUnavailable: false };
  if (!live) return { cases: rows.length, stillPending: rows.length, storageUnavailable: true };
  let stillPending = 0;
  for (const r of rows) {
    const keys: string[] = Array.isArray(parse(r.payload_json).pendingFileKeys) ? parse(r.payload_json).pendingFileKeys : [];
    const left = await deleteKeys(live, keys);
    await setPending(db, r.id, r.payload_json, left);
    if (left.length) stillPending++;
  }
  return { cases: rows.length, stillPending, storageUnavailable: false };
}

/**
 * Tables with personal data that no sweep covers yet. Report-only: counts rows older
 * than 90 days, deletes nothing, until Oded decides per group (session-1 package).
 */
export const UNCOVERED_TABLES: ReadonlyArray<{ table: string; dateColumn: string; holds: string }> = [
  { table: "before_sign_requests", dateColumn: "updated_at", holds: "בדיקת חוזה: פרטים וקבצים" },
  { table: "contract_generation_requests", dateColumn: "updated_at", holds: "בניית חוזה" },
  { table: "cv_polish_requests", dateColumn: "updated_at", holds: "שדרוג קו״ח (טבלה ישנה)" },
  { table: "driver_shield_tickets", dateColumn: "updated_at", holds: "מגן נהג: פרטי דוח ונהג" },
  { table: "goready_documents", dateColumn: "uploaded_at", holds: "מגיעים מוכנים: קבצים" },
  { table: "legal_cases", dateColumn: "created_at", holds: "תיקים משפטיים" },
  { table: "legal_evidence", dateColumn: "created_at", holds: "ראיות" },
  { table: "lt_cases", dateColumn: "updated_at", holds: "תביעות/הגנה: שם, מייל, ת״ז" },
  { table: "lt_documents", dateColumn: "updated_at", holds: "מסמכים משפטיים" },
  { table: "lt_ocr_artifacts", dateColumn: "updated_at", holds: "OCR של קבצים" },
  { table: "lt_case_answers", dateColumn: "updated_at", holds: "תשובות שאלון" },
  { table: "right_timing_requests", dateColumn: "updated_at", holds: "הזמן הנכון: תאריך לידה ופרטים" },
  { table: "screening_requests", dateColumn: "updated_at", holds: "סינון מועמדים" },
  { table: "screening_candidates", dateColumn: "updated_at", holds: "מועמדים: שם וטלפון" },
  { table: "refund_requests", dateColumn: "updated_at", holds: "בקשות החזר" },
  { table: "generated_appeals", dateColumn: "created_at", holds: "ערעורים" },
  { table: "appeal_logs", dateColumn: "updated_at", holds: "מעקב ערעורים" },
  { table: "follow_ups", dateColumn: "updated_at", holds: "מעקב אחרי מסירה" },
  { table: "match_candidates", dateColumn: "updated_at", holds: "MATCH: מועמדים" },
  { table: "match_users", dateColumn: "updated_at", holds: "MATCH: חשבונות" },
  { table: "concierge_log", dateColumn: "created_at", holds: "שאלות לעוזר באתר (טקסט חופשי)" },
  { table: "legal_qa_log", dateColumn: "created_at", holds: "שאלות ב'יש לי שאלה' (טקסט חופשי)" },
  { table: "email_log", dateColumn: "created_at", holds: "יומן מיילים: כתובת ונושא" },
  { table: "event_log", dateColumn: "created_at", holds: "יומן אירועים לתיק" },
  { table: "account_codes", dateColumn: "expires_at", holds: "קודי כניסה (גיבוב) ומייל" },
];

export async function scanUncoveredTables(
  db: DbLike,
  nowMs = Date.now(),
  days = DELIVERED_RETENTION_DAYS,
): Promise<Array<{ table: string; holds: string; olderThanDays: number; count: number | null }>> {
  const cut = new Date(nowMs - days * DAY).toISOString();
  const out: Array<{ table: string; holds: string; olderThanDays: number; count: number | null }> = [];
  for (const t of UNCOVERED_TABLES) {
    // Table and column names come from the constant list above, never from input.
    const row = await db
      .prepare(`SELECT COUNT(*) AS n FROM ${t.table} WHERE ${t.dateColumn} < ?`)
      .bind(cut)
      .first<{ n: number }>()
      .catch(() => null);
    out.push({ table: t.table, holds: t.holds, olderThanDays: days, count: row ? Number(row.n) : null });
  }
  return out;
}
