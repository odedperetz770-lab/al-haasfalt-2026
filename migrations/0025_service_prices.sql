CREATE TABLE IF NOT EXISTS service_prices (
  service_id TEXT PRIMARY KEY,
  amount_ils REAL NOT NULL,
  label_he TEXT NOT NULL,
  updated_at TEXT NOT NULL
);
