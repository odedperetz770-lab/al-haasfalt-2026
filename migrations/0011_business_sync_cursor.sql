-- Tracks progress through the deterministic (category, locality) search
-- queue built by google-places-provider.ts's buildSearchQueue(). A single
-- row - the weekly cron advances `cursor_position` by a bounded batch size
-- each run instead of searching all ~1,000+ combinations at once (which
-- would blow both the Places API budget and the Worker's execution time in
-- a single invocation). When the cursor reaches the end of the queue it
-- wraps back to 0, so already-collected localities get periodically
-- re-verified rather than the crawler running out of new work forever.
CREATE TABLE IF NOT EXISTS business_sync_cursor (
  id              INTEGER PRIMARY KEY CHECK (id = 1),
  cursor_position INTEGER NOT NULL DEFAULT 0,
  last_run_at     TIMESTAMP,
  last_run_added  INTEGER NOT NULL DEFAULT 0,
  last_run_error  TEXT
);

INSERT OR IGNORE INTO business_sync_cursor (id, cursor_position) VALUES (1, 0);
