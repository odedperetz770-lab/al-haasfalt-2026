-- Free 72-hour revision loop (src/lib/revision-window.ts). The Worker also
-- creates this table lazily; the migration keeps remote D1 in step.
CREATE TABLE IF NOT EXISTS revision_windows (
  id TEXT PRIMARY KEY,
  service_request_id TEXT NOT NULL,
  token_hash TEXT NOT NULL UNIQUE,
  opened_by TEXT NOT NULL,
  created_at TEXT NOT NULL,
  expires_at TEXT NOT NULL,
  submission_count INTEGER NOT NULL DEFAULT 0,
  last_submitted_at TEXT
);

CREATE INDEX IF NOT EXISTS idx_revision_windows_request ON revision_windows (service_request_id);
