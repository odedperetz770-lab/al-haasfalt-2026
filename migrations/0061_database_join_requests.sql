-- Public "join the database" requests wait here for admin review instead of
-- upserting straight onto live business rows. Also created lazily by the worker.
CREATE TABLE IF NOT EXISTS database_join_requests (
  id TEXT PRIMARY KEY,
  business_name TEXT NOT NULL,
  contact_name TEXT,
  categories TEXT,
  regions TEXT,
  payload TEXT,
  status TEXT NOT NULL DEFAULT 'pending',
  ip_hash TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  reviewed_at TEXT
);
CREATE INDEX IF NOT EXISTS idx_database_join_requests_status ON database_join_requests(status, created_at);
