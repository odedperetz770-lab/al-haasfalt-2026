-- Migration 0051: Statutory Law Chunks for Legal Tech RAG & B2B Matcher
-- Cloudflare D1 / SQLite Additive Schema
-- Stores section-by-section chunked Israeli canonical laws:
-- 1. חוק החוזים (חלק כללי), תשל"ג-1973
-- 2. חוק החוזים (תרופות בשל הפרת חוזה), תשל"א-1970
-- 3. חוק הגנת השכר, תשי"ח-1958
-- 4. תקנות שיפוט בתביעות קטנות (סדרי דין), תשל"ז-1976

CREATE TABLE IF NOT EXISTS statutory_law_chunks (
  id                  TEXT PRIMARY KEY,
  law_name            TEXT NOT NULL,
  section_number      TEXT NOT NULL,
  topic               TEXT NOT NULL,
  content             TEXT NOT NULL,
  source_origin       TEXT NOT NULL DEFAULT 'open_legislation_db',
  created_at          TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at          TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_statutory_chunks_law_name ON statutory_law_chunks(law_name);
CREATE INDEX IF NOT EXISTS idx_statutory_chunks_section ON statutory_law_chunks(section_number);
CREATE INDEX IF NOT EXISTS idx_statutory_chunks_topic ON statutory_law_chunks(topic);
