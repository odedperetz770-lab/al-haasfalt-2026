-- One row per fetch attempt of a legal source (mirror, law text, law index, relay).
-- Pruned after 90 days by the daily cron. Same DDL as ensureSourceFetchLog().
CREATE TABLE IF NOT EXISTS source_fetch_log (
  id INTEGER PRIMARY KEY,
  source_url TEXT,
  source_kind TEXT,
  fetched_at TEXT,
  ok INTEGER,
  items INTEGER,
  http_status INTEGER,
  error TEXT
);
CREATE INDEX IF NOT EXISTS idx_source_fetch_log_url_time ON source_fetch_log (source_url, fetched_at);
