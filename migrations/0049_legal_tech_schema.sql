-- Migration 0049: Legal Tech AI Division - Modular Schema
-- Cloudflare D1 / SQLite Additive Schema
-- Tables:
--   1. lt_cases: Primary case and intake entity
--   2. lt_case_answers: Modular questionnaire responses per case step
--   3. lt_ocr_artifacts: Uploaded files and documents for OCR processing
--   4. lt_ocr_extractions: Granular extracted text, entities, facts, and bounding boxes
--   5. lt_case_payments: Payment transactions and Morning invoice links
--   6. lt_documents: Compiled legal documents, reports, and delivery files
--   7. lt_audit_events: Immutable audit log for security, AI events, and compliance
--   8. lt_rate_limits: Endpoint rate limiting and abuse prevention

-- ============================================================================
-- 1. LT_CASES: The central case record
-- ============================================================================
CREATE TABLE IF NOT EXISTS lt_cases (
  id                        TEXT PRIMARY KEY,
  case_type                 TEXT NOT NULL, -- 'small_claim' | 'statement_of_defense' | 'labor_claim' | 'driver_shield' | 'contract_check' | 'legal_demand'
  service_slug              TEXT,          -- URL route slug mapping
  user_id                   TEXT,          -- Optional reference to customer account / match_users(id)
  customer_name             TEXT,
  customer_email            TEXT,
  customer_phone            TEXT,
  customer_id_number        TEXT,          -- Israeli ID / Corp number for formal legal documents
  status                    TEXT NOT NULL DEFAULT 'DRAFT', -- 'DRAFT' | 'SUBMITTED' | 'PAYMENT_PENDING' | 'PAID' | 'PROCESSING' | 'REVIEW_REQUIRED' | 'READY' | 'DELIVERED' | 'CLOSED'
  claim_amount              REAL,          -- Amount claimed in ILS (e.g., up to 39,900 ILS for Israeli Small Claims)
  court_name                TEXT,          -- Relevant judicial venue / municipality / court
  summary                   TEXT,          -- Narrative or executive summary
  intake_data               TEXT,          -- Serialized JSON snapshot of form inputs
  metadata                  TEXT,          -- Extensible JSON metadata
  access_token              TEXT,          -- Secure revision / retrieval token
  access_token_expires_at   TEXT,
  disclaimer_accepted_at    TEXT,          -- Non-attorney statutory disclaimer acknowledgment timestamp
  privacy_accepted_at       TEXT,          -- Privacy policy consent timestamp
  terms_accepted_at         TEXT,          -- Terms of service consent timestamp
  created_at                TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at                TEXT NOT NULL DEFAULT (datetime('now')),
  completed_at              TEXT
);

CREATE INDEX IF NOT EXISTS idx_lt_cases_user_id ON lt_cases(user_id);
CREATE INDEX IF NOT EXISTS idx_lt_cases_case_type ON lt_cases(case_type);
CREATE INDEX IF NOT EXISTS idx_lt_cases_status ON lt_cases(status);
CREATE INDEX IF NOT EXISTS idx_lt_cases_customer_email ON lt_cases(customer_email);
CREATE INDEX IF NOT EXISTS idx_lt_cases_access_token ON lt_cases(access_token);
CREATE INDEX IF NOT EXISTS idx_lt_cases_created_at ON lt_cases(created_at);

-- ============================================================================
-- 2. LT_CASE_ANSWERS: Modular step-by-step questionnaire answers
-- ============================================================================
CREATE TABLE IF NOT EXISTS lt_case_answers (
  id              TEXT PRIMARY KEY,
  case_id         TEXT NOT NULL REFERENCES lt_cases(id) ON DELETE CASCADE,
  step_key        TEXT NOT NULL, -- e.g. 'claimant_info', 'defendant_info', 'dispute_facts', 'damages'
  question_key    TEXT NOT NULL, -- e.g. 'full_name', 'incident_date', 'claim_reason', 'compensation_breakdown'
  answer_value    TEXT,          -- Text value or serialized JSON
  answer_type     TEXT NOT NULL DEFAULT 'string', -- 'string' | 'number' | 'boolean' | 'date' | 'json'
  confidence      REAL,          -- AI extraction confidence score (0.0 to 1.0)
  is_verified     INTEGER NOT NULL DEFAULT 0, -- 1 if verified by human / user
  created_at      TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at      TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_lt_case_answers_case_id ON lt_case_answers(case_id);
CREATE INDEX IF NOT EXISTS idx_lt_case_answers_step ON lt_case_answers(case_id, step_key);
CREATE UNIQUE INDEX IF NOT EXISTS idx_lt_case_answers_unique ON lt_case_answers(case_id, step_key, question_key);

-- ============================================================================
-- 3. LT_OCR_ARTIFACTS: Uploaded files for document intelligence & OCR
-- ============================================================================
CREATE TABLE IF NOT EXISTS lt_ocr_artifacts (
  id                 TEXT PRIMARY KEY,
  case_id            TEXT NOT NULL REFERENCES lt_cases(id) ON DELETE CASCADE,
  r2_key             TEXT NOT NULL, -- Cloudflare R2 object key
  original_filename  TEXT NOT NULL,
  mime_type          TEXT NOT NULL,
  file_size          INTEGER NOT NULL,
  file_sha256        TEXT,          -- SHA-256 for integrity and deduplication
  page_count         INTEGER DEFAULT 1,
  ocr_provider       TEXT,          -- 'gemini-flash' | 'document-ai' | 'azure' | 'tesseract'
  ocr_status         TEXT NOT NULL DEFAULT 'PENDING', -- 'PENDING' | 'PROCESSING' | 'COMPLETED' | 'FAILED' | 'SKIPPED'
  error_message      TEXT,
  raw_ocr_response   TEXT,          -- Complete raw provider JSON response
  created_at         TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at         TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_lt_ocr_artifacts_case_id ON lt_ocr_artifacts(case_id);
CREATE INDEX IF NOT EXISTS idx_lt_ocr_artifacts_status ON lt_ocr_artifacts(ocr_status);
CREATE INDEX IF NOT EXISTS idx_lt_ocr_artifacts_sha256 ON lt_ocr_artifacts(file_sha256);

-- ============================================================================
-- 4. LT_OCR_EXTRACTIONS: Granular extracted text snippets, facts, & coordinates
-- ============================================================================
CREATE TABLE IF NOT EXISTS lt_ocr_extractions (
  id               TEXT PRIMARY KEY,
  artifact_id      TEXT NOT NULL REFERENCES lt_ocr_artifacts(id) ON DELETE CASCADE,
  case_id          TEXT NOT NULL REFERENCES lt_cases(id) ON DELETE CASCADE,
  page_number      INTEGER,
  extraction_type  TEXT NOT NULL, -- 'party_name' | 'id_number' | 'date' | 'monetary_amount' | 'clause' | 'signature' | 'annex_title'
  entity_label     TEXT,          -- Normalized label, e.g. 'employer_legal_name', 'gross_salary'
  extracted_text   TEXT NOT NULL, -- Verbatim text snippet from OCR
  normalized_value TEXT,          -- Standardized value (e.g. ISO 8601 date, numeric string)
  confidence       REAL,          -- 0.0 to 1.0 confidence score
  bounding_box     TEXT,          -- JSON coordinates {x, y, width, height}
  is_flagged       INTEGER NOT NULL DEFAULT 0, -- Flagged for human review
  flag_reason      TEXT,          -- e.g. 'ambiguous_amount', 'date_conflict'
  created_at       TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_lt_ocr_extractions_artifact_id ON lt_ocr_extractions(artifact_id);
CREATE INDEX IF NOT EXISTS idx_lt_ocr_extractions_case_id ON lt_ocr_extractions(case_id);
CREATE INDEX IF NOT EXISTS idx_lt_ocr_extractions_type ON lt_ocr_extractions(extraction_type);
CREATE INDEX IF NOT EXISTS idx_lt_ocr_extractions_flagged ON lt_ocr_extractions(is_flagged);

-- ============================================================================
-- 5. LT_CASE_PAYMENTS: Payment transactions and invoices
-- ============================================================================
CREATE TABLE IF NOT EXISTS lt_case_payments (
  id                    TEXT PRIMARY KEY,
  case_id               TEXT NOT NULL REFERENCES lt_cases(id),
  order_id              TEXT,          -- PayPal order ID or gateway reference
  payment_method        TEXT NOT NULL DEFAULT 'paypal', -- 'paypal' | 'credit_card' | 'bypass' | 'morning'
  amount                REAL NOT NULL,
  currency              TEXT NOT NULL DEFAULT 'ILS',
  status                TEXT NOT NULL DEFAULT 'PENDING', -- 'PENDING' | 'COMPLETED' | 'FAILED' | 'REFUNDED' | 'CANCELLED'
  payer_email           TEXT,
  payer_name            TEXT,
  transaction_id        TEXT,
  morning_invoice_id    TEXT,          -- Morning / GreenInvoice receipt reference
  morning_doc_url       TEXT,          -- Direct invoice / tax receipt URL
  raw_payment_response  TEXT,          -- Serialized gateway payload
  paid_at               TEXT,
  created_at            TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at            TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_lt_case_payments_case_id ON lt_case_payments(case_id);
CREATE INDEX IF NOT EXISTS idx_lt_case_payments_order_id ON lt_case_payments(order_id);
CREATE INDEX IF NOT EXISTS idx_lt_case_payments_status ON lt_case_payments(status);

-- ============================================================================
-- 6. LT_DOCUMENTS: Compiled legal deliverables, reports, and court forms
-- ============================================================================
CREATE TABLE IF NOT EXISTS lt_documents (
  id                  TEXT PRIMARY KEY,
  case_id             TEXT NOT NULL REFERENCES lt_cases(id) ON DELETE CASCADE,
  document_type       TEXT NOT NULL, -- 'claim_form' | 'statement_of_defense' | 'warning_letter' | 'review_report' | 'appendix_index'
  title               TEXT NOT NULL,
  r2_key              TEXT,          -- Cloudflare R2 object key for compiled PDF/DOCX
  file_format         TEXT NOT NULL DEFAULT 'pdf', -- 'pdf' | 'docx' | 'html' | 'json'
  file_size           INTEGER,
  html_content        TEXT,          -- Rendered HTML template content
  version             INTEGER NOT NULL DEFAULT 1,
  is_final            INTEGER NOT NULL DEFAULT 0,
  download_count      INTEGER NOT NULL DEFAULT 0,
  last_downloaded_at  TEXT,
  disclaimer_version  TEXT NOT NULL DEFAULT 'v1', -- Version of statutory non-attorney disclaimer included
  created_at          TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at          TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_lt_documents_case_id ON lt_documents(case_id);
CREATE INDEX IF NOT EXISTS idx_lt_documents_type ON lt_documents(document_type);

-- ============================================================================
-- 7. LT_AUDIT_EVENTS: Immutable audit trail for compliance and safety
-- ============================================================================
CREATE TABLE IF NOT EXISTS lt_audit_events (
  id             TEXT PRIMARY KEY,
  case_id        TEXT REFERENCES lt_cases(id) ON DELETE SET NULL,
  actor_type     TEXT NOT NULL, -- 'user' | 'admin' | 'system' | 'ai_engine' | 'ocr_worker'
  actor_id       TEXT,          -- User identifier, admin email, or worker instance
  ip_address     TEXT,
  user_agent     TEXT,
  event_type     TEXT NOT NULL, -- 'CASE_CREATED' | 'ANSWERS_SAVED' | 'DOCUMENT_UPLOADED' | 'OCR_COMPLETED' | 'PAYMENT_RECEIVED' | 'AI_DRAFT_GENERATED' | 'HUMAN_REVIEW_APPROVED' | 'DOCUMENT_DOWNLOADED' | 'REVISION_REQUESTED'
  event_payload  TEXT,          -- JSON details of action
  created_at     TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_lt_audit_events_case_id ON lt_audit_events(case_id);
CREATE INDEX IF NOT EXISTS idx_lt_audit_events_event_type ON lt_audit_events(event_type);
CREATE INDEX IF NOT EXISTS idx_lt_audit_events_created_at ON lt_audit_events(created_at);

-- ============================================================================
-- 8. LT_RATE_LIMITS: Protection against abuse, spam, and brute force
-- ============================================================================
CREATE TABLE IF NOT EXISTS lt_rate_limits (
  id             TEXT PRIMARY KEY,
  identifier     TEXT NOT NULL, -- IP address, user email, session hash, or token
  action_type    TEXT NOT NULL, -- 'case_intake' | 'ocr_upload' | 'ai_generate' | 'download'
  request_count  INTEGER NOT NULL DEFAULT 1,
  window_start   TEXT NOT NULL,
  window_end     TEXT NOT NULL,
  blocked_until  TEXT,
  created_at     TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at     TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_lt_rate_limits_lookup ON lt_rate_limits(identifier, action_type);
CREATE INDEX IF NOT EXISTS idx_lt_rate_limits_window ON lt_rate_limits(window_end);
