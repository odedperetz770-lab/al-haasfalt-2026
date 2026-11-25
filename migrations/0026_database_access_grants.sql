-- 30-day agent unlock for /database listings (phones, address, Waze).
CREATE TABLE IF NOT EXISTS database_access_grants (
  id TEXT PRIMARY KEY,
  token TEXT NOT NULL UNIQUE,
  region TEXT NOT NULL,
  paypal_order_id TEXT,
  created_at TEXT NOT NULL,
  expires_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_database_access_grants_token ON database_access_grants(token);
CREATE INDEX IF NOT EXISTS idx_database_access_grants_expires ON database_access_grants(expires_at);
