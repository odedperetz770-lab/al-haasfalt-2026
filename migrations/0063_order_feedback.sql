-- 0063_order_feedback.sql
-- Post-order feedback collection (48h after digital order delivery).
-- One feedback row per service_request_id (UNIQUE), approved=0 by default for manual moderation.

CREATE TABLE IF NOT EXISTS order_feedback (
  id TEXT PRIMARY KEY,
  service_request_id TEXT NOT NULL UNIQUE,
  service_type TEXT NOT NULL DEFAULT '',
  contact_email TEXT NOT NULL DEFAULT '',
  first_name TEXT NOT NULL DEFAULT '',
  rating INTEGER CHECK (rating IS NULL OR (rating >= 1 AND rating <= 5)),
  comment TEXT NOT NULL DEFAULT '',
  can_publish INTEGER NOT NULL DEFAULT 0,
  display_mode TEXT NOT NULL DEFAULT 'anonymous' CHECK (display_mode IN ('first_name', 'anonymous')),
  approved INTEGER NOT NULL DEFAULT 0,
  unsubscribed INTEGER NOT NULL DEFAULT 0,
  email_sent_at TEXT,
  submitted_at TEXT,
  unsubscribed_at TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_order_feedback_approved
  ON order_feedback(approved, can_publish, submitted_at);

CREATE INDEX IF NOT EXISTS idx_order_feedback_email_unsub
  ON order_feedback(contact_email, unsubscribed);
