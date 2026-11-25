-- 0003_appeal_system.sql: Complete Municipal Appeal & Portal System

CREATE TABLE IF NOT EXISTS municipal_emails (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  city TEXT NOT NULL,
  department TEXT NOT NULL,
  email TEXT NOT NULL,
  portal_url TEXT,
  source TEXT DEFAULT 'verified_seed',
  is_verified INTEGER DEFAULT 0,
  last_verified TEXT,
  created_at TEXT DEFAULT CURRENT_TIMESTAMP,
  UNIQUE(city, department, email)
);

CREATE TABLE IF NOT EXISTS municipal_portals (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  city TEXT NOT NULL UNIQUE,
  department TEXT NOT NULL,
  portal_url TEXT NOT NULL,
  pikuah_phone TEXT,
  notes TEXT,
  created_at TEXT DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS appeal_logs (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  session_id TEXT NOT NULL UNIQUE,
  city TEXT NOT NULL,
  department TEXT NOT NULL,
  doh_number TEXT NOT NULL,
  user_name TEXT NOT NULL,
  user_id TEXT,
  user_email TEXT,
  user_phone TEXT,
  address TEXT,
  email_sent TEXT NOT NULL,
  email_subject TEXT,
  email_body TEXT,
  status TEXT DEFAULT 'draft_ready',
  response_received TEXT,
  response_date TEXT,
  created_at TEXT DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS generated_appeals (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  appeal_id TEXT NOT NULL UNIQUE,
  city TEXT NOT NULL,
  department TEXT NOT NULL,
  doh_number TEXT NOT NULL,
  doh_date TEXT,
  user_name TEXT NOT NULL,
  user_id TEXT,
  phone TEXT,
  address TEXT,
  reasons TEXT,
  full_letter TEXT,
  created_at TEXT DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS legal_references (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  department TEXT NOT NULL,
  law_name TEXT NOT NULL,
  article TEXT,
  description TEXT,
  created_at TEXT DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS appeal_templates (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  department TEXT NOT NULL,
  template_name TEXT NOT NULL,
  template_content TEXT NOT NULL,
  variables TEXT,
  created_at TEXT DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS department_types (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  code TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  description TEXT,
  keywords TEXT,
  created_at TEXT DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_emails_city ON municipal_emails(city);
CREATE INDEX IF NOT EXISTS idx_emails_department ON municipal_emails(department);
CREATE INDEX IF NOT EXISTS idx_portals_city ON municipal_portals(city);
CREATE INDEX IF NOT EXISTS idx_appeals_session ON appeal_logs(session_id);
CREATE INDEX IF NOT EXISTS idx_appeals_status ON appeal_logs(status);
CREATE INDEX IF NOT EXISTS idx_gen_appeals_id ON generated_appeals(appeal_id);

INSERT OR IGNORE INTO department_types (code, name, description, keywords) VALUES
('parking', 'דוח חניה', 'דוחות חניה, פיקוח עירוני, גרירה', 'חניה,פיקוח,סייר,גרר'),
('arnona', 'ארנונה', 'דוחות ארנונה, חיובים, הנחות', 'ארנונה,גבייה,חיוב,תשלומים,הנחה'),
('business_license', 'רישוי עסקים', 'רישיונות עסק, היתרים', 'רישוי,עסק,רישיון,היתר'),
('building_violations', 'עבירות בנייה', 'בנייה ללא היתר, חריגות', 'בנייה,הריסה,חריגה,היתר בנייה,טופס 4'),
('sanitation', 'תברואה וניקיון', 'אשפה, ניקיון, פסולת', 'אשפה,ניקיון,תברואה,פסולת,מחזור'),
('noise', 'רעש ומטרדים', 'רעש, מטרדים, מפגעים', 'רעש,מטרד,מפגע,ריח');

INSERT OR IGNORE INTO legal_references (department, law_name, article, description) VALUES
('parking', 'חוק הרשויות המקומיות (אכיפה מנהלית)', 'סעיף 5', 'סמכות הרשות המקומית לאכוף עבירות חניה'),
('parking', 'תקנות התעבורה', 'תקנה 24', 'איסור חניה במקומות אסורים'),
('arnona', 'חוק הרשויות המקומיות (מסים)', 'סעיף 3', 'קביעת שיעורי ארנונה'),
('business_license', 'חוק רישוי עסקים', 'סעיף 1', 'חובה לקבל רישיון לעסק'),
('building_violations', 'חוק התכנון והבנייה', 'סעיף 145', 'עבירות בנייה ועונשים'),
('sanitation', 'חוק שמירת הניקיון', 'סעיף 1', 'איסור השלכת פסולת'),
('noise', 'חוק למניעת מפגעים (רעש בלתי סביר)', 'סעיף 2', 'איסור רעש בלתי סביר');

INSERT OR IGNORE INTO appeal_templates (department, template_name, template_content, variables) VALUES
('parking', 'ערעור דוח חניה', 'לכבוד:
מחלקת החניה והפיקוח, עיריית {city}

הנדון: ערעור ובקשה לביטול דוח חניה מס'' {doh_number}
תאריך רישום הדוח: {date}

א.נ.,
הריני לפנות אליכם בבקשה להורות על ביטול הדוח שבנדון בהתאם להוראות חוק הרשויות המקומיות (אכיפה מנהלית), תשע"ב-2012:

פרטי הפונה:
- שם מלא: {full_name}
- תעודת זהות: {user_id}
- כתובת למשלוח דואר: {address}
- טלפון ליצירת קשר: {phone}

נימוקי הערעור:
{reasons}

ראיות ומסמכים מצורפים:
{evidence_list}

בכבוד רב,
{full_name}', 'city,doh_number,date,full_name,user_id,address,phone,reasons,evidence_list');

-- נתוני עוגן מאומתים לרשויות הגדולות בישראל
INSERT OR IGNORE INTO municipal_emails (city, department, email, portal_url, is_verified) VALUES
('תל אביב-יפו', 'parking', 'parking@tel-aviv.gov.il', 'https://www.tel-aviv.gov.il/Residents/Transportation/Pages/FinesAppeal.aspx', 1),
('חיפה', 'parking', 'pikuah@haifa.muni.il', 'https://www.haifa.muni.il/service/parking/appeals/', 1),
('ירושלים', 'parking', 'parking@jerusalem.muni.il', 'https://www.jerusalem.muni.il/he/residents/parking/parking-appeals/', 1),
('ראשון לציון', 'parking', 'parking@rishonlezion.muni.il', 'https://www.rishonlezion.muni.il/Residents/Parking/Pages/ParkingAppeals.aspx', 1),
('פתח תקווה', 'parking', 'pikuah@ptikva.org.il', 'https://www.petah-tikva.muni.il/Residents/Transportation/Pages/ParkingFines.aspx', 1),
('אשדוד', 'parking', 'parking@ashdod.muni.il', 'https://www.ashdod.muni.il/residents/parking/appeals/', 1),
('באר שבע', 'parking', 'pikuah@br7.org.il', 'https://www.beer-sheva.muni.il/Residents/Parking/Pages/Appeals.aspx', 1),
('נתניה', 'parking', 'parking@netanya.muni.il', 'https://www.netanya.muni.il/ParkingAppeals', 1),
('חולון', 'parking', 'parking@holon.muni.il', 'https://www.holon.muni.il/Residents/Parking/Pages/Appeals.aspx', 1),
('רמת גן', 'parking', 'parking@ramat-gan.muni.il', 'https://www.ramat-gan.muni.il/parking/appeals/', 1);

INSERT OR IGNORE INTO municipal_portals (city, department, portal_url, pikuah_phone) VALUES
('תל אביב-יפו', 'parking', 'https://www.tel-aviv.gov.il/Residents/Transportation/Pages/FinesAppeal.aspx', '03-5217777'),
('חיפה', 'parking', 'https://www.haifa.muni.il/service/parking/appeals/', '04-8356111'),
('ירושלים', 'parking', 'https://www.jerusalem.muni.il/he/residents/parking/parking-appeals/', '02-6295555'),
('ראשון לציון', 'parking', 'https://www.rishonlezion.muni.il/Residents/Parking/Pages/ParkingAppeals.aspx', '03-9682888'),
('פתח תקווה', 'parking', 'https://www.petah-tikva.muni.il/Residents/Transportation/Pages/ParkingFines.aspx', '03-9052222'),
('אשדוד', 'parking', 'https://www.ashdod.muni.il/residents/parking/appeals/', '08-8545222'),
('באר שבע', 'parking', 'https://www.beer-sheva.muni.il/Residents/Parking/Pages/Appeals.aspx', '08-6463777'),
('נתניה', 'parking', 'https://www.netanya.muni.il/ParkingAppeals', '09-8604400'),
('חולון', 'parking', 'https://www.holon.muni.il/Residents/Parking/Pages/Appeals.aspx', '03-5027222'),
('רמת גן', 'parking', 'https://www.ramat-gan.muni.il/parking/appeals/', '03-6753333');
