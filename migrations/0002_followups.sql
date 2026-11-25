-- Customer Success & Follow-Up data model (Command: post-service follow-up).
-- Scope per the approved audit: schema + manual/admin-triggered send only.
-- No scheduler/cron reads this table yet - that is separately proposed, not
-- implemented, pending approval (see the scheduler proposal in the final
-- report). Applies to cv_polish and interview_prep service_requests.

-- Explicit "when was this actually delivered" timestamp - separate from the
-- generic updated_at column, which changes on every status edit and can't
-- reliably answer "how many days since delivery" on its own.
ALTER TABLE service_requests ADD COLUMN delivered_at TEXT;

-- Minimal customer identity, matched by phone/email at submission time, so
-- repeat customers can eventually be recognized across services. No login,
-- no passwords, no account system - just enough to answer "have we seen this
-- person before." Deliberately not linked via a foreign key from
-- service_requests yet (matching is done by phone/email lookup) so this
-- migration cannot break any existing service_requests row.
CREATE TABLE IF NOT EXISTS customers (
  id           TEXT PRIMARY KEY,
  email        TEXT,
  phone        TEXT,
  first_seen   TEXT NOT NULL,
  last_seen    TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_customers_email ON customers(email);
CREATE INDEX IF NOT EXISTS idx_customers_phone ON customers(phone);

-- One row per follow-up touch for a service_request. sequence_number is
-- 1 for the first follow-up, 2 for the second, etc. - mirrors the
-- revision_requests numbering pattern already used for cv_polish revisions.
-- token is a dedicated per-follow-up secure token (same technique as
-- secure_links/generateSecureToken, kept on this table rather than reusing
-- secure_links directly since that table is scoped to CV portal/download
-- access, a different concern from a follow-up response link).
CREATE TABLE IF NOT EXISTS follow_ups (
  id                  TEXT PRIMARY KEY,
  service_request_id  TEXT NOT NULL REFERENCES service_requests(id),
  sequence_number     INTEGER NOT NULL,
  token               TEXT NOT NULL UNIQUE,
  scheduled_for       TEXT NOT NULL, -- ISO date this follow-up is/was due
  sent_at             TEXT,          -- null until actually sent
  responded_at        TEXT,          -- null until the customer responds
  response            TEXT,          -- the selected response option, null until answered
  response_note       TEXT,          -- optional free text alongside the response
  requires_attention  INTEGER NOT NULL DEFAULT 0, -- 0/1 - SQLite has no boolean type
  status              TEXT NOT NULL DEFAULT 'PENDING', -- PENDING | SENT | RESPONDED | STOPPED
  created_at          TEXT NOT NULL,
  updated_at          TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_follow_ups_service_request ON follow_ups(service_request_id);
CREATE INDEX IF NOT EXISTS idx_follow_ups_token ON follow_ups(token);
CREATE INDEX IF NOT EXISTS idx_follow_ups_status ON follow_ups(status);
