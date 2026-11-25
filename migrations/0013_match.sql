-- ASPHALT MATCH: real two-sided intake (candidate / employer), replacing
-- the copy-only page that previously had no form and no data model at all
-- (match-engine.ts's calculateMatchScore was real, but only ever ran
-- against hardcoded demo data - D1_SCHEMA_SMART_MATCH in that file was
-- never applied to a real database; confirmed empty before this migration).
--
-- Reuses existing infrastructure: service_requests (service_type =
-- 'match_candidate' | 'match_employer'), customers, the CV_FILES R2 bucket
-- under a `match/` prefix. Additive only.

CREATE TABLE IF NOT EXISTS match_agent_profiles (
  id                    TEXT PRIMARY KEY,
  service_request_id    TEXT NOT NULL REFERENCES service_requests(id),
  customer_id           TEXT REFERENCES customers(id),
  full_name             TEXT NOT NULL,
  phone                 TEXT NOT NULL,
  email                 TEXT,
  region                TEXT NOT NULL, -- north | center | south | jerusalem
  categories_json        TEXT NOT NULL, -- multi-select array of commercial category ids
  customer_type         TEXT NOT NULL DEFAULT 'b2b', -- b2b | b2c | both
  experience_years      INTEGER NOT NULL DEFAULT 0,
  military_service      TEXT, -- free text: yes/no + optional detail
  license_types_json    TEXT, -- e.g. ["B","truck","motorcycle"]
  lang_hebrew_read INTEGER, lang_hebrew_write INTEGER, lang_hebrew_speak INTEGER,
  lang_english_read INTEGER, lang_english_write INTEGER, lang_english_speak INTEGER,
  lang_arabic_read INTEGER, lang_arabic_write INTEGER, lang_arabic_speak INTEGER,
  lang_russian_read INTEGER, lang_russian_write INTEGER, lang_russian_speak INTEGER,
  salary_expectation    TEXT,
  wants_vehicle         INTEGER NOT NULL DEFAULT 0,
  wants_eshel           INTEGER NOT NULL DEFAULT 0,
  wants_study_fund      INTEGER NOT NULL DEFAULT 0,
  about_text            TEXT,
  cv_file_key           TEXT,
  cv_original_filename  TEXT,
  screening_answers_json TEXT, -- ~4 dynamic matching-quality question answers (free text), never scored/graded - see the honesty rule in screening-ai-analysis.ts for the same principle applied here
  status                TEXT NOT NULL DEFAULT 'AWAITING_PAYMENT', -- AWAITING_PAYMENT | ACTIVE | MATCHED | CLOSED
  paid_at               TEXT,
  created_at            TEXT NOT NULL,
  updated_at            TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_match_agents_status ON match_agent_profiles(status);
CREATE INDEX IF NOT EXISTS idx_match_agents_region ON match_agent_profiles(region);

CREATE TABLE IF NOT EXISTS match_employer_jobs (
  id                    TEXT PRIMARY KEY,
  service_request_id    TEXT NOT NULL REFERENCES service_requests(id),
  customer_id           TEXT REFERENCES customers(id),
  company_name          TEXT,
  company_confidential  INTEGER NOT NULL DEFAULT 0,
  hr_contact_name       TEXT NOT NULL,
  hr_email              TEXT NOT NULL,
  hr_phone              TEXT,
  role_title            TEXT NOT NULL,
  region                TEXT NOT NULL,
  category              TEXT NOT NULL,
  customer_type         TEXT NOT NULL DEFAULT 'b2b',
  min_exp_years         INTEGER NOT NULL DEFAULT 0,
  salary_offered        TEXT,
  salary_confidential   INTEGER NOT NULL DEFAULT 0,
  provides_vehicle      INTEGER NOT NULL DEFAULT 0,
  provides_eshel        INTEGER NOT NULL DEFAULT 0,
  eshel_after_months    INTEGER,
  provides_study_fund   INTEGER NOT NULL DEFAULT 0,
  vacation_days         INTEGER,
  work_days             TEXT, -- free text, e.g. "א'-ה'"
  friday_policy         TEXT, -- every | alternating | none
  work_hours            TEXT,
  weekend_vehicle_use   INTEGER NOT NULL DEFAULT 0,
  toll_roads_covered    INTEGER NOT NULL DEFAULT 0,
  status                TEXT NOT NULL DEFAULT 'ACTIVE', -- ACTIVE | MATCHED | CLOSED (no payment gate - invoice net+30 like candidate_screening)
  created_at            TEXT NOT NULL,
  updated_at            TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_match_jobs_status ON match_employer_jobs(status);
CREATE INDEX IF NOT EXISTS idx_match_jobs_region ON match_employer_jobs(region);

-- One row per (agent, job) pair we've scored, so we never recompute or
-- re-notify the same pair twice. notified_at is set only once, at first
-- crossing the "strong match" threshold - matches the site's
-- manager-approval-before-contact principle: this table records that a
-- strong match was DETECTED, not that either party's real contact info
-- was ever shared - that only happens if/when Oded acts on it manually.
CREATE TABLE IF NOT EXISTS match_pairs (
  id            TEXT PRIMARY KEY,
  agent_id      TEXT NOT NULL REFERENCES match_agent_profiles(id),
  job_id        TEXT NOT NULL REFERENCES match_employer_jobs(id),
  score         REAL NOT NULL,
  grade         TEXT NOT NULL,
  notified_at   TEXT,
  created_at    TEXT NOT NULL,
  UNIQUE(agent_id, job_id)
);

CREATE INDEX IF NOT EXISTS idx_match_pairs_score ON match_pairs(score);
