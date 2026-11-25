-- Timestamp when the customer confirmed /terms/ and /privacy/ at registration.
ALTER TABLE match_users ADD COLUMN accepted_terms_at TEXT;
