-- Fixes a real production crash (Error 1101 on /admin/prices, confirmed via
-- live wrangler tail): the service_prices table was created earlier with a
-- different schema (service_name, price) than what the code and migration
-- 0025 expect (label_he, amount_ils). 0025's CREATE TABLE IF NOT EXISTS was
-- a silent no-op since the table already existed under the old schema, so
-- listServicePrices() has been querying a nonexistent "amount_ils" column
-- ever since. Renaming preserves the 7 existing price-override rows Oded
-- already set, rather than dropping and recreating the table.

ALTER TABLE service_prices RENAME COLUMN service_name TO label_he;
ALTER TABLE service_prices RENAME COLUMN price TO amount_ils;

-- Two rows also used the pre-rename service ids (from before "database"
-- became "database_access" and "screening" became "candidate_screening"
-- elsewhere in the codebase) - without this they'd silently stop matching
-- and Oded's price overrides for these two services would be lost.
UPDATE service_prices SET service_id = 'database_access' WHERE service_id = 'database';
UPDATE service_prices SET service_id = 'candidate_screening' WHERE service_id = 'screening';
