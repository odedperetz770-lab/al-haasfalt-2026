-- Marketing/visitor attribution events (Phase 3A.1 - Visitor & Marketing
-- Attribution Foundation). Deliberately separate from event_log
-- (migrations/0003_event_log.sql), which stays an operational audit trail
-- for the CV Polish/Interview Prep backend workflow and is not touched by
-- this migration. This table is for anonymous, pre-identity marketing
-- signals only - no name/email/phone/IP, and no foreign key to
-- service_requests or customers, so it never becomes a place PII
-- accumulates.
--
-- Not yet written to by any code path: no Worker route exists yet to
-- receive these events server-side (see src/lib/marketing-attribution.ts,
-- which currently buffers events client-side only, per Phase 3A.1's scope).
-- This migration creates the table ahead of that future ingestion route so
-- the schema exists and can be reviewed independently of it.
--
-- Additive only - does not alter any existing table.

CREATE TABLE IF NOT EXISTS marketing_events (
  id            TEXT PRIMARY KEY,
  visitor_id    TEXT NOT NULL,  -- random client-generated token, no PII (see getOrCreateVisitorId)
  session_id    TEXT NOT NULL,  -- random client-generated token, no PII (see getOrCreateSessionId)
  event_type    TEXT NOT NULL,  -- 'PAGE_VIEW' | 'SERVICE_VIEW' | 'FORM_STARTED'
  path          TEXT NOT NULL,
  service       TEXT,           -- service slug when path is /services/{slug}, else NULL
  utm_source    TEXT,
  utm_medium    TEXT,
  utm_campaign  TEXT,
  utm_content   TEXT,
  utm_term      TEXT,
  referrer      TEXT,
  created_at    TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_marketing_events_visitor ON marketing_events(visitor_id);
CREATE INDEX IF NOT EXISTS idx_marketing_events_session ON marketing_events(session_id);
CREATE INDEX IF NOT EXISTS idx_marketing_events_type ON marketing_events(event_type);
CREATE INDEX IF NOT EXISTS idx_marketing_events_created ON marketing_events(created_at);
