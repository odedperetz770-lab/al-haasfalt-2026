-- "לפני שחותמים" (Before You Sign) MVP data model. Decision-support review of
-- a job offer/employment contract for field-sales candidates - explicitly
-- NOT legal advice (see before_sign_reports.disclaimer_version and the
-- report copy in before-sign-html.ts).
--
-- Reuses existing infrastructure rather than duplicating it:
--   - service_requests (service_type = 'before_sign') is still the org/
--     customer-facing request record, same as every other service.
--   - customers is still the lightweight phone/email identity table.
--   - secure_links (service_request_id-scoped, already service-agnostic)
--     delivers the client report link - no new token column needed here.
--   - R2 storage reuses the existing CV_FILES bucket binding under a
--     `before-sign/` key prefix (see before-sign-db.ts) rather than
--     provisioning a second bucket.
--
-- Additive only - does not alter any existing table.

CREATE TABLE IF NOT EXISTS before_sign_requests (
  id                    TEXT PRIMARY KEY,
  service_request_id    TEXT NOT NULL REFERENCES service_requests(id),
  customer_id           TEXT REFERENCES customers(id),
  employment_type       TEXT,
  employer_name         TEXT,
  role_title            TEXT,
  industry              TEXT,
  work_region           TEXT,
  offer_stage           TEXT,
  deadline              TEXT, -- ISO date the candidate must decide/sign by, if known
  salary_base           TEXT, -- free text, not numeric - candidates describe pay in inconsistent formats (monthly/annual/gross/net)
  salary_currency       TEXT,
  commission_summary    TEXT,
  vehicle_terms         TEXT,
  benefits_summary      TEXT,
  candidate_questions   TEXT, -- step 4: what already worries them / what was promised verbally
  additional_context    TEXT,
  status                TEXT NOT NULL DEFAULT 'SUBMITTED', -- SUBMITTED | DOCUMENTS_RECEIVED | IN_REVIEW | NEEDS_INFO | REPORT_READY | DELIVERED | CLOSED
  created_at            TEXT NOT NULL,
  updated_at            TEXT NOT NULL,
  review_started_at     TEXT,
  review_completed_at   TEXT
);

CREATE INDEX IF NOT EXISTS idx_before_sign_requests_service_request ON before_sign_requests(service_request_id);
CREATE INDEX IF NOT EXISTS idx_before_sign_requests_status ON before_sign_requests(status);
CREATE INDEX IF NOT EXISTS idx_before_sign_requests_deadline ON before_sign_requests(deadline);

-- extracted_text is admin-only working material (client-side PDF/DOCX text
-- extraction via the existing pdfjs/mammoth pattern in
-- resume-extract-client.ts, reused as-is) - it exists purely to help the
-- reviewer navigate a long document faster. It is never shown to the client
-- and never feeds an automatic legal conclusion. NULL for a scanned/
-- image-only document or if extraction fails - the request still works
-- without it (see before-sign-db.ts).
CREATE TABLE IF NOT EXISTS before_sign_documents (
  id                 TEXT PRIMARY KEY,
  request_id         TEXT NOT NULL REFERENCES before_sign_requests(id),
  file_key           TEXT NOT NULL, -- R2 object key, before-sign/{uuid}.{ext} - never derived from the original filename
  original_filename  TEXT NOT NULL,
  mime_type          TEXT NOT NULL,
  file_size          INTEGER NOT NULL,
  document_type      TEXT NOT NULL DEFAULT 'OTHER', -- EMPLOYMENT_CONTRACT | JOB_OFFER | COMMISSION_PLAN | BENEFITS_APPENDIX | VEHICLE_AGREEMENT | OTHER
  extracted_text     TEXT,
  created_at         TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_before_sign_documents_request ON before_sign_documents(request_id);

-- Reviewer-authored structured findings. severity is a controlled,
-- deliberately non-legal vocabulary (INFO/CHECK/IMPORTANT/HIGH_ATTENTION) -
-- never "illegal" or "invalid", since this system has no authoritative legal
-- basis to make that determination. See before-sign-config.ts.
CREATE TABLE IF NOT EXISTS before_sign_review_items (
  id                      TEXT PRIMARY KEY,
  request_id              TEXT NOT NULL REFERENCES before_sign_requests(id),
  category                TEXT NOT NULL,
  title                   TEXT NOT NULL,
  summary                 TEXT NOT NULL,
  severity                TEXT NOT NULL DEFAULT 'INFO',
  question_for_employer   TEXT,
  source_reference        TEXT, -- e.g. "סעיף 4.2 בהסכם ההעסקה" - free text pointer, not a parsed citation
  sort_order              INTEGER NOT NULL DEFAULT 0,
  created_at              TEXT NOT NULL,
  updated_at              TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_before_sign_review_items_request ON before_sign_review_items(request_id);

-- One row per request (a request may be re-reviewed, hence its own table
-- rather than columns on before_sign_requests). questions_to_ask holds
-- reviewer-added questions that don't map to a specific structured item;
-- the report page ALSO always lists every review item's
-- question_for_employer automatically - the two are additive, not
-- duplicative. disclaimer_version is independent of LEGAL.termsVersion
-- (src/consts.ts) - this is the report's own "not legal advice" wording,
-- not the site's general Terms of Service.
CREATE TABLE IF NOT EXISTS before_sign_reports (
  id                  TEXT PRIMARY KEY,
  request_id          TEXT NOT NULL REFERENCES before_sign_requests(id),
  status              TEXT NOT NULL DEFAULT 'DRAFT', -- DRAFT | PUBLISHED
  executive_summary   TEXT,
  questions_to_ask    TEXT,
  decision_notes      TEXT,
  disclaimer_version  TEXT NOT NULL,
  created_at          TEXT NOT NULL,
  updated_at          TEXT NOT NULL,
  published_at        TEXT
);

CREATE INDEX IF NOT EXISTS idx_before_sign_reports_request ON before_sign_reports(request_id);
