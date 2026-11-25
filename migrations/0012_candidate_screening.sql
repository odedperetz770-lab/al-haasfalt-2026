-- "סינון מועמדים סופי" (Candidate Screening / "Last Mile") data model.
-- An employer submits up to 3 final candidates; each candidate gets a
-- unique invite link to record short video answers to a few random
-- questions from the existing 100-question bank (src/data/question-bank.ts);
-- Oded reviews the videos personally and writes a comparative assessment,
-- gated behind admin approval before the employer ever sees it - same
-- human-in-the-loop pattern as before_sign_reports.
--
-- Reuses existing infrastructure rather than duplicating it:
--   - service_requests (service_type = 'candidate_screening') is still the
--     employer-facing request record, same as every other service.
--   - customers is still the lightweight phone/email identity table.
--   - R2 storage reuses the existing CV_FILES bucket binding under a
--     `screening/` key prefix for CVs, and the already-live
--     `screening_videos/` prefix (worker.ts upload-video handler) for videos.
--
-- Additive only - does not alter any existing table.

CREATE TABLE IF NOT EXISTS screening_requests (
  id                 TEXT PRIMARY KEY,
  service_request_id TEXT NOT NULL REFERENCES service_requests(id),
  customer_id        TEXT REFERENCES customers(id),
  company_name       TEXT NOT NULL,
  hr_email           TEXT NOT NULL,
  hr_phone           TEXT,
  status             TEXT NOT NULL DEFAULT 'AWAITING_VIDEOS', -- AWAITING_VIDEOS | VIDEOS_COMPLETE | WAITING_MANAGER_APPROVAL | REPORT_READY | DELIVERED | CLOSED
  created_at         TEXT NOT NULL,
  updated_at         TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_screening_requests_service_request ON screening_requests(service_request_id);
CREATE INDEX IF NOT EXISTS idx_screening_requests_status ON screening_requests(status);

-- invite_token is the only credential a candidate needs (unguessable,
-- 256-bit hex via generateSecureToken()) - the recording page at
-- /screening/record/{token} requires no account/login. Never derived from
-- the candidate's name or phone.
CREATE TABLE IF NOT EXISTS screening_candidates (
  id                  TEXT PRIMARY KEY,
  screening_request_id TEXT NOT NULL REFERENCES screening_requests(id),
  slot                INTEGER NOT NULL, -- 1, 2, or 3 - display order, not a ranking
  full_name           TEXT NOT NULL,
  phone               TEXT NOT NULL,
  role_definition     TEXT,
  dilemma             TEXT, -- why the employer is torn on this candidate
  notes               TEXT,
  cv_file_key         TEXT, -- R2 key under screening/, NULL if not provided
  cv_original_filename TEXT,
  invite_token        TEXT NOT NULL UNIQUE,
  invite_sent_at      TEXT,
  question_ids_json   TEXT, -- JSON array of the ~4 question ids assigned to this candidate, fixed at invite time so the page is stable on reload
  video_completed_at  TEXT,
  created_at          TEXT NOT NULL,
  updated_at          TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_screening_candidates_request ON screening_candidates(screening_request_id);
CREATE INDEX IF NOT EXISTS idx_screening_candidates_token ON screening_candidates(invite_token);

-- One row per (candidate, question) recording. ai_content_summary /
-- ai_notable_observations come from the existing, deliberately
-- honestly-scoped screening-ai-analysis.ts (factual content summary only -
-- explicitly never a body-language/tonality/micro-expression claim, since
-- that isn't a legitimate capability). NULL when GEMINI_API_KEY isn't
-- configured or the call fails - the video is still saved and reviewable.
CREATE TABLE IF NOT EXISTS screening_candidate_videos (
  id                       TEXT PRIMARY KEY,
  candidate_id             TEXT NOT NULL REFERENCES screening_candidates(id),
  question_id              TEXT NOT NULL,
  question_text            TEXT NOT NULL,
  storage_key              TEXT NOT NULL, -- R2 key under screening_videos/
  ai_content_summary       TEXT,
  ai_notable_observations_json TEXT, -- JSON array
  created_at               TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_screening_videos_candidate ON screening_candidate_videos(candidate_id);

-- Oded's own comparative assessment across the submitted candidates -
-- entirely human-authored, matching the page's own promise ("צפייה אישית
-- בהקלטות ע"י עודד פרץ, לא ניתוח אוטומטי"). The AI content summaries above
-- are reference material for him while writing this, never a substitute.
CREATE TABLE IF NOT EXISTS screening_reports (
  id                    TEXT PRIMARY KEY,
  screening_request_id  TEXT NOT NULL UNIQUE REFERENCES screening_requests(id),
  status                TEXT NOT NULL DEFAULT 'DRAFT', -- DRAFT | PUBLISHED
  comparative_assessment TEXT,
  created_at            TEXT NOT NULL,
  updated_at            TEXT NOT NULL,
  published_at          TEXT
);

CREATE INDEX IF NOT EXISTS idx_screening_reports_request ON screening_reports(screening_request_id);
