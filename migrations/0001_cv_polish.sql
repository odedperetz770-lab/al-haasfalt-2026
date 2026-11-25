-- CV Polish service data model (Command 2). Scope: cv_polish only.
-- candidates / billing_requests / meetings tables are deferred to the
-- candidate_assessment / interview_prep migrations (later commands) per
-- SERVICE-FLOW-ARCHITECTURE.md - not created here to avoid unused schema.

CREATE TABLE IF NOT EXISTS service_requests (
  id              TEXT PRIMARY KEY,
  service_type    TEXT NOT NULL DEFAULT 'cv_polish',
  status          TEXT NOT NULL DEFAULT 'NEW', -- NEW | IN_REVIEW | IN_PROGRESS | WAITING_FOR_CLIENT | COMPLETED | CLOSED
  contact_name    TEXT NOT NULL,
  contact_email   TEXT NOT NULL,
  contact_phone   TEXT NOT NULL,
  payload_json    TEXT NOT NULL, -- { salesDomain, desiredRole, workArea, experience, freeText }
  revision_count  INTEGER NOT NULL DEFAULT 0, -- 0..MAX_REVISIONS (2)
  created_at      TEXT NOT NULL,
  updated_at      TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_service_requests_status ON service_requests(status);

CREATE TABLE IF NOT EXISTS cv_files (
  id                  TEXT PRIMARY KEY,
  service_request_id  TEXT NOT NULL REFERENCES service_requests(id),
  version_number      INTEGER NOT NULL, -- 0 = client original, 1 = first improved version, 2 = after revision 1, 3 = after revision 2
  uploaded_by         TEXT NOT NULL, -- 'client' | 'admin'
  storage_key         TEXT NOT NULL, -- R2 object key, e.g. cv/{uuid}.pdf
  original_filename   TEXT NOT NULL,
  mime_type           TEXT NOT NULL,
  file_size           INTEGER NOT NULL,
  created_at          TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_cv_files_service_request ON cv_files(service_request_id);

-- Client-facing portal access. Scoped to the whole service request (not one
-- file) so the same link keeps working across versions - the portal page
-- always resolves and offers the latest cv_files row for that request.
CREATE TABLE IF NOT EXISTS secure_links (
  id                  TEXT PRIMARY KEY,
  token               TEXT NOT NULL UNIQUE,
  service_request_id  TEXT NOT NULL REFERENCES service_requests(id),
  created_at          TEXT NOT NULL,
  last_accessed_at    TEXT
);

CREATE INDEX IF NOT EXISTS idx_secure_links_token ON secure_links(token);

CREATE TABLE IF NOT EXISTS revision_requests (
  id                  TEXT PRIMARY KEY,
  service_request_id  TEXT NOT NULL REFERENCES service_requests(id),
  revision_number      INTEGER NOT NULL, -- 1 or 2
  message             TEXT NOT NULL,
  created_at          TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_revision_requests_service_request ON revision_requests(service_request_id);

-- Single shared admin session table - one row per active login, since this
-- is a shared-secret admin gate (not per-user accounts) per
-- SERVICE-FLOW-ARCHITECTURE.md section 5.
CREATE TABLE IF NOT EXISTS admin_sessions (
  token       TEXT PRIMARY KEY,
  created_at  TEXT NOT NULL,
  expires_at  TEXT NOT NULL
);
