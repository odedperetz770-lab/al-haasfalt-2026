/**
 * Fetch log for legal sources: one row per fetch attempt (mirror sync, live law text,
 * law index, GitHub relay). Logging never throws: a broken log must not break a sync.
 */
import type { D1Database } from "@cloudflare/workers-types";

export const SOURCE_FETCH_LOG_RETENTION_DAYS = 90;

export interface SourceFetchEntry {
  url: string;
  kind: string;
  ok: boolean;
  /** char_count for texts, number of laws for the index. */
  items?: number | null;
  httpStatus?: number | null;
  error?: string | null;
  at?: string;
}

let tableChecked = false;

export async function ensureSourceFetchLog(db: D1Database): Promise<void> {
  if (tableChecked) return;
  await db.batch([
    db.prepare(`CREATE TABLE IF NOT EXISTS source_fetch_log (
      id INTEGER PRIMARY KEY,
      source_url TEXT,
      source_kind TEXT,
      fetched_at TEXT,
      ok INTEGER,
      items INTEGER,
      http_status INTEGER,
      error TEXT
    )`),
    db.prepare(`CREATE INDEX IF NOT EXISTS idx_source_fetch_log_url_time ON source_fetch_log (source_url, fetched_at)`),
  ]);
  tableChecked = true;
}

export async function logSourceFetch(db: D1Database | undefined, entry: SourceFetchEntry): Promise<void> {
  if (!db) return;
  try {
    await ensureSourceFetchLog(db);
    await db
      .prepare(`INSERT INTO source_fetch_log (source_url, source_kind, fetched_at, ok, items, http_status, error) VALUES (?, ?, ?, ?, ?, ?, ?)`)
      .bind(
        entry.url.slice(0, 500),
        entry.kind,
        entry.at ?? new Date().toISOString(),
        entry.ok ? 1 : 0,
        entry.items ?? null,
        entry.httpStatus ?? null,
        entry.error ? entry.error.slice(0, 300) : null,
      )
      .run();
  } catch (e) {
    console.warn("[source-fetch-log] write failed", e);
  }
}

/** Deletes rows older than the retention window. Never throws. Returns the cutoff used. */
export async function pruneSourceFetchLog(db: D1Database, now: Date = new Date(), days = SOURCE_FETCH_LOG_RETENTION_DAYS): Promise<string> {
  const cutoff = new Date(now.getTime() - days * 86_400_000).toISOString();
  try {
    await ensureSourceFetchLog(db);
    await db.prepare(`DELETE FROM source_fetch_log WHERE fetched_at < ?`).bind(cutoff).run();
  } catch (e) {
    console.warn("[source-fetch-log] prune failed", e);
  }
  return cutoff;
}
