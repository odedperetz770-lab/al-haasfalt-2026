-- Migration: 0043_industrial_suppliers.sql
CREATE TABLE IF NOT EXISTS industrial_suppliers (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  legal_name TEXT,
  business_description TEXT,
  address TEXT NOT NULL,
  city TEXT NOT NULL,
  territory INTEGER,
  latitude REAL,
  longitude REAL,
  phone TEXT,
  mobile TEXT,
  fax TEXT,
  email TEXT,
  website TEXT,
  waze_url TEXT,
  google_maps_url TEXT,
  year_established INTEGER,
  num_employees INTEGER,
  company_size TEXT,
  product_categories TEXT NOT NULL DEFAULT '[]',
  brands_carried TEXT DEFAULT '[]',
  customer_types TEXT DEFAULT '[]',
  services_offered TEXT DEFAULT '[]',
  delivery_areas TEXT DEFAULT '[]',
  payment_terms TEXT,
  min_order TEXT,
  certifications TEXT DEFAULT '[]',
  google_rating REAL,
  reviews_count INTEGER DEFAULT 0,
  opening_hours TEXT,
  is_open_now INTEGER DEFAULT 0,
  photos_count INTEGER DEFAULT 0,
  facebook_url TEXT,
  linkedin_url TEXT,
  digital_score INTEGER DEFAULT 0,
  positive_mentions INTEGER DEFAULT 0,
  negative_mentions INTEGER DEFAULT 0,
  positive_ratio REAL DEFAULT 0.0,
  trending TEXT DEFAULT 'stable',
  source TEXT NOT NULL,
  source_id TEXT,
  created_at TEXT DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT DEFAULT CURRENT_TIMESTAMP,
  last_enriched TEXT,
  is_active INTEGER DEFAULT 1,
  notes TEXT
);

CREATE INDEX IF NOT EXISTS idx_suppliers_territory ON industrial_suppliers(territory);
CREATE INDEX IF NOT EXISTS idx_suppliers_city ON industrial_suppliers(city);
CREATE INDEX IF NOT EXISTS idx_suppliers_active ON industrial_suppliers(is_active);
CREATE INDEX IF NOT EXISTS idx_suppliers_source ON industrial_suppliers(source);

CREATE TABLE IF NOT EXISTS contacts (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  supplier_id INTEGER NOT NULL,
  name TEXT NOT NULL,
  title TEXT,
  phone TEXT,
  mobile TEXT,
  email TEXT,
  is_primary INTEGER DEFAULT 0,
  notes TEXT,
  created_at TEXT DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (supplier_id) REFERENCES industrial_suppliers(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS operation_logs (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  operation_type TEXT NOT NULL,
  source TEXT,
  records_affected INTEGER DEFAULT 0,
  details TEXT,
  created_at TEXT DEFAULT CURRENT_TIMESTAMP
);
