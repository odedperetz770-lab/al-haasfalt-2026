-- Optional public URL listed by Google Places or OSM (homepage or a
-- facebook.com / instagram.com profile the source already published).
-- settlement_type is the locality kind used when the crawler wrote the row.
ALTER TABLE local_businesses ADD COLUMN website TEXT;
ALTER TABLE local_businesses ADD COLUMN settlement_type TEXT;
