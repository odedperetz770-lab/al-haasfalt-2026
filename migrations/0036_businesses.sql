-- 0036_businesses.sql: Businesses table for B2B commercial database (DatabaseBuilder)
-- יצירת טבלה מתוקנת ומותאמת מלאה לאתר
CREATE TABLE IF NOT EXISTS businesses (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  category TEXT NOT NULL,
  subcategory TEXT,
  territory TEXT NOT NULL,
  city TEXT,
  address TEXT,
  contact_person TEXT,
  phone TEXT,
  email TEXT,
  website TEXT,
  notes TEXT,
  source TEXT DEFAULT 'import',
  day_route TEXT,
  verified INTEGER DEFAULT 0,
  is_active INTEGER DEFAULT 1,
  created_at TEXT DEFAULT CURRENT_TIMESTAMP
);

-- אינדקסים מהירים
CREATE INDEX IF NOT EXISTS idx_category ON businesses(category);
CREATE INDEX IF NOT EXISTS idx_territory ON businesses(territory);
CREATE INDEX IF NOT EXISTS idx_city ON businesses(city);
CREATE INDEX IF NOT EXISTS idx_active ON businesses(is_active);
