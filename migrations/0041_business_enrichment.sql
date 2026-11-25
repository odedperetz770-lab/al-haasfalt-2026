-- Migration 0041: Business Enrichment Table
-- Dedicated isolated table for digital intelligence (Google Places data layer)

CREATE TABLE IF NOT EXISTS business_enrichment (
    business_id TEXT PRIMARY KEY REFERENCES businesses(id),
    google_rating REAL,
    reviews_count INTEGER DEFAULT 0,
    opening_hours TEXT, -- JSON של שעות הפעילות
    is_open_now INTEGER DEFAULT 0, -- 1 = פתוח, 0 = סגור
    google_maps_url TEXT,
    digital_score INTEGER DEFAULT 0, -- ציון משוקלל 0-100
    last_updated TEXT DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_enrichment_score ON business_enrichment(digital_score);
