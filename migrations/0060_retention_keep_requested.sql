-- 12-month retention exception flag (approved 11.12.2026):
-- When keep_requested = 1, the weekly retention sweep skips deleting the record.
ALTER TABLE service_requests ADD COLUMN keep_requested INTEGER NOT NULL DEFAULT 0;
ALTER TABLE contacts ADD COLUMN keep_requested INTEGER NOT NULL DEFAULT 0;
ALTER TABLE driver_shield_requests ADD COLUMN keep_requested INTEGER NOT NULL DEFAULT 0;
ALTER TABLE cv_polish_requests ADD COLUMN keep_requested INTEGER NOT NULL DEFAULT 0;
ALTER TABLE before_sign_requests ADD COLUMN keep_requested INTEGER NOT NULL DEFAULT 0;
ALTER TABLE right_timing_requests ADD COLUMN keep_requested INTEGER NOT NULL DEFAULT 0;
ALTER TABLE contract_generation_requests ADD COLUMN keep_requested INTEGER NOT NULL DEFAULT 0;
ALTER TABLE refund_requests ADD COLUMN keep_requested INTEGER NOT NULL DEFAULT 0;
