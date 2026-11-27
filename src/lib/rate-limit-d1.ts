// Shared rate limiter backed by D1, so limits hold across Worker isolates.
// Fixed window per key. The table is created lazily so this works before the
// migration (migrations/0060_rate_limits.sql) is applied. If the DB is missing
// or errors, callers get the in-memory fallback they pass in (never a hard fail
// that would take a form down).

export interface RateLimitResult {
  limited: boolean;
  count: number;
  limit: number;
  retryAfterSec: number;
}

type DbLike = {
  prepare: (sql: string) => {
    bind: (...v: unknown[]) => { run: () => Promise<unknown>; first: <T = unknown>() => Promise<T | null> };
  };
};

let tableReady = false;

async function ensureTable(db: DbLike): Promise<void> {
  if (tableReady) return;
  await db
    .prepare(`CREATE TABLE IF NOT EXISTS rate_limits (key TEXT PRIMARY KEY, count INTEGER NOT NULL DEFAULT 0, window_start INTEGER NOT NULL)`)
    .bind()
    .run();
  tableReady = true;
}

/** Test hook: forget that the table was created. */
export function _resetRateLimitTableFlag(): void {
  tableReady = false;
}

/**
 * Count one hit for `key` and report whether it exceeds `limit` per `windowSec`.
 * Atomic upsert: a stale window is reset to 1, a live one incremented.
 */
export async function checkRateLimit(
  db: DbLike | null | undefined,
  key: string,
  limit: number,
  windowSec: number,
  fallback?: () => boolean,
  nowMs = Date.now(),
): Promise<RateLimitResult> {
  if (!db) {
    const limited = fallback ? fallback() : false;
    return { limited, count: limited ? limit + 1 : 0, limit, retryAfterSec: windowSec };
  }
  const now = Math.floor(nowMs / 1000);
  try {
    await ensureTable(db);
    await db
      .prepare(
        `INSERT INTO rate_limits (key, count, window_start) VALUES (?, 1, ?)
         ON CONFLICT(key) DO UPDATE SET
           count = CASE WHEN ? - rate_limits.window_start >= ? THEN 1 ELSE rate_limits.count + 1 END,
           window_start = CASE WHEN ? - rate_limits.window_start >= ? THEN ? ELSE rate_limits.window_start END`,
      )
      .bind(key, now, now, windowSec, now, windowSec, now)
      .run();
    const row = await db.prepare(`SELECT count, window_start FROM rate_limits WHERE key = ?`).bind(key).first<{ count: number; window_start: number }>();
    const count = Number(row?.count ?? 1);
    const start = Number(row?.window_start ?? now);
    return { limited: count > limit, count, limit, retryAfterSec: Math.max(1, start + windowSec - now) };
  } catch {
    const limited = fallback ? fallback() : false;
    return { limited, count: limited ? limit + 1 : 0, limit, retryAfterSec: windowSec };
  }
}

/** Read the current count without incrementing (used for failure-lock checks). */
export async function peekRateLimit(db: DbLike | null | undefined, key: string, limit: number, windowSec: number, nowMs = Date.now()): Promise<boolean> {
  if (!db) return false;
  try {
    await ensureTable(db);
    const row = await db.prepare(`SELECT count, window_start FROM rate_limits WHERE key = ?`).bind(key).first<{ count: number; window_start: number }>();
    if (!row) return false;
    if (Math.floor(nowMs / 1000) - Number(row.window_start) >= windowSec) return false;
    return Number(row.count) >= limit;
  } catch {
    return false;
  }
}

export function clientIp(request: Request): string {
  return request.headers.get("CF-Connecting-IP") || request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
}

export const RATE_LIMIT_MESSAGE = "יותר מדי בקשות. נסו שוב מאוחר יותר.";
export const LOGIN_RATE_LIMIT_MESSAGE = "יותר מדי ניסיונות. נסו שוב מאוחר יותר.";

/** Run several limits (route+IP) in order; returns the first that is exceeded, else null. */
export async function checkRateLimits(
  db: DbLike | null | undefined,
  route: string,
  ip: string,
  limits: Array<{ limit: number; windowSec: number; tag?: string }>,
  fallback?: () => boolean,
): Promise<RateLimitResult | null> {
  for (const l of limits) {
    const r = await checkRateLimit(db, `${route}:${l.tag ?? l.windowSec}:${ip}`, l.limit, l.windowSec, fallback);
    if (r.limited) return r;
  }
  return null;
}

/** Forget a key (e.g. a failure lock cleared when a fresh code is issued). Never throws. */
export async function clearRateLimit(db: DbLike | null | undefined, key: string): Promise<void> {
  if (!db) return;
  try {
    await ensureTable(db);
    await db.prepare(`DELETE FROM rate_limits WHERE key = ?`).bind(key).run();
  } catch {
    /* nothing to clear */
  }
}

/** Housekeeping for the daily cron: drop windows that started more than `olderThanSec` ago. Returns rows deleted when the driver reports it. */
export async function purgeOldRateLimits(db: DbLike | null | undefined, olderThanSec = 2 * 86400, nowMs = Date.now()): Promise<void> {
  if (!db) return;
  try {
    await ensureTable(db);
    await db.prepare(`DELETE FROM rate_limits WHERE window_start < ?`).bind(Math.floor(nowMs / 1000) - olderThanSec).run();
  } catch {
    /* best effort */
  }
}
