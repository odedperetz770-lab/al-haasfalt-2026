-- Avnei Sela record template, free fields from OpenStreetMap (scripts/enrich_from_osm.ts).
-- Filled only where empty; never a category or territory.
ALTER TABLE local_businesses ADD COLUMN opening_hours TEXT;
ALTER TABLE local_businesses ADD COLUMN lat REAL;
ALTER TABLE local_businesses ADD COLUMN lon REAL;
ALTER TABLE local_businesses ADD COLUMN osm_type TEXT;
ALTER TABLE local_businesses ADD COLUMN osm_id TEXT;
