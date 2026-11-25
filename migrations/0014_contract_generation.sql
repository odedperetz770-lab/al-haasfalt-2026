-- Contract generation ("בניית והקמת חוזה עבודה") - replaces the 15-line
-- meta-refresh redirect stub that previously sat at /services/contract-construction
-- with no wizard, no fields, and no generation logic of any kind.
--
-- generated_contract_html is assembled deterministically from the fields
-- the requester typed in (see contract-generation-template.ts) - never
-- AI-written, never a legal opinion. Same manager-approval gate as every
-- other deliverable on this site: a generated draft sits in DRAFT_READY
-- until Oded reviews and approves it, before the requester ever sees it.
--
-- Reuses existing infrastructure: service_requests (service_type =
-- 'contract_generation'), customers. Additive only.

CREATE TABLE IF NOT EXISTS contract_generation_requests (
  id                      TEXT PRIMARY KEY,
  service_request_id      TEXT NOT NULL REFERENCES service_requests(id),
  customer_id             TEXT REFERENCES customers(id),
  requested_by            TEXT NOT NULL, -- employer | employee
  contact_name            TEXT NOT NULL,
  contact_email           TEXT,
  contact_phone           TEXT NOT NULL,
  employer_name           TEXT NOT NULL,
  employee_name           TEXT,
  role_title              TEXT NOT NULL,
  start_date              TEXT,
  employment_type         TEXT, -- full_time | part_time
  work_hours              TEXT,
  work_days               TEXT,
  base_salary             TEXT,
  commission_summary      TEXT,
  vehicle_terms           TEXT,
  benefits_summary        TEXT,
  vacation_days           INTEGER,
  notice_period_days      INTEGER,
  probation_months        INTEGER,
  non_compete             TEXT,
  confidentiality         INTEGER NOT NULL DEFAULT 1,
  additional_terms        TEXT,
  status                  TEXT NOT NULL DEFAULT 'SUBMITTED', -- SUBMITTED | IN_REVIEW | DRAFT_READY | DELIVERED | CLOSED
  generated_contract_html TEXT,
  admin_notes             TEXT,
  created_at              TEXT NOT NULL,
  updated_at              TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_contract_gen_service_request ON contract_generation_requests(service_request_id);
CREATE INDEX IF NOT EXISTS idx_contract_gen_status ON contract_generation_requests(status);
