-- Migration 0044: Municipal Appeals & Email Directory
-- Tables for Driver Shield municipal appeal dispatch & audit logging

CREATE TABLE IF NOT EXISTS municipal_emails (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  city TEXT NOT NULL,
  department TEXT NOT NULL,
  email TEXT NOT NULL,
  source TEXT DEFAULT 'verified_seed',
  authority_name TEXT,
  phone TEXT,
  is_verified INTEGER NOT NULL DEFAULT 1,
  notes TEXT,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  UNIQUE(city, department, email)
);

CREATE INDEX IF NOT EXISTS idx_muni_city_dept ON municipal_emails(city, department);

CREATE TABLE IF NOT EXISTS appeal_logs (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  session_id TEXT NOT NULL UNIQUE,
  city TEXT NOT NULL,
  department TEXT NOT NULL,
  doh_number TEXT NOT NULL,
  user_name TEXT NOT NULL,
  user_id TEXT,
  user_email TEXT,
  user_phone TEXT NOT NULL,
  email_sent TEXT,
  email_subject TEXT,
  email_body TEXT,
  status TEXT NOT NULL DEFAULT 'draft_ready',
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_appeal_logs_session ON appeal_logs(session_id);

-- נתוני עוגן מאומתים: כתובות מחלקות חניה וגבייה ברשויות מובילות
INSERT OR IGNORE INTO municipal_emails (city, department, email, source, is_verified) VALUES
('תל אביב-יפו', 'parking', 'parking@tel-aviv.gov.il', 'verified_seed', 1),
('תל אביב-יפו', 'arnona', 'arnona@tel-aviv.gov.il', 'verified_seed', 1),
('תל אביב', 'parking', 'parking@tel-aviv.gov.il', 'verified_seed', 1),
('חיפה', 'parking', 'pikuah@haifa.muni.il', 'verified_seed', 1),
('חיפה', 'arnona', 'gviya@haifa.muni.il', 'verified_seed', 1),
('ירושלים', 'parking', 'parking@jerusalem.muni.il', 'verified_seed', 1),
('ירושלים', 'arnona', 'gviya@jerusalem.muni.il', 'verified_seed', 1),
('ראשון לציון', 'parking', 'parking@rishonlezion.muni.il', 'verified_seed', 1),
('פתח תקווה', 'parking', 'pikuah@ptikva.org.il', 'verified_seed', 1),
('אשדוד', 'parking', 'parking@ashdod.muni.il', 'verified_seed', 1),
('באר שבע', 'parking', 'pikuah@br7.org.il', 'verified_seed', 1),
('נתניה', 'parking', 'parking@netanya.muni.il', 'verified_seed', 1),
('חולון', 'parking', 'parking@holon.muni.il', 'verified_seed', 1),
('רמת גן', 'parking', 'parking@ramat-gan.muni.il', 'verified_seed', 1);
