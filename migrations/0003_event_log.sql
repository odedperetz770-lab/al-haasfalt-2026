-- Generic, service-agnostic event log (Phase 1A - Reliability Core).
-- Deliberately NOT scoped to cv_polish or any single service:
-- request_id/customer_id/service_type are all nullable so a future
-- non-request-scoped event (e.g. a Gmail sync) can still be logged.
-- See src/lib/event-log.ts for the write path.
--
-- Minimal for this phase: enough to answer "what happened, when, on which
-- request/service, triggered by whom" for the handlers touched in Phase 1A
-- (email reliability, status changes, admin actions). Not a full
-- analytics/notification system - see the Phase 1A audit report for the
-- deliberately small set of event_type values used so far.
--
-- Additive only - does not alter any existing table.

CREATE TABLE IF NOT EXISTS event_log (
  id              TEXT PRIMARY KEY,
  request_id      TEXT REFERENCES service_requests(id),
  customer_id     TEXT REFERENCES customers(id),
  service_type    TEXT,
  event_type      TEXT NOT NULL,
  actor_type      TEXT NOT NULL, -- 'client' | 'admin' | 'system'
  actor_id        TEXT,          -- null today: single shared ADMIN_SECRET, no per-user admin identity yet
  metadata_json   TEXT,
  created_at      TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_event_log_request ON event_log(request_id);
CREATE INDEX IF NOT EXISTS idx_event_log_type ON event_log(event_type);
CREATE INDEX IF NOT EXISTS idx_event_log_created ON event_log(created_at);
