-- Contact form: remember when Oded's notification email could not be sent.
-- notify_status: NULL (not applicable or sent first time) | 'pending' (saved, email failed, waiting for retry)
--   | 'sent' (a retry succeeded) | 'failed' (gave up after the maximum number of attempts).
ALTER TABLE service_requests ADD COLUMN notify_status TEXT;
ALTER TABLE service_requests ADD COLUMN notify_attempts INTEGER NOT NULL DEFAULT 0;
ALTER TABLE service_requests ADD COLUMN notify_last_attempt_at TEXT;
ALTER TABLE service_requests ADD COLUMN notify_error TEXT;
CREATE INDEX IF NOT EXISTS idx_service_requests_notify_pending ON service_requests(notify_status) WHERE notify_status = 'pending';
