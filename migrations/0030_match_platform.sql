-- Isolated MATCH platform overlay (D1/SQLite). Does not ALTER existing
-- match_agent_profiles / match_employer_jobs / payments / net30_receivables.
-- Live store for candidates/jobs remains those tables; this layer adds
-- auth, 4-vector invites, blacklist, video sessions, finance queue, crons.

CREATE TABLE IF NOT EXISTS match_users (
  id              TEXT PRIMARY KEY,
  role            TEXT NOT NULL CHECK(role IN ('candidate', 'employer')),
  email           TEXT NOT NULL COLLATE NOCASE,
  google_id       TEXT,
  password_hash   TEXT,
  password_salt   TEXT,
  created_at      TEXT NOT NULL,
  updated_at      TEXT NOT NULL,
  accepted_terms_at TEXT,
  UNIQUE(email),
  UNIQUE(google_id)
);

CREATE INDEX IF NOT EXISTS idx_match_users_email ON match_users(email);
CREATE INDEX IF NOT EXISTS idx_match_users_google ON match_users(google_id);

CREATE TABLE IF NOT EXISTS match_auth_tokens (
  id          TEXT PRIMARY KEY,
  user_id     TEXT NOT NULL REFERENCES match_users(id),
  token_hash  TEXT NOT NULL UNIQUE,
  purpose     TEXT NOT NULL CHECK(purpose IN ('session', 'magic')),
  expires_at  TEXT NOT NULL,
  used_at     TEXT,
  created_at  TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_match_auth_user ON match_auth_tokens(user_id, purpose);

CREATE TABLE IF NOT EXISTS match_password_resets (
  id          TEXT PRIMARY KEY,
  user_id     TEXT NOT NULL REFERENCES match_users(id),
  token_hash  TEXT NOT NULL UNIQUE,
  expires_at  TEXT NOT NULL,
  used_at     TEXT,
  created_at  TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS match_candidates (
  id                     TEXT PRIMARY KEY,
  user_id                TEXT NOT NULL UNIQUE REFERENCES match_users(id),
  agent_profile_id       TEXT REFERENCES match_agent_profiles(id),
  territory              TEXT NOT NULL,
  industry_category      TEXT NOT NULL,
  b2b_years_experience   INTEGER NOT NULL DEFAULT 0,
  product_complexity     TEXT NOT NULL CHECK(product_complexity IN ('LOW', 'MEDIUM', 'HIGH_TECHNICAL')),
  current_employer_norm  TEXT,
  status                 TEXT NOT NULL DEFAULT 'ACTIVE' CHECK(status IN ('ACTIVE', 'HIRED_CLOSED', 'REMOVED')),
  created_at             TEXT NOT NULL,
  updated_at             TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_match_candidates_status ON match_candidates(status);

CREATE TABLE IF NOT EXISTS match_employers_jobs (
  id                 TEXT PRIMARY KEY,
  user_id            TEXT NOT NULL REFERENCES match_users(id),
  job_id             TEXT REFERENCES match_employer_jobs(id),
  company_tax_id     TEXT NOT NULL DEFAULT '',
  billing_email      TEXT NOT NULL,
  territory          TEXT NOT NULL,
  industry_category  TEXT NOT NULL,
  min_b2b_years      INTEGER NOT NULL DEFAULT 0,
  product_complexity TEXT NOT NULL CHECK(product_complexity IN ('LOW', 'MEDIUM', 'HIGH_TECHNICAL')),
  status             TEXT NOT NULL DEFAULT 'ACTIVE' CHECK(status IN ('ACTIVE', 'HIRED_CLOSED', 'REMOVED')),
  created_at         TEXT NOT NULL,
  updated_at         TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_match_emp_jobs_user ON match_employers_jobs(user_id, status);

CREATE TABLE IF NOT EXISTS match_blacklists (
  id                 TEXT PRIMARY KEY,
  candidate_id       TEXT NOT NULL REFERENCES match_candidates(id),
  employer_job_id    TEXT REFERENCES match_employers_jobs(id),
  employer_norm      TEXT NOT NULL,
  reason             TEXT NOT NULL DEFAULT 'current_employer',
  created_at         TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_match_bl_candidate ON match_blacklists(candidate_id);
CREATE INDEX IF NOT EXISTS idx_match_bl_norm ON match_blacklists(employer_norm);

CREATE TABLE IF NOT EXISTS match_media_video_sessions (
  id               TEXT PRIMARY KEY,
  match_id         TEXT NOT NULL,
  r2_key           TEXT,
  ai_insights_json TEXT NOT NULL DEFAULT '{}',
  created_at       TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS match_matches (
  id                 TEXT PRIMARY KEY,
  candidate_id       TEXT NOT NULL REFERENCES match_candidates(id),
  employer_job_id    TEXT NOT NULL REFERENCES match_employers_jobs(id),
  score              REAL NOT NULL,
  status             TEXT NOT NULL CHECK(status IN (
    'INVITE_READY',
    'PENDING_CANDIDATE',
    'APPROVED_VIDEO',
    'APPROVED_DIRECT',
    'DECLINED',
    'EXPIRED',
    'HIRED_CLOSED'
  )),
  candidate_opt_in   TEXT,
  unblinded_at       TEXT,
  invited_at         TEXT,
  reminder_48h_at    TEXT,
  expires_at         TEXT,
  created_at         TEXT NOT NULL,
  updated_at         TEXT NOT NULL,
  UNIQUE(candidate_id, employer_job_id)
);

CREATE INDEX IF NOT EXISTS idx_match_matches_status ON match_matches(status);

CREATE TABLE IF NOT EXISTS match_payments (
  id                   TEXT PRIMARY KEY,
  kind                 TEXT NOT NULL CHECK(kind IN ('candidate_card', 'employer_net30', 'legal_29')),
  amount_ils           REAL NOT NULL,
  currency             TEXT NOT NULL DEFAULT 'ILS',
  user_id              TEXT REFERENCES match_users(id),
  match_id             TEXT REFERENCES match_matches(id),
  service_request_id   TEXT,
  paypal_order_id      TEXT,
  company_name         TEXT,
  company_tax_id       TEXT,
  billing_email        TEXT,
  due_at               TEXT,
  invoice_no           TEXT,
  settled_at           TEXT,
  webhook_logged_at    TEXT,
  created_at           TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_match_pay_kind ON match_payments(kind, created_at);

CREATE TABLE IF NOT EXISTS match_reminders_log (
  id           TEXT PRIMARY KEY,
  kind         TEXT NOT NULL,
  target_id    TEXT NOT NULL,
  sent_at      TEXT NOT NULL,
  meta_json    TEXT
);
