-- Columns production has but no migration in this repo creates (added by hand or by migration files
-- since removed from the repo: 0007_secure_link_hardening.sql, notification_retry_columns.sql).
-- Checked against production on 18.12.2026. Applied to the LOCAL e2e database only.
ALTER TABLE businesses ADD COLUMN category_code TEXT;
ALTER TABLE businesses ADD COLUMN contactPerson TEXT;
ALTER TABLE businesses ADD COLUMN dataSources TEXT;
ALTER TABLE businesses ADD COLUMN data_source TEXT;
ALTER TABLE businesses ADD COLUMN employees TEXT;
ALTER TABLE businesses ADD COLUMN lastUpdated TEXT;
ALTER TABLE businesses ADD COLUMN territory_code TEXT;
ALTER TABLE businesses ADD COLUMN verificationDate TEXT;
ALTER TABLE businesses ADD COLUMN yearEstablished TEXT;
ALTER TABLE database_access_grants ADD COLUMN category TEXT;
ALTER TABLE database_access_grants ADD COLUMN expiry_reminder_sent_at TEXT;
ALTER TABLE driver_shield_requests ADD COLUMN driver_name TEXT;
ALTER TABLE driver_shield_requests ADD COLUMN file_r2_path TEXT;
ALTER TABLE driver_shield_requests ADD COLUMN ocr_data TEXT;
ALTER TABLE driver_shield_requests ADD COLUMN police_vs_municipal TEXT;
ALTER TABLE driver_shield_requests ADD COLUMN ticket_type TEXT;
ALTER TABLE local_businesses ADD COLUMN phone_lookup_at TEXT;
ALTER TABLE lt_cases ADD COLUMN order_no TEXT;
ALTER TABLE match_pairs ADD COLUMN agent_interest_at TEXT;
ALTER TABLE match_pairs ADD COLUMN agent_intro_sent_at TEXT;
ALTER TABLE match_pairs ADD COLUMN connected_at TEXT;
ALTER TABLE match_pairs ADD COLUMN employer_interest_at TEXT;
ALTER TABLE match_pairs ADD COLUMN employer_intro_sent_at TEXT;
ALTER TABLE secure_links ADD COLUMN expires_at TEXT;
ALTER TABLE secure_links ADD COLUMN revoked_at TEXT;
ALTER TABLE service_requests ADD COLUMN email_send_attempts INTEGER DEFAULT 0;
ALTER TABLE service_requests ADD COLUMN last_email_attempt_at TEXT;
ALTER TABLE service_requests ADD COLUMN order_no TEXT;
CREATE UNIQUE INDEX IF NOT EXISTS idx_service_requests_order_no ON service_requests(order_no) WHERE order_no IS NOT NULL;
CREATE UNIQUE INDEX IF NOT EXISTS idx_lt_cases_order_no ON lt_cases(order_no) WHERE order_no IS NOT NULL;
