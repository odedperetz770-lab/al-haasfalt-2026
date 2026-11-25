-- One business may appear in several categories (a supplier of ceramics AND
-- sanitaryware), but never twice inside the same category.
--
-- Until now UNIQUE(business_name, city) meant a business found (or
-- self-registered) under a second category was silently folded into its
-- first row, so it never showed up in the second category's database.
-- SQLite cannot drop a table constraint, so the table is rebuilt with
-- UNIQUE(business_name, city, category). Ids are kept, so
-- business_duplicate_review.matched_business_id stays valid.
--
-- phone_norm (digits, +972 -> 0) lets the crawler catch the same business
-- under a slightly different name inside a category.

-- An empty local_businesses_v2 may be left from an aborted manual attempt.
DROP TABLE IF EXISTS local_businesses_v2;

CREATE TABLE local_businesses_v2 (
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
  website           TEXT,
  settlement_type   TEXT,
  is_active         INTEGER NOT NULL DEFAULT 1,
  company_id        TEXT,
  phone_norm        TEXT,
  UNIQUE(business_name, city, category)
);

INSERT INTO local_businesses_v2 (
  id, business_name, city, region, category, phone, mobile, address, email, contact_name,
  source_type, quality_score, is_verified, last_scraped_at, created_at, website,
  settlement_type, is_active, company_id, phone_norm
)
SELECT
  id, business_name, city, region, category, phone, mobile, address, email, contact_name,
  source_type, quality_score, is_verified, last_scraped_at, created_at, website,
  settlement_type, is_active, company_id,
  NULLIF(
    CASE
      WHEN REPLACE(REPLACE(REPLACE(REPLACE(REPLACE(COALESCE(phone, ''), '-', ''), ' ', ''), '(', ''), ')', ''), '+', '') LIKE '972%'
        THEN '0' || SUBSTR(REPLACE(REPLACE(REPLACE(REPLACE(REPLACE(phone, '-', ''), ' ', ''), '(', ''), ')', ''), '+', ''), 4)
      ELSE REPLACE(REPLACE(REPLACE(REPLACE(REPLACE(COALESCE(phone, ''), '-', ''), ' ', ''), '(', ''), ')', ''), '+', '')
    END,
    ''
  )
FROM local_businesses;

DROP TABLE local_businesses;
ALTER TABLE local_businesses_v2 RENAME TO local_businesses;

CREATE INDEX IF NOT EXISTS idx_local_businesses_category ON local_businesses(category);
CREATE INDEX IF NOT EXISTS idx_local_businesses_region ON local_businesses(region);
CREATE INDEX IF NOT EXISTS idx_local_businesses_company_id ON local_businesses(company_id);
CREATE INDEX IF NOT EXISTS idx_local_businesses_cat_phone ON local_businesses(category, phone_norm);

-- Google Places calls per month, so the fill agent stays inside the free tier.
CREATE TABLE IF NOT EXISTS places_usage (
  month TEXT PRIMARY KEY,
  calls INTEGER NOT NULL DEFAULT 0
);

-- Where the daily fill agent is in its queue of thin category x region cells.
CREATE TABLE IF NOT EXISTS database_fill_cursor (
  id              INTEGER PRIMARY KEY CHECK (id = 1),
  cursor_position INTEGER NOT NULL DEFAULT 0,
  last_run_at     TIMESTAMP,
  last_run_added  INTEGER NOT NULL DEFAULT 0
);
