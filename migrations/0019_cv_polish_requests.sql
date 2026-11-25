-- CV Polish Requests (OCR + Anonymized ATS Data Model)
-- Part 1 of Al-Haasfalt Kickoff specification

CREATE TABLE IF NOT EXISTS cv_polish_requests (
  id                  TEXT PRIMARY KEY,
  service_request_id  TEXT REFERENCES service_requests(id),
  candidate_id        TEXT NOT NULL,
  preferred_role      TEXT,
  experience_years    REAL DEFAULT 0,
  sector              TEXT,
  preferred_region    TEXT, -- north | center | south | jerusalem
  achievements        TEXT,
  skills_json         TEXT, -- JSON Array of strings
  anonymized_cv_text  TEXT,
  raw_json            TEXT NOT NULL,
  created_at          TEXT NOT NULL,
  updated_at          TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_cv_polish_req_candidate ON cv_polish_requests(candidate_id);
CREATE INDEX IF NOT EXISTS idx_cv_polish_req_region ON cv_polish_requests(preferred_region);
