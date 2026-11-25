-- Migration 0042: Dental Enrichment Table
-- Dedicated isolated table for dental clinics and equipment metadata

CREATE TABLE IF NOT EXISTS dental_enrichment (
  business_id TEXT PRIMARY KEY REFERENCES businesses(id),
  clinic_type TEXT, -- 'general', 'orthodontics', 'implants', 'pediatric', 'lab', 'supplier'
  license_number TEXT, -- מספר רישיון משרד הבריאות (אם קיים)
  num_dentists INTEGER DEFAULT 1,
  google_rating REAL,
  reviews_count INTEGER DEFAULT 0,
  opening_hours TEXT, -- JSON של שעות פעילות
  is_open_now INTEGER DEFAULT 0,
  digital_score INTEGER DEFAULT 0, -- ציון פעילות 0-100
  source TEXT DEFAULT 'ministry_of_health',
  last_updated TEXT DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_dental_type ON dental_enrichment(clinic_type);
CREATE INDEX IF NOT EXISTS idx_dental_score ON dental_enrichment(digital_score);
