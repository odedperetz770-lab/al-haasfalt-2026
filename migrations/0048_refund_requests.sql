-- Migration 0048: Refund requests table for "החזר ללא ויכוח" policy
CREATE TABLE IF NOT EXISTS refund_requests (
  id                  TEXT PRIMARY KEY,
  service_request_id  TEXT,
  customer_name       TEXT NOT NULL,
  customer_email      TEXT NOT NULL,
  customer_phone      TEXT NOT NULL,
  service_name        TEXT NOT NULL,
  amount_paid         REAL NOT NULL,
  deliverable_status  TEXT NOT NULL,
  reason              TEXT NOT NULL,
  refund_scope        TEXT NOT NULL,
  status              TEXT NOT NULL DEFAULT 'refund_requested',
  created_at          TEXT NOT NULL,
  updated_at          TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_refund_requests_email ON refund_requests(customer_email);
CREATE INDEX IF NOT EXISTS idx_refund_requests_created ON refund_requests(created_at);
CREATE INDEX IF NOT EXISTS idx_refund_requests_status ON refund_requests(status);
