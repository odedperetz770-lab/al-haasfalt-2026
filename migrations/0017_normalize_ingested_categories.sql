-- Fixes a real category-taxonomy mismatch found right after shipping
-- migration 0015: the bulk-ingested CNC/technical-supplies data used
-- category ids ('cnc_machining_laser', 'technical_supplies') that don't
-- exist in the site's official 16-category list (see
-- JoinDatabaseModal.astro's `categories` array - the actual list buyers
-- and joining businesses see and filter by). Businesses tagged with the
-- wrong id were invisible to anyone searching/filtering the real
-- category, even though the one-time import itself succeeded.
--
-- Remapped to the closest real official category:
--   cnc_machining_laser -> cnc_machining      (#4 - CNC ועיבוד שבבי)
--   technical_supplies  -> work_tools         (#2 - כלי עבודה וציוד טכני)
--
-- ceramics_sanitary was already correct and is untouched.

UPDATE local_businesses SET category = 'cnc_machining' WHERE category = 'cnc_machining_laser';
UPDATE local_businesses SET category = 'work_tools' WHERE category = 'technical_supplies';
