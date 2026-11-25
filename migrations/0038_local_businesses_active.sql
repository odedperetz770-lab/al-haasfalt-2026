-- 0038_local_businesses_active.sql
-- Add is_active column to local_businesses for status tracking and live stats
ALTER TABLE local_businesses ADD COLUMN is_active INTEGER NOT NULL DEFAULT 1;
