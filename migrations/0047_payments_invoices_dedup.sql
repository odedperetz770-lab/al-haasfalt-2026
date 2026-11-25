-- Automatic Morning tax invoice-receipts, one per PayPal order (src/lib/tax-invoice.ts).
CREATE TABLE IF NOT EXISTS tax_documents (
  paypal_order_id TEXT PRIMARY KEY,
  provider TEXT NOT NULL,
  status TEXT NOT NULL,
  document_id TEXT,
  document_number TEXT,
  amount_ils REAL NOT NULL,
  customer_email TEXT,
  error TEXT,
  created_at TEXT NOT NULL
);

-- Crawler dedup ladder (crawler-agent.ts upsertDiscovered): exact ח.פ first,
-- fuzzy name+address matches >= 85% wait here instead of being inserted.
-- local_businesses.company_id (+ its index) is added by the crawler's
-- ensureDedupSchema() at runtime, not here: SQLite has no ADD COLUMN IF NOT
-- EXISTS, and a cron run before this migration would make it fail forever.

CREATE TABLE IF NOT EXISTS business_duplicate_review (
  id TEXT PRIMARY KEY,
  candidate_name TEXT NOT NULL,
  candidate_city TEXT NOT NULL,
  region TEXT NOT NULL,
  category TEXT NOT NULL,
  candidate_json TEXT NOT NULL,
  matched_business_id TEXT NOT NULL,
  similarity REAL NOT NULL,
  status TEXT NOT NULL DEFAULT 'PENDING_DUPLICATE_REVIEW',
  created_at TEXT NOT NULL,
  UNIQUE (candidate_name, candidate_city, matched_business_id)
);
