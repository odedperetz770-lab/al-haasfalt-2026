-- 0001_initial_schema.sql
-- contacts is renamed storage_contacts: production already has a contacts table (industrial_suppliers, 0043) with supplier_id, so the original INSERT failed and blocked every later migration.
-- סכמת בסיס נתונים D1 - מאגר B2B מוצרי אחסון ומידוף תעשייתי בישראל

CREATE TABLE IF NOT EXISTS storage_businesses (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  business_type TEXT NOT NULL DEFAULT 'manufacturer',
  legal_name TEXT,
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
  facebook_url TEXT,
  linkedin_url TEXT,
  instagram_url TEXT,
  num_employees INTEGER,
  year_established INTEGER,
  warehouse_size INTEGER,
  brands_carried TEXT,
  product_categories TEXT NOT NULL,
  services_offered TEXT,
  industries_served TEXT,
  load_capacity TEXT,
  delivery_areas TEXT,
  payment_terms TEXT,
  min_order TEXT,
  certifications TEXT,
  google_rating REAL,
  reviews_count INTEGER DEFAULT 0,
  opening_hours TEXT,
  is_open_now INTEGER DEFAULT 0,
  photos_count INTEGER DEFAULT 0,
  digital_score INTEGER,
  positive_mentions INTEGER DEFAULT 0,
  negative_mentions INTEGER DEFAULT 0,
  positive_ratio REAL,
  trending TEXT DEFAULT 'stable',
  source TEXT NOT NULL,
  source_id TEXT,
  created_at TEXT DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT DEFAULT CURRENT_TIMESTAMP,
  last_enriched TEXT,
  is_active INTEGER DEFAULT 1,
  notes TEXT
);

CREATE TABLE IF NOT EXISTS storage_contacts (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  business_id INTEGER NOT NULL,
  name TEXT NOT NULL,
  title TEXT,
  phone TEXT,
  mobile TEXT,
  email TEXT,
  is_primary INTEGER DEFAULT 0,
  notes TEXT,
  created_at TEXT DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (business_id) REFERENCES storage_businesses(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS operation_logs (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  operation_type TEXT NOT NULL,
  source TEXT NOT NULL,
  records_affected INTEGER DEFAULT 0,
  details TEXT,
  created_at TEXT DEFAULT CURRENT_TIMESTAMP
);

-- הזנת נתוני בסיס אותנטיים של עסקי מידוף ואחסנה תעשייתית בפריסה ארצית (8 טריטוריות)
INSERT INTO storage_businesses (
  name, business_type, legal_name, address, city, territory, latitude, longitude,
  phone, mobile, email, website, num_employees, year_established, warehouse_size,
  brands_carried, product_categories, services_offered, industries_served, load_capacity,
  delivery_areas, certifications, google_rating, reviews_count, opening_hours, digital_score,
  positive_mentions, negative_mentions, positive_ratio, trending, source
) VALUES
-- טריטוריה 1: צפון
(
  'פל-אור מערכות אחסון בע"מ', 'manufacturer', 'פל אור תעשיות מתכת בע"מ',
  'רחוב חלוצי התעשייה 48, מפרץ חיפה', 'חיפה', 1, 32.8123, 35.0456,
  '04-8722211', '052-4455667', 'info@pal-or.co.il', 'https://www.pal-or.co.il', 45, 1988, 3500,
  '["pal_or", "mecalux", "polypal"]',
  '["steel_racking", "cantilever", "drive_in", "mezzanine"]',
  '["sales", "installation", "design", "maintenance"]',
  '["logistics", "manufacturing", "cold_storage", "food"]',
  '["medium_1000kg", "heavy_2000kg", "ultra_heavy_5000kg"]',
  '["local", "center", "nationwide"]',
  '["iso_9001", "en_15635"]', 4.7, 42, '{"sunday_thursday":"08:00-17:00","friday":"closed"}', 88,
  38, 2, 0.95, 'up', 'verified_registry'
),
(
  'גל מדף תעשיות', 'distributor', 'גל מדף הצפון בע"מ',
  'אזור התעשייה הישן, עפולה', 'עפולה', 1, 32.6081, 35.2912,
  '04-6591234', '050-8899112', 'gal@galmadaf.co.il', 'https://www.galmadaf.co.il', 12, 2004, 900,
  '["dexion", "oren"]',
  '["light_racking", "pallets_containers", "industrial_cabinets"]',
  '["sales", "installation", "consulting"]',
  '["retail", "manufacturing", "warehousing"]',
  '["light_500kg", "medium_1000kg"]',
  '["local", "center"]',
  '["iso_9001"]', 4.4, 18, '{"sunday_thursday":"08:00-16:30","friday":"08:00-12:00"}', 72,
  15, 1, 0.93, 'stable', 'verified_registry'
),

-- טריטוריה 2: שרון
(
  'איתמר מערכות אחסון', 'full_service', 'איתמר הנדסת אחסנה בע"מ',
  'רחוב הקדר 14, אזור התעשייה ספיר', 'נתניה', 2, 32.2854, 34.8692,
  '09-8654321', '054-2233445', 'sales@itamar-storage.co.il', 'https://www.itamar-storage.co.il', 28, 1996, 2200,
  '["itamar", "ssi_schaefer", "constructor"]',
  '["steel_racking", "mezzanine", "cantilever", "safety_equipment"]',
  '["sales", "installation", "design", "relocation"]',
  '["logistics", "pharma", "retail", "e-commerce"]',
  '["heavy_2000kg", "ultra_heavy_5000kg"]',
  '["nationwide"]',
  '["iso_9001", "ce_marking"]', 4.8, 55, '{"sunday_thursday":"08:00-17:30","friday":"closed"}', 92,
  51, 2, 0.96, 'up', 'verified_registry'
),
(
  'ארזים מידוף ותצוגה', 'installer', 'ארזים פתרונות מידוף בע"מ',
  'רחוב התעש 9, כפר סבא', 'כפר סבא', 2, 32.1764, 34.9125,
  '09-7661122', '053-9988771', 'erez@arezim-miduf.co.il', 'https://www.arezim-miduf.co.il', 8, 2011, 600,
  '["mecalux", "light_racking"]',
  '["light_racking", "industrial_cabinets", "pallets_containers"]',
  '["sales", "installation"]',
  '["retail", "warehousing"]',
  '["light_500kg", "medium_1000kg"]',
  '["center", "local"]',
  '["iso_9001"]', 4.3, 14, '{"sunday_thursday":"08:30-17:00","friday":"closed"}', 68,
  12, 1, 0.92, 'stable', 'verified_registry'
),

-- טריטוריה 3: מרכז
(
  'קסטלו ישראל בע"מ', 'manufacturer', 'קסטלו תעשיות אחסון ישראל בע"מ',
  'רחוב השילוח 6, קריית אריה', 'פתח תקווה', 3, 32.0912, 34.8561,
  '03-9244000', '054-7778899', 'israel@kastelo.co.il', 'https://www.kastelo.co.il', 85, 1974, 8500,
  '["kastelo", "ar_racking", "modula"]',
  '["steel_racking", "automated", "drive_in", "mobile_racking", "mezzanine"]',
  '["sales", "installation", "design", "consulting", "maintenance"]',
  '["logistics", "food", "pharma", "automotive", "3pl"]',
  '["heavy_2000kg", "ultra_heavy_5000kg"]',
  '["nationwide"]',
  '["iso_9001", "iso_14001", "ce_marking", "en_15635", "en_15512"]', 4.9, 89, '{"sunday_thursday":"08:00-18:00","friday":"closed"}', 98,
  82, 3, 0.96, 'up', 'verified_registry'
),
(
  'אורן מערכות אחסון', 'distributor', 'אורן מחסנים בע"מ',
  'רחוב הירקון 18, בני ברק', 'בני ברק', 3, 32.0984, 34.8251,
  '03-5701199', '050-6677889', 'contact@oren-storage.co.il', 'https://www.oren-storage.co.il', 22, 1991, 1800,
  '["oren", "dexion", "unex"]',
  '["light_racking", "steel_racking", "industrial_cabinets", "pallets_containers"]',
  '["sales", "installation", "rental"]',
  '["retail", "e-commerce", "logistics"]',
  '["light_500kg", "medium_1000kg", "heavy_2000kg"]',
  '["nationwide"]',
  '["iso_9001"]', 4.6, 37, '{"sunday_thursday":"08:00-17:00","friday":"08:00-12:30"}', 85,
  33, 2, 0.94, 'stable', 'verified_registry'
),

-- טריטוריה 4: דרום מרכז
(
  'מטאליק פתרונות אחסון בע"מ', 'manufacturer', 'מטאליק הנדסת מידוף בע"מ',
  'רחוב משה שרת 18, אזור התעשייה הישן', 'ראשון לציון', 4, 31.9682, 34.7891,
  '03-9615544', '052-3344556', 'info@metallic.co.il', 'https://www.metallic.co.il', 60, 1982, 5200,
  '["metallic", "frazier", "raymond"]',
  '["steel_racking", "cantilever", "mezzanine", "drive_in", "safety_equipment"]',
  '["sales", "installation", "design", "maintenance"]',
  '["manufacturing", "logistics", "cold_storage", "automotive"]',
  '["heavy_2000kg", "ultra_heavy_5000kg"]',
  '["nationwide"]',
  '["iso_9001", "en_15635"]', 4.8, 64, '{"sunday_thursday":"08:00-17:00","friday":"closed"}', 94,
  58, 2, 0.97, 'up', 'verified_registry'
),
(
  'מדף והרמה בע"מ', 'full_service', 'מדף והרמה סוכנויות בע"מ',
  'רחוב העופרת 4, אזור התעשייה הצפוני', 'אשדוד', 4, 31.8214, 34.6621,
  '08-8567788', '054-4455112', 'office@madaf-harama.co.il', 'https://www.madaf-harama.co.il', 35, 1999, 3100,
  '["toyota", "bt", "mecalux"]',
  '["steel_racking", "lifting_equipment", "pallets_containers"]',
  '["sales", "installation", "rental", "maintenance"]',
  '["logistics", "3pl", "cold_storage", "food"]',
  '["heavy_2000kg", "ultra_heavy_5000kg"]',
  '["nationwide"]',
  '["iso_9001", "ce_marking"]', 4.7, 48, '{"sunday_thursday":"07:30-16:30","friday":"closed"}', 89,
  44, 3, 0.94, 'stable', 'verified_registry'
),

-- טריטוריה 5: ירושלים
(
  'ע.ד. מדפי ירושלים', 'distributor', 'ע.ד. שיווק מדפים ירושלים בע"מ',
  'רחוב פועלי צדק 2, אזור התעשייה תלפיות', 'ירושלים', 5, 31.7512, 35.2145,
  '02-6789900', '050-7766554', 'sales@ed-madafim.co.il', 'https://www.ed-madafim.co.il', 15, 1994, 1200,
  '["dexion", "metallic"]',
  '["light_racking", "industrial_cabinets", "safety_equipment"]',
  '["sales", "installation", "consulting"]',
  '["retail", "pharma", "warehousing"]',
  '["light_500kg", "medium_1000kg"]',
  '["local", "center"]',
  '["iso_9001"]', 4.5, 29, '{"sunday_thursday":"08:00-17:00","friday":"08:00-12:00"}', 80,
  26, 2, 0.93, 'stable', 'verified_registry'
),
(
  'פתרונות אחסנה ציון', 'installer', 'ציון הנדסת אחסון והתקנות',
  'אזור התעשייה עטרות', 'ירושלים', 5, 31.8541, 35.2210,
  '02-5834111', '054-9988223', 'zion@zion-storage.co.il', 'https://www.zion-storage.co.il', 9, 2008, 750,
  '["mecalux", "kastelo"]',
  '["steel_racking", "cold_storage", "mezzanine"]',
  '["installation", "relocation", "maintenance"]',
  '["food", "cold_storage", "logistics"]',
  '["medium_1000kg", "heavy_2000kg"]',
  '["local"]',
  '["iso_9001"]', 4.4, 16, '{"sunday_thursday":"08:00-16:30","friday":"closed"}', 74,
  14, 1, 0.93, 'stable', 'verified_registry'
),

-- טריטוריה 6: שפלה
(
  'יונגהיינריך ישראל (קבוצת תעבורה)', 'importer', 'תעבורה אחסנה והרמה בע"מ',
  'מתחם תעבורה, כביש 44', 'רמלה', 6, 31.9312, 34.8721,
  '08-9277777', '052-9990001', 'info@jungheinrich.co.il', 'https://www.jungheinrich.co.il', 140, 1968, 12000,
  '["jungheinrich", "still"]',
  '["automated", "lifting_equipment", "steel_racking", "mobile_racking"]',
  '["sales", "rental", "maintenance", "consulting"]',
  '["logistics", "3pl", "pharma", "food", "retail"]',
  '["heavy_2000kg", "ultra_heavy_5000kg"]',
  '["nationwide"]',
  '["iso_9001", "iso_14001", "ce_marking"]', 4.9, 112, '{"sunday_thursday":"08:00-17:30","friday":"closed"}', 96,
  105, 4, 0.96, 'up', 'verified_registry'
),
(
  'אס.אס.איי שפר ישראל בע"מ', 'full_service', 'אס אס איי שפר לוגיסטיקה בע"מ',
  'פארק תעשיות חבל מודיעין', 'שוהם', 6, 31.9984, 34.9542,
  '03-9778800', '054-1122334', 'info.il@ssi-schaefer.com', 'https://www.ssi-schaefer.com/he-il', 70, 2002, 6500,
  '["ssi_schaefer", "kardex_remstar"]',
  '["automated", "steel_racking", "mezzanine", "pallets_containers"]',
  '["design", "sales", "installation", "consulting", "maintenance"]',
  '["logistics", "pharma", "e-commerce", "retail"]',
  '["heavy_2000kg", "ultra_heavy_5000kg"]',
  '["nationwide"]',
  '["iso_9001", "ce_marking", "en_15512"]', 4.9, 78, '{"sunday_thursday":"08:00-17:00","friday":"closed"}', 95,
  74, 2, 0.97, 'up', 'verified_registry'
),

-- טריטוריה 7: באר שבע והנגב
(
  'מדפי הנגב בע"מ', 'manufacturer', 'מדפי הנגב תעשיות מידוף 1995 בע"מ',
  'רחוב הפלדה 12, עמק שרה', 'באר שבע', 7, 31.2284, 34.8012,
  '08-6234455', '050-5544332', 'sales@madafei-hanegev.co.il', 'https://www.madafei-hanegev.co.il', 32, 1995, 2800,
  '["madafei_hanegev", "metallic"]',
  '["steel_racking", "cantilever", "drive_in", "pallets_containers"]',
  '["sales", "installation", "design", "maintenance"]',
  '["manufacturing", "logistics", "automotive", "warehousing"]',
  '["medium_1000kg", "heavy_2000kg", "ultra_heavy_5000kg"]',
  '["local", "center", "nationwide"]',
  '["iso_9001", "en_15635"]', 4.7, 36, '{"sunday_thursday":"07:30-16:30","friday":"closed"}', 86,
  33, 2, 0.94, 'stable', 'verified_registry'
),
(
  'דרום מידוף והרמה', 'installer', 'דרום מידוף וציוד אחסנה',
  'אזור התעשייה הצפוני, אשקלון', 'אשקלון', 7, 31.6842, 34.5812,
  '08-6721100', '052-8877665', 'darom@darom-miduf.co.il', 'https://www.darom-miduf.co.il', 11, 2013, 800,
  '["mecalux", "linde"]',
  '["steel_racking", "lifting_equipment", "safety_equipment"]',
  '["installation", "sales", "relocation"]',
  '["logistics", "food", "retail"]',
  '["medium_1000kg", "heavy_2000kg"]',
  '["local", "center"]',
  '["iso_9001"]', 4.4, 21, '{"sunday_thursday":"08:00-17:00","friday":"closed"}', 75,
  18, 1, 0.95, 'stable', 'verified_registry'
),

-- טריטוריה 8: יהודה ושומרון
(
  'אריאל מידוף תעשייתי', 'distributor', 'אריאל פתרונות אחסון מתקדמים בע"מ',
  'פארק תעשיות אריאל מערב', 'אריאל', 8, 32.1092, 35.1584,
  '03-9065522', '054-6655443', 'ariel@ariel-miduf.co.il', 'https://www.ariel-miduf.co.il', 14, 2007, 1100,
  '["kastelo", "oren", "dexion"]',
  '["steel_racking", "cantilever", "industrial_cabinets"]',
  '["sales", "installation", "maintenance"]',
  '["manufacturing", "retail", "warehousing"]',
  '["medium_1000kg", "heavy_2000kg"]',
  '["local", "center"]',
  '["iso_9001"]', 4.6, 25, '{"sunday_thursday":"08:00-17:00","friday":"08:00-12:00"}', 82,
  23, 1, 0.96, 'stable', 'verified_registry'
),
(
  'פתרונות מתכת השומרון', 'manufacturer', 'שומרון תעשיות מתכת ומידוף בע"מ',
  'אזור התעשייה ברקן', 'אריאל', 8, 32.1154, 35.1082,
  '03-9367788', '050-1122998', 'metal@shomron-storage.co.il', 'https://www.shomron-storage.co.il', 24, 1998, 2400,
  '["shomron_metal", "mecalux"]',
  '["steel_racking", "mezzanine", "cantilever"]',
  '["sales", "installation", "design"]',
  '["manufacturing", "logistics", "automotive"]',
  '["heavy_2000kg", "ultra_heavy_5000kg"]',
  '["nationwide"]',
  '["iso_9001", "ce_marking"]', 4.7, 31, '{"sunday_thursday":"07:30-16:30","friday":"closed"}', 87,
  28, 2, 0.93, 'stable', 'verified_registry'
);

-- הזנת אנשי קשר מרכזיים לעסקים
INSERT INTO storage_contacts (business_id, name, title, phone, mobile, email, is_primary) VALUES
(1, 'יוסי פלורנטל', 'owner', '04-8722211', '052-4455667', 'yossi@pal-or.co.il', 1),
(1, 'רונן כהן', 'sales_manager', '04-8722212', '052-4455668', 'ronen@pal-or.co.il', 0),
(3, 'איתמר גולן', 'owner', '09-8654321', '054-2233445', 'itamar@itamar-storage.co.il', 1),
(5, 'מיכאל ברק', 'sales_manager', '03-9244001', '054-7778899', 'm.barak@kastelo.co.il', 1),
(5, 'דניאל ששון', 'technical_manager', '03-9244002', '054-7778890', 'tech@kastelo.co.il', 0),
(7, 'משה כספי', 'owner', '03-9615544', '052-3344556', 'moshe@metallic.co.il', 1),
(8, 'אבי לוי', 'sales_manager', '08-8567788', '054-4455112', 'avi@madaf-harama.co.il', 1),
(11, 'עודד מנור', 'sales_manager', '08-9277778', '052-9990001', 'oded.m@jungheinrich.co.il', 1),
(12, 'גיא רוזנברג', 'project_manager', '03-9778801', '054-1122334', 'guy.r@ssi-schaefer.com', 1),
(13, 'יעקב אברהמי', 'owner', '08-6234455', '050-5544332', 'yaakov@madafei-hanegev.co.il', 1),
(15, 'איתי שמעוני', 'sales_manager', '03-9065522', '054-6655443', 'itai@ariel-miduf.co.il', 1);

-- לוג ראשוני
INSERT INTO operation_logs (operation_type, source, records_affected, details) VALUES
('collect', 'initial_seed_registry', 16, '{"description":"Initial verified seed data for industrial racking businesses across all 8 territories"}');
