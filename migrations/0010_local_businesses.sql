-- The commercial business database ("מאגר עסקים מסחרי") sold on /database
-- and populated via /api/database/join and the weekly crawler cron
-- (DatabaseCrawlerAgent) has never had a backing table in production - both
-- of those code paths write/read `local_businesses`, which simply does not
-- exist (confirmed via `SELECT COUNT(*) FROM local_businesses` -> "no such
-- table: local_businesses"). This is why the weekly cron silently does
-- nothing (caught by its own try/catch) and why a real employer paying to
-- register their business via /api/database/join currently gets a
-- {success:false} error.
--
-- Columns and the UNIQUE(business_name, city) constraint match exactly what
-- src/worker.ts's handleDatabaseJoin already assumes (its INSERT uses
-- ON CONFLICT(business_name, city)) and what DatabaseCrawlerAgent already
-- queries/updates (category, id, last_scraped_at) - this migration adds no
-- new application logic, it only creates the table the existing code has
-- been assuming exists all along.
CREATE TABLE IF NOT EXISTS local_businesses (
  id                TEXT PRIMARY KEY,
  business_name     TEXT NOT NULL,
  city              TEXT NOT NULL,
  region            TEXT NOT NULL,
  category          TEXT NOT NULL,
  phone             TEXT,
  mobile            TEXT,
  address           TEXT,
  email             TEXT,
  contact_name      TEXT,
  source_type       TEXT NOT NULL DEFAULT 'UserSubmission',
  quality_score     REAL NOT NULL DEFAULT 0,
  is_verified       INTEGER NOT NULL DEFAULT 0,
  last_scraped_at   TIMESTAMP,
  created_at        TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  UNIQUE(business_name, city)
);

CREATE INDEX IF NOT EXISTS idx_local_businesses_category ON local_businesses(category);
CREATE INDEX IF NOT EXISTS idx_local_businesses_region ON local_businesses(region);
