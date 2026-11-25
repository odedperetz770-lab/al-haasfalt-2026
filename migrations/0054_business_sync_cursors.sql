-- One crawl cursor per source instead of the single row of 0011.
-- Keys (see syncCursorKey in src/lib/business-database/crawler-agent.ts):
--   places:<category>|<region>|<settlement>   Google Places scan
--   osm:<category>|<region>|<settlement>      OpenStreetMap scan
--   fill-osm:*|*|*                            OpenStreetMap part of the daily fill run
-- '*' = no filter, so the weekly full scan uses places:*|*|* and osm:*|*|*, and a
-- filtered manual run keeps its own position and moves on each time it is run.
-- The agent also creates this table on demand; business_sync_cursor (0011) is
-- read once to carry over the old Places position.
CREATE TABLE IF NOT EXISTS business_sync_cursors (
  cursor_key      TEXT PRIMARY KEY,
  cursor_position INTEGER NOT NULL DEFAULT 0,
  last_run_at     TIMESTAMP,
  last_run_added  INTEGER NOT NULL DEFAULT 0,
  last_run_error  TEXT
);

INSERT OR IGNORE INTO business_sync_cursors (cursor_key, cursor_position)
  SELECT 'places:*|*|*', cursor_position FROM business_sync_cursor WHERE id = 1;
