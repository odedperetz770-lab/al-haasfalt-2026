-- Isolated MATCH legal + vehicle-policy overlay (D1/SQLite).
-- Converted from the PostgreSQL dump: no ENUMs, no uuid-ossp, no plpgsql.
-- Does not ALTER before_sign_* or other live contract-review tables.

CREATE TABLE IF NOT EXISTS match_legal_contract_reviews (
  id                     TEXT PRIMARY KEY,
  user_id                TEXT NOT NULL REFERENCES match_users(id),
  candidate_id           TEXT REFERENCES match_candidates(id),
  document_url           TEXT NOT NULL,
  focus_areas_json       TEXT NOT NULL,
  specific_concerns      TEXT,
  vehicle_audit_enabled  INTEGER NOT NULL DEFAULT 1,
  amount_ils             REAL NOT NULL DEFAULT 29,
  payment_id             TEXT REFERENCES match_payments(id),
  service_request_id     TEXT,
  shelly_notified_at     TEXT,
  status                 TEXT NOT NULL CHECK(status IN ('PENDING_PAYMENT', 'IN_REVIEW', 'COMPLETED', 'CANCELLED')),
  submitted_at           TEXT,
  completed_at           TEXT,
  created_at             TEXT NOT NULL,
  updated_at             TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_match_legal_rev_user ON match_legal_contract_reviews(user_id);
CREATE INDEX IF NOT EXISTS idx_match_legal_rev_status ON match_legal_contract_reviews(status);

CREATE TABLE IF NOT EXISTS match_legal_review_reports (
  id                              TEXT PRIMARY KEY,
  review_request_id               TEXT NOT NULL REFERENCES match_legal_contract_reviews(id),
  overall_risk_score              TEXT NOT NULL CHECK(overall_risk_score IN ('LOW_RISK', 'MEDIUM_RISK', 'HIGH_RISK')),
  executive_summary               TEXT NOT NULL,
  red_flags_json                  TEXT NOT NULL DEFAULT '[]',
  verified_standard_clauses_json  TEXT NOT NULL DEFAULT '[]',
  vehicle_policy_audit_json       TEXT NOT NULL,
  report_pdf_url                  TEXT,
  reviewer_notes                  TEXT,
  created_at                      TEXT NOT NULL,
  updated_at                      TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_match_legal_rep_request ON match_legal_review_reports(review_request_id);
