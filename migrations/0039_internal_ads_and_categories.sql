-- ============================================================
-- מערכת "על האספלט" - פרסום פנימי וקטגוריות (מותאם ובטוח)
-- תאריך: 2026-09-20
-- ============================================================

-- חלק 1: טבלת קטגוריות
CREATE TABLE IF NOT EXISTS categories (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    code TEXT NOT NULL UNIQUE,
    name_he TEXT NOT NULL,
    description TEXT,
    icon TEXT DEFAULT '',
    is_active INTEGER DEFAULT 1
);

-- חלק 2: טבלת אזורים
CREATE TABLE IF NOT EXISTS territories (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    code TEXT NOT NULL UNIQUE,
    name_he TEXT NOT NULL,
    description TEXT,
    is_active INTEGER DEFAULT 1
);

-- חלק 3: טבלת פרסומות פנימיות
CREATE TABLE IF NOT EXISTS internal_ads (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    title TEXT NOT NULL,
    description TEXT,
    service_type TEXT NOT NULL,
    image_url TEXT,
    landing_url TEXT NOT NULL,
    show_in_sidebar INTEGER DEFAULT 1,
    show_in_header INTEGER DEFAULT 0,
    show_in_content INTEGER DEFAULT 1,
    show_in_footer INTEGER DEFAULT 0,
    category_filter TEXT,
    weight INTEGER DEFAULT 1,
    impressions INTEGER DEFAULT 0,
    clicks INTEGER DEFAULT 0,
    is_active INTEGER DEFAULT 1,
    created_at TEXT DEFAULT CURRENT_TIMESTAMP,
    updated_at TEXT DEFAULT CURRENT_TIMESTAMP
);

-- חלק 4: מעקב קליקים בלבד (מונע הצפת כתיבות ל-D1)
CREATE TABLE IF NOT EXISTS ad_clicks (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    ad_id INTEGER,
    page_url TEXT,
    user_session TEXT,
    clicked_at TEXT DEFAULT CURRENT_TIMESTAMP
);

-- אינדקסים מהירים
CREATE INDEX IF NOT EXISTS idx_ads_placement ON internal_ads(show_in_sidebar, show_in_content);
CREATE INDEX IF NOT EXISTS idx_ads_active ON internal_ads(is_active);
CREATE INDEX IF NOT EXISTS idx_clicks_ad ON ad_clicks(ad_id);

-- חלק 5: הזנת קטגוריות בסיס
INSERT OR IGNORE INTO categories (code, name_he, description, icon) VALUES
('building_materials', 'חומרי בניין', 'חנויות ומחסני חומרי בניין', '🏪'),
('technical_supplies', 'אספקה טכנית', 'אספקה טכנית לתעשייה ולמוסכים', '⚙️'),
('tools', 'כלי עבודה', 'כלי עבודה ידניים וחשמליים', '🔧'),
('hardware', 'פרזול', 'פרזול ואביזרי בניין', '🔩'),
('paint', 'צבעים', 'צבעים וציוד לצבעים', '🎨'),
('waterproofing', 'איטום ובידוד', 'חומרי איטום ובידוד', '💧'),
('gypsum', 'גבס', 'מוצרי גבס וקירות יבשים', '📐'),
('metal', 'ברזל ומתכת', 'ברזל לבניין ומתכות', '🏗️'),
('ceramics', 'קרמיקה', 'אריחי קרמיקה, כלים סניטריים וחיפויים', '🏺'),
('wood', 'עצים ורעפים', 'מחסני עצים ורעפים', '🪵'),
('garden', 'גינה וחקלאות', 'ציוד לגן ולחקלאות', '🌱'),
('electrical', 'חשמל ותאורה', 'ציוד חשמל ותאורה לקבלנים', '💡'),
('plumbing', 'אינסטלציה', 'ציוד אינסטלציה ושרברבות', '🚿'),
('transport', 'הובלות', 'הובלת מנוף וחומרי בניין', '🚛'),
('cnc', 'עיבוד שבבי CNC', 'מפעלי עיבוד שבבי וחריטה', '⚙️'),
('metalwork', 'עבודות מתכת', 'מסגריות ועבודות מתכת כבדה', '🔨'),
('plastics', 'פלסטיק וגומי', 'תעשיות פלסטיק וגומי', '🧱'),
('electronics', 'זיווד אלקטרוני', 'זיווד ומארזים לתעשייה', '📟');

-- חלק 6: הזנת אזורים גיאוגרפיים
INSERT OR IGNORE INTO territories (code, name_he, description) VALUES
('north', 'צפון הארץ', 'אזור הצפון, גליל, גולן, עמקים וחיפה'),
('center', 'מרכז ושרון', 'אזור המרכז, השרון וגוש דן'),
('shfela', 'שפלה', 'אזור השפלה ומישור החוף הדרומי'),
('south', 'דרום הארץ', 'אזור הדרום, אשקלון, ב"ש והנגב'),
('jerusalem', 'ירושלים', 'אזור ירושלים, בית שמש והסביבה');

-- חלק 7: פרסומות פנימיות עם נתיבים בטוחים הפעילים באתר
INSERT INTO internal_ads (title, description, service_type, landing_url, show_in_sidebar, show_in_content, weight) VALUES
('ASPHALT MATCH', 'מחברים סוכני שטח למעסיקים בדיסקרטיות מלאה', 'match', '/services/match/', 1, 1, 5),
('מאגר נתונים מסחרי B2B', 'אלפי עסקים מחולקים לקטגוריות ואזורים - 30 ₪ בלבד לטריטוריה', 'database', '/database/', 1, 1, 5),
('לך מוכן (GoReady)', 'מודיעין ראייתי וניתוח משפטי לפני דיון', 'goready', '/goready/', 1, 0, 3),
('שדרוג קורות חיים לסוכני שטח', 'התאמה מלאה למערכות סינון ATS ומנהלי גיוס', 'cv', '/services/cv-polish/', 1, 1, 4),
('סינון מועמדים סופי למעסיקים', 'אבחון אישי ומעמיק של מועמדים לתפקידי שטח לפני החלטה', 'screening', '/services/match-employer/', 1, 0, 3);
