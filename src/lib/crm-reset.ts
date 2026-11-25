/**
 * One-time pre-launch CRM reset (approved by Oded, 2.10.2026: "everything was
 * an internal test, OK to delete"). Two steps, both from /admin/crm-reset:
 *   1. backup: every row of the customer tables → JSON, and every R2 file
 *      those rows point to → a copy, all under backup/crm-<stamp>/ in the
 *      private CV_FILES bucket, with a manifest and restore notes.
 *   2. delete: only after a backup whose row counts still match the tables
 *      (nothing new arrived since), Oded presses the button and types "מחק".
 * Never touched: the business directory, legal knowledge, prices, articles,
 * settings and system logs. Those tables are simply not in the list.
 */

export const CRM_RESET_TABLES = [
  "service_requests",
  "customers",
  "contacts",
  "cv_files",
  "secure_links",
  "event_log",
  "payments",
  "tax_documents",
  "right_timing_requests",
  "revision_windows",
  "revision_requests",
  "refund_requests",
  "follow_ups",
  "notifications_log",
  "concierge_log",
  "driver_shield_requests",
  "driver_shield_tickets",
  "contract_generation_requests",
  "contract_checks",
  "contract_reports",
  "customer_accounts",
  "customer_sessions",
  "match_users",
  "match_auth_tokens",
  "match_candidates",
  "match_agent_profiles",
  "match_employer_jobs",
  "match_jobs",
  "match_records",
  "match_matches",
  "match_reminders_log",
  "match_password_resets",
  "marketing_events",
  "form_drafts",
] as const;

export const CRM_TABLE_LABELS: Partial<Record<(typeof CRM_RESET_TABLES)[number], string>> = {
  service_requests: "פניות והזמנות",
  customers: "לקוחות",
  contacts: "אנשי קשר",
  cv_files: "קבצים שהועלו",
  secure_links: "קישורים אישיים",
  event_log: "יומן אירועים של הזמנות",
  payments: "תשלומים (בדיקה)",
  right_timing_requests: "בקשות 'הזמן הנכון'",
  match_users: "משתמשי התאמה",
  marketing_events: "ספירת ביקורים אנונימית (תקופת הבדיקות)",
  concierge_log: "שאלות בצ'אט העזרה",
  contract_checks: "בדיקות חוזה",
};

interface Db {
  prepare(sql: string): { bind(...v: unknown[]): any; all<T = unknown>(): Promise<{ results?: T[] }>; first<T = unknown>(): Promise<T | null>; run(): Promise<unknown> };
}
interface Bucket {
  head(key: string): Promise<unknown | null>;
  get(key: string): Promise<{ body: ReadableStream; httpMetadata?: unknown } | null>;
  put(key: string, value: ReadableStream | string, opts?: { httpMetadata?: any }): Promise<unknown>;
  delete(key: string): Promise<unknown>;
}

export type TableCounts = Record<string, number>;

export interface CrmManifest {
  backupId: string;
  createdAt: string;
  counts: TableCounts;
  files: { bucket: "CV_FILES" | "EVIDENCE_FILES"; key: string }[];
}

export async function countCrmTables(db: Db): Promise<TableCounts> {
  const out: TableCounts = {};
  for (const t of CRM_RESET_TABLES) {
    const row = await db.prepare(`SELECT COUNT(*) AS n FROM ${t}`).first<{ n: number }>().catch(() => null);
    if (row) out[t] = row.n; // missing table → left out
  }
  return out;
}

/** Strings in a row (and in JSON inside it) that look like storage keys. */
export function candidateKeys(row: Record<string, unknown>): string[] {
  const found = new Set<string>();
  const visit = (v: unknown, depth: number) => {
    if (depth > 6 || v == null) return;
    if (typeof v === "string") {
      const s = v.trim();
      if ((s.startsWith("{") || s.startsWith("[")) && s.length < 200_000) {
        try { visit(JSON.parse(s), depth + 1); return; } catch { /* not JSON */ }
      }
      if (s.length < 300 && /^[\w-]+\/[\w\-./]+$/.test(s) && !s.includes("..") && !/^https?:/.test(s) && !/^\d{4}\/\d/.test(s)) found.add(s);
      return;
    }
    if (Array.isArray(v)) v.forEach((x) => visit(x, depth + 1));
    else if (typeof v === "object") Object.values(v as Record<string, unknown>).forEach((x) => visit(x, depth + 1));
  };
  visit(row, 0);
  return [...found];
}

const PAGE = 500;

export async function backupCrm(db: Db, buckets: { CV_FILES: Bucket; EVIDENCE_FILES?: Bucket }, now = new Date()): Promise<CrmManifest> {
  const backupId = `crm-${now.toISOString().slice(0, 16).replace(/[-:T]/g, "")}`;
  const base = `backup/${backupId}`;
  const counts: TableCounts = {};
  const keys = new Set<string>();
  for (const t of CRM_RESET_TABLES) {
    const exists = await db.prepare(`SELECT 1 AS ok FROM sqlite_master WHERE type='table' AND name = ?`).bind(t).first();
    if (!exists) continue;
    const rows: Record<string, unknown>[] = [];
    for (let offset = 0; ; offset += PAGE) {
      const { results } = await db.prepare(`SELECT * FROM ${t} LIMIT ${PAGE} OFFSET ${offset}`).all<Record<string, unknown>>();
      rows.push(...(results ?? []));
      if ((results ?? []).length < PAGE) break;
    }
    counts[t] = rows.length;
    if (t !== "marketing_events") rows.forEach((r) => candidateKeys(r).forEach((k) => keys.add(k)));
    await buckets.CV_FILES.put(`${base}/db/${t}.json`, JSON.stringify(rows));
  }
  const files: CrmManifest["files"] = [];
  for (const key of keys) {
    for (const name of ["CV_FILES", "EVIDENCE_FILES"] as const) {
      const b = buckets[name];
      if (!b || key.startsWith("backup/")) continue;
      const obj = await b.get(key).catch(() => null);
      if (!obj) continue;
      await buckets.CV_FILES.put(`${base}/files/${name}/${key}`, obj.body, { httpMetadata: obj.httpMetadata });
      files.push({ bucket: name, key });
    }
  }
  const manifest: CrmManifest = { backupId, createdAt: now.toISOString(), counts, files };
  await buckets.CV_FILES.put(`${base}/manifest.json`, JSON.stringify(manifest, null, 2));
  await buckets.CV_FILES.put(`${base}/RESTORE.txt`, RESTORE_NOTES(backupId));
  return manifest;
}

const RESTORE_NOTES = (id: string) => `איך משחזרים את הגיבוי ${id}
1. טבלאות: כל קובץ db/<table>.json הוא מערך שורות. מכניסים בחזרה עם INSERT לאותה טבלה (העמודות הן שמות השדות).
2. קבצים: כל קובץ files/<BUCKET>/<key> מעתיקים בחזרה לאותו דלי, לאותו מפתח (<key>).
3. manifest.json מפרט כמה שורות היו בכל טבלה ואילו קבצים גובו.
הגיבוי נמצא בדלי הפרטי CV_FILES ואינו נגיש מהאתר.
`;

/** Newest backup id in the bucket, or null. */
export async function latestBackupId(bucket: { list(o: { prefix: string; delimiter?: string; limit?: number }): Promise<{ delimitedPrefixes?: string[] }> }): Promise<string | null> {
  const res = await bucket.list({ prefix: "backup/crm-", delimiter: "/", limit: 100 }).catch(() => null);
  const ids = (res?.delimitedPrefixes ?? []).map((p) => p.replace(/^backup\//, "").replace(/\/$/, "")).filter((id) => /^crm-\d{12}$/.test(id)).sort();
  return ids.length ? ids[ids.length - 1] : null;
}

export async function readManifest(bucket: Bucket, backupId: string): Promise<CrmManifest | null> {
  if (!/^crm-\d{12}$/.test(backupId)) return null;
  const obj = await bucket.get(`backup/${backupId}/manifest.json`).catch(() => null);
  if (!obj) return null;
  try { return JSON.parse(await new Response(obj.body).text()) as CrmManifest; } catch { return null; }
}

/** Tables whose row count changed since the backup (a new record would be lost). */
export function countsDiffer(backup: TableCounts, now: TableCounts): string[] {
  return Object.keys(now).filter((t) => (backup[t] ?? 0) !== now[t]);
}

export async function deleteCrm(db: Db, buckets: { CV_FILES: Bucket; EVIDENCE_FILES?: Bucket }, manifest: CrmManifest): Promise<{ rows: number; files: number; failed: string[] }> {
  let files = 0;
  for (const f of manifest.files) {
    const b = buckets[f.bucket];
    if (!b || f.key.startsWith("backup/")) continue;
    await b.delete(f.key).catch(() => null);
    files++;
  }
  // Foreign keys are enforced in D1: a parent table fails while children still
  // point at it, so delete in passes until every table is empty.
  let pending = Object.keys(manifest.counts).filter((t) => (CRM_RESET_TABLES as readonly string[]).includes(t)).reverse();
  let rows = 0;
  for (let pass = 0; pending.length && pass < 6; pass++) {
    const failed: string[] = [];
    for (const t of pending) {
      try {
        await db.prepare(`DELETE FROM ${t}`).run();
        rows += manifest.counts[t];
      } catch {
        failed.push(t);
      }
    }
    pending = failed;
  }
  return { rows, files, failed: pending };
}

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

/** Body HTML of /admin/crm-reset (wrapped by the admin shell in the worker). */
export function renderCrmResetBody(args: { counts: TableCounts; manifest?: CrmManifest | null; message?: string; error?: string; done?: { rows: number; files: number; failed: string[] } }): string {
  const { counts, manifest } = args;
  const total = Object.values(counts).reduce((a, b) => a + b, 0);
  const rows = Object.entries(counts)
    .filter(([, n]) => n > 0)
    .map(([t, n]) => `<tr><td>${esc(CRM_TABLE_LABELS[t as keyof typeof CRM_TABLE_LABELS] ?? t)}</td><td class="muted" dir="ltr">${esc(t)}</td><td>${n}</td></tr>`)
    .join("");
  const changed = manifest ? countsDiffer(manifest.counts, counts) : [];
  const deleteBox = !manifest
    ? `<p class="muted">שלב 2 ייפתח אחרי שהגיבוי יסתיים.</p>`
    : changed.length
      ? `<div class="status-msg error">מאז הגיבוי נוספו או השתנו רשומות (${esc(changed.join(", "))}). צריך לגבות שוב לפני מחיקה.</div>`
      : `<form method="POST" action="/admin/crm-reset/delete">
          <input type="hidden" name="backupId" value="${esc(manifest.backupId)}" />
          <p>הגיבוי <b dir="ltr">${esc(manifest.backupId)}</b> מוכן: ${Object.values(manifest.counts).reduce((a, b) => a + b, 0)} רשומות ו-${manifest.files.length} קבצים.</p>
          <label>כדי למחוק, הקלד את המילה <b>מחק</b>: <input name="confirm" autocomplete="off" required /></label>
          <button type="submit" style="background:#b42318" onclick="var f=this.form;setTimeout(function(){var b=f.querySelector('button');b.disabled=true;b.textContent='מוחק…';},0);">מחיקת כל נתוני הבדיקה</button>
        </form>`;
  const status = [
    args.message ? `<div class="status-msg success">${esc(args.message)}</div>` : "",
    args.error ? `<div class="status-msg error">${esc(args.error)}</div>` : "",
    args.done ? `<div class="status-msg success">נמחקו ${args.done.rows} רשומות ו-${args.done.files} קבצים.${args.done.failed.length ? ` לא נמחקו: ${esc(args.done.failed.join(", "))}.` : ""} הגיבוי נשמר.</div>` : "",
  ].join("");
  return `
    <p><a href="/admin">← חזרה לניהול</a></p>
    <div class="card">
      <h2>ניקוי נתוני בדיקה לפני העלייה לאוויר</h2>
      <p class="muted">נמחקים רק נתוני לקוחות והזמנות. לא נוגעים במאגר העסקים, במקורות המשפטיים, במחירים, במאמרים ובהגדרות.</p>
      <p><a href="#steps"><strong>↓ לשלבי הגיבוי והמחיקה</strong></a></p>
      <table><thead><tr><th>מה</th><th>טבלה</th><th>רשומות</th></tr></thead><tbody>${rows || `<tr><td colspan="3">אין נתונים</td></tr>`}</tbody></table>
      <p>סך הכול: <b>${total}</b> רשומות.</p>
      <div id="steps">
        ${status}
        <h3>שלב 1: גיבוי</h3>
        ${manifest ? `<p>✓ יש גיבוי: <b dir="ltr">${esc(manifest.backupId)}</b> (${Object.values(manifest.counts).reduce((a, b) => a + b, 0)} רשומות, ${manifest.files.length} קבצים). אפשר לגבות שוב אם צריך.</p>` : ""}
        <form method="POST" action="/admin/crm-reset/backup" onsubmit="var b=this.querySelector('button');b.disabled=true;b.textContent='מגבה… זה לוקח כמה שניות';">
          <button type="submit">${manifest ? "גיבוי מחדש" : "גיבוי מלא עכשיו"}</button>
        </form>
        <h3>שלב 2: מחיקה</h3>
        ${deleteBox}
      </div>
    </div>`;
}
