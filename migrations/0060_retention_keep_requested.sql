-- 12-month retention exception flag (approved 11.12.2026):
-- When keep_requested = 1, the weekly retention sweep skips deleting the record.
ALTER TABLE service_requests ADD COLUMN keep_requested INTEGER NOT NULL DEFAULT 0;
ALTER TABLE contact_inquiries ADD COLUMN keep_requested INTEGER NOT NULL DEFAULT 0;
ALTER TABLE lecture_inquiries ADD COLUMN keep_requested INTEGER NOT NULL DEFAULT 0;
