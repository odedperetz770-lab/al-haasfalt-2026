-- Real server-side PayPal payment verification (was previously 100%
-- client-side - see ASPHALT_CURRENT_STATUS_REPORT.md section E/G, P0 #1:
-- "No server-side payment verification exists anywhere... no payments/
-- orders D1 table exist on any branch"). This table is the durable record
-- of a verified payment, written only after the server independently
-- confirms status with PayPal's own API (order lookup and/or webhook
-- signature verification) - never trusted from the client alone.
CREATE TABLE IF NOT EXISTS payments (
  id                    TEXT PRIMARY KEY,
  service_request_id   TEXT,                 -- nullable: not every payment is necessarily tied to an existing service_requests row yet at capture time
  paypal_order_id       TEXT NOT NULL,
  paypal_capture_id     TEXT,
  status                TEXT NOT NULL DEFAULT 'PENDING', -- PENDING | COMPLETED | FAILED
  amount                TEXT NOT NULL,
  currency              TEXT NOT NULL,
  item_name             TEXT,
  verification_source   TEXT NOT NULL,        -- 'order_capture_confirm' | 'webhook'
  raw_event_json        TEXT,
  created_at            TEXT NOT NULL,
  updated_at            TEXT NOT NULL,
  FOREIGN KEY (service_request_id) REFERENCES service_requests(id)
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_payments_paypal_order_id ON payments(paypal_order_id);
CREATE INDEX IF NOT EXISTS idx_payments_status ON payments(status);
