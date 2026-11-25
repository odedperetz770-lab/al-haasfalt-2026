-- Migration 0050: Open Legal RAG Infrastructure & Pre-seeded Public Templates
-- Cloudflare D1 / SQLite Additive Schema
-- Purpose: Independent, open-source grounding database for Israeli civil law,
-- execution, labor, real-estate, consumer rights, and fines center.
-- Completely avoids external proprietary data vendors; relies on open government forms & consolidated statutes.

-- ============================================================================
-- 1. LT_LEGAL_TEMPLATES: Open Judicial & Administrative Draft Templates
-- ============================================================================
CREATE TABLE IF NOT EXISTS lt_legal_templates (
  id                  TEXT PRIMARY KEY,
  case_type           TEXT NOT NULL,
  title               TEXT NOT NULL,
  court_forum         TEXT NOT NULL,
  governing_statutes  TEXT NOT NULL, -- JSON array of cited laws
  clauses_outline     TEXT NOT NULL, -- JSON array of standard structured paragraphs
  mandatory_annexes   TEXT NOT NULL, -- JSON array of required evidentiary annexes
  source_origin       TEXT NOT NULL DEFAULT 'open_court_forms',
  is_active           INTEGER NOT NULL DEFAULT 1,
  version             INTEGER NOT NULL DEFAULT 1,
  created_at          TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at          TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_lt_legal_templates_case_type ON lt_legal_templates(case_type);
CREATE INDEX IF NOT EXISTS idx_lt_legal_templates_court_forum ON lt_legal_templates(court_forum);

-- ============================================================================
-- 2. LT_STATUTORY_CATALOG: Verified Open Israeli Statutory Citations
-- ============================================================================
CREATE TABLE IF NOT EXISTS lt_statutory_catalog (
  id                  TEXT PRIMARY KEY,
  law_title           TEXT NOT NULL,
  section_number      TEXT NOT NULL,
  section_heading     TEXT,
  section_text        TEXT NOT NULL,
  source_url          TEXT,
  applicable_case_types TEXT NOT NULL, -- JSON array of case_type strings
  created_at          TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at          TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_lt_statutory_law_title ON lt_statutory_catalog(law_title);
CREATE INDEX IF NOT EXISTS idx_lt_statutory_section_number ON lt_statutory_catalog(section_number);

-- ============================================================================
-- 3. Pre-seed Public Templates (7 Legal Tech Arms)
-- ============================================================================
INSERT OR IGNORE INTO lt_legal_templates (id, case_type, title, court_forum, governing_statutes, clauses_outline, mandatory_annexes, source_origin)
VALUES
(
  'tpl_small_claim',
  'small_claim',
  'כתב תביעה - בית משפט לתביעות קטנות',
  'בית משפט לתביעות קטנות',
  '["חוק בתי המשפט [נוסח משולב], תשמ״ד-1984 (סעיף 60)", "תקנות שיפוט בתביעות קטנות (סדרי דין), תשל״ז-1976"]',
  '["מבוא ופרטי הצדדים", "הרקע העובדתי ועילת התביעה", "פירוט הנזקים וחישוב ראשי הנזק", "סעד מבוקש"]',
  '["העתק התכתבויות / הודעות", "קבלות / חשבוניות נזק", "העתק מכתב התראה מוקדם"]',
  'נהלי הנהלת בתי המשפט וטפסי תקנות תביעות קטנות'
),
(
  'tpl_statement_of_defense',
  'statement_of_defense',
  'כתב הגנה - בית משפט לתביעות קטנות',
  'בית משפט לתביעות קטנות',
  '["תקנות שיפוט בתביעות קטנות (סדרי דין), תשל״ז-1976 (תקנה 4)"]',
  '["טענות מקדמיות (סמכות/התיישנות/העדר יריבות)", "מענה עובדתי והכחשת טענות התביעה", "הנזק הנטען ומופרכותו", "סיכום ובקשה לדחיית התביעה"]',
  '["העתק כתב התביעה שהומצא", "ראיות סותרות / מסמכי התקשרות", "תצהיר או אסמכתאות תשלום"]',
  'טופס הגנה רשמי נט המשפט'
),
(
  'tpl_execution_debtor_214',
  'cancel_bank_seizure',
  'בקשה לביטול הליכים ועיקול חשבון (טופס 214)',
  'רשות האכיפה והגבייה - לשכת ההוצאה לפועל',
  '["חוק ההוצאה לפועל, תשכ״ז-1967 (סעיף 22, 66א)", "חוק יסוד: כבוד האדם וחירותו"]',
  '["מהות הבקשה: ביטול עיקול חשבון עו״ש ומסגרת מחיה", "הנסיבות האישיות והמשפחתיות של החייב", "פגיעה אנושה ביכולת קיום מינימלי", "הצעה לתשלום חודשי סביר"]',
  '["תדפיסי עו״ש 3 חודשים אחרונים", "תלושי שכר / אישורי הכנסה", "אסמכתאות להוצאות מחיה ושכירות"]',
  'טופס 214 רשות האכיפה והגבייה'
),
(
  'tpl_execution_bounced_checks',
  'bounced_checks_notes',
  'בקשה לביצוע שטרות / שיקים שחוללו',
  'רשות האכיפה והגבייה - לשכת ההוצאה לפועל',
  '["חוק ההוצאה לפועל, תשכ״ז-1967 (סעיף 81א)", "פקודת השטרות [נוסח חדש]"]',
  '["פרטי השטר וההמחאה שחוללה", "נסיבות מתן השטר ועסקת היסוד", "מועד הצגת השטר ואי הפירעון (א.כ.מ / נ.ה.ב)", "סכום החוב כולל ריבית והצמדה כחוק"]',
  '["העתק נאמן למקור של השיק/שטר (חזית וגב)", "אישור הבנק על חילול השיק", "אישור משלוח מכתב התראה למושך"]',
  'טופס 202 פתיחת תיק שטרות הוצל״פ'
),
(
  'tpl_labor_severance',
  'severance_and_constructive_dismissal',
  'כתב תביעה - הרעת תנאים מוחשית ופיצויי פיטורים (סעיף 11)',
  'בית הדין האזורי לעבודה',
  '["חוק פיצויי פיטורים, תשכ״ג-1963 (סעיף 11(א))", "חוק הגנת השכר, תשי״ח-1958", "חוק הודעה לעובד, תשס״ב-2002"]',
  '["תקופת העבודה, היקף המשרה ושכר קובע", "פירוט הרעת התנאים המוחשית או אי התשלום", "התראה בכתב שניתנה למעסיק טרם התפטרות", "חישוב רכיבי הפיצויים, דמי הודעה מוקדמת והפרשי שכר"]',
  '["12 תלושי שכר אחרונים", "העתק מכתב ההתראה למעסיק", "הודעת התפטרות בדין מפוטר"]',
  'טופס פתיחת הליך עבודה - נט המשפט'
),
(
  'tpl_fast_track_eviction',
  'fast_track_eviction',
  'כתב תביעה לפינוי מושכר בהליך מהיר (פרק י״ב)',
  'בית משפט השלום',
  '["תקנות סדר הדין האזרחי, תשע״ט-2018 (תקנות 78-82, פרק י״ב)", "חוק השכירות והשאילה, תשל״א-1971"]',
  '["פרטי הנכס והסכם השכירות", "הפרות יסודיות של השוכר (אי תשלום דמי שכירות / תום תקופה)", "מכתב התראה ודרישת פינוי שלא נענו", "הסעד המבוקש: צו פינוי וסילוק יד מיידי"]',
  '["העתק הסכם שכירות חתום", "נסח טאבו / אישור זכויות בנכס", "העתק דרישת פינוי ואסמכתאות מסירה", "תצהיר תמיכה עובדתי כחוק"]',
  'פרק י״ב לתקנות סדר הדין האזרחי'
),
(
  'tpl_consumer_spam',
  'spam_lawsuit',
  'כתב תביעה לדוגמה - חוק הספאם (סעיף 30א)',
  'בית משפט לתביעות קטנות',
  '["חוק התקשורת (בזק ושידורים), תשמ״ב-1982 (סעיף 30א)", "הלכת שרון גוטר בוזגלו (הרתעת מפרסמים)"]',
  '["קבלת הודעות הפרסומת ללא הסכמה מפורשת מראש", "היעדר פרטי מזהה ודרכי הסרה תקניות", "דרישות הסרה שנשלחו והתעלמות הנתבע", "תביעת פיצויים ללא הוכחת נזק (עד 1,000 ₪ להודעה)"]',
  '["צילומי מסך של הודעות ה-SMS / מיילים כולל תאריכים ושעות", "העתק בקשות ההסרה", "אסמכתא לבירור פרטי המשגר/המפרסם"]',
  'מאגר תביעות פתוח - רשות להגנת הצרכן'
),
(
  'tpl_fines_center_relief',
  'fine_reduction_and_installments',
  'בקשה לפריסת תשלומים והפחתת תוספות פיגורים',
  'המרכז לגביית קנסות, אגרות והוצאות',
  '["חוק המרכז לגביית קנסות, אגרות והוצאות, תשנ״ה-1995 (סעיף 5ב, סעיף 5ג)"]',
  '["פירוט מספרי הדו״חות והקנסות", "נסיבות אי התשלום במועד וסיבות מוצדקות לעיכוב", "מצב כלכלי ובריאותי עדכני", "הסדר תשלומים חודשי מוצע ומבוקש"]',
  '["אישור מצב חובות מהמרכז לגביית קנסות", "דפי חשבון ואישורי הכנסה", "מסמכים רפואיים או סוציאליים תומכים"]',
  'טופס פנייה רשמי מרכז לגביית קנסות gov.il'
);

-- ============================================================================
-- 4. Pre-seed Statutory Provisions
-- ============================================================================
INSERT OR IGNORE INTO lt_statutory_catalog (id, law_title, section_number, section_heading, section_text, source_url, applicable_case_types)
VALUES
(
  'stat_bar_20',
  'חוק לשכת עורכי הדין, תשכ״א-1961',
  '20',
  'ייחוד פעולות המקצוע',
  'הפעולות המנויות להלן לא יעשה אותן דרך עיסוק, או בתמורה אף שלא דרך עיסוק, אלא עורך דין; (1) ייצוג אדם אחר וכל פעולה אחרת בשמו לפני בתי משפט... (2) עריכת מסמכים בעלי אופי משפטי בשביל אדם אחר...',
  'https://he.wikisource.org/wiki/חוק_לשכת_עורכי_הדין',
  '["small_claim","statement_of_defense","cancel_bank_seizure","salary_seizure_relief","vehicle_license_restriction","payment_order_consolidation","open_judgment_case","bounced_checks_notes","severance_and_constructive_dismissal","wage_delay_and_overtime","employer_warning_letter","fast_track_eviction","deposit_refund_demand","spam_lawsuit","distance_selling_cancellation","fine_reduction_and_installments"]'
),
(
  'stat_comm_30a',
  'חוק התקשורת (בזק ושידורים), תשמ״ב-1982',
  '30א',
  'שיגור דבר פרסומת באמצעות מתקן בזק (חוק הספאם)',
  'לא ישגר מפרסם דבר פרסומת באמצעות פקסימיליה, מערכת חיוג אוטומטי, הודעה אלקטרונית או הודעת מסר קצר, בלא קבלת הסכמתו המפורשת מראש של הנמען, בכתב, לרבות בהודעה אלקטרונית או בשיחה מוקלטת... שוגר דבר פרסומת ביודעין בניגוד להוראות סעיף זה, רשאי בית המשפט לפסוק בשל הפרה זו פיצויים שאינם תלויים בנזק בסכום שלא יעלה על 1,000 שקלים חדשים בשל כל דבר פרסומת שקיבל הנמען.',
  'https://he.wikisource.org/wiki/חוק_התקשורת_(בזק_ושידורים)',
  '["spam_lawsuit"]'
),
(
  'stat_labor_severance_11',
  'חוק פיצויי פיטורים, תשכ״ג-1963',
  '11(א)',
  'התפטרות לרגל הרעת תנאים מוחשית',
  'התפטר עובד לרגל הרעה מוחשית בתנאי העבודה, או מחמת נסיבות אחרות שביחסי עבודה לגבי אותו העובד שבהן אין לדרוש ממנו כי ימשיך בעבודתו, רואים את ההתפטרות לענין חוק זה כפיטורים.',
  'https://he.wikisource.org/wiki/חוק_פיצויי_פיטורים',
  '["severance_and_constructive_dismissal","employer_warning_letter"]'
),
(
  'stat_wage_protection_5',
  'חוק הגנת השכר, תשי״ח-1958',
  '5',
  'איסור שכר כולל',
  'עובד שחוק שעות עבודה ומנוחה, תשי״א-1951, חל לגביו ונקבע לו שכר עבודה הכולל תשלום בעד שעות נוספות או גמול עבודה במנוחה שבועית כאמור באותו חוק, או הכולל דמי חופשה, תמורת חופשה או פדיון חופשה כאמור בחוק חופשה שנתית, תשי״א-1951 — רואים את השכר שנקבע כשכר רגיל בלבד, אלא אם נקבע אחרת בהסכם קיבוצי...',
  'https://he.wikisource.org/wiki/חוק_הגנת_השכר',
  '["wage_delay_and_overtime","employer_warning_letter"]'
),
(
  'stat_courts_60',
  'חוק בתי המשפט [נוסח משולב], תשמ״ד-1984',
  '60',
  'שיפוט בתביעות קטנות',
  'בית משפט לתביעות קטנות ידון בתביעה אזרחית שהגיש יחיד — (1) לתשלום סכום שאינו עולה על הסכום שנקבע בצו (נכון לשנת 2026: 39,900 ש״ח); (2) למתן צו להחלפת מצרך או לתיקונו או לביטול עסקה...',
  'https://he.wikisource.org/wiki/חוק_בתי_המשפט',
  '["small_claim","statement_of_defense"]'
),
(
  'stat_civil_procedure_eviction',
  'תקנות סדר הדין האזרחי, תשע״ט-2018',
  '78-82',
  'פרק י״ב: תביעה לפינוי מושכר',
  'תובע רשאי להגיש תביעה לפינוי מושכר שאין עמה סעד כספי במסלול מהיר... כתב הגנה יוגש בתוך שלושים ימים ממועד המצאת כתב התביעה. בית המשפט יקבע מועד לדיון בתובענה שלא יהיה מאוחר משלושים ימים מהמועד האחרון להגשת כתב ההגנה האחרון.',
  'https://he.wikisource.org/wiki/תקנות_סדר_הדין_האזרחי',
  '["fast_track_eviction"]'
),
(
  'stat_execution_81a',
  'חוק ההוצאה לפועל, תשכ״ז-1967',
  '81א',
  'הוצאה לפועל של שטרות והמחאות',
  'שטר חליפין, שטר חוב ושיק כמשמעותם בפקודת השטרות ניתנים לביצוע כמו פסק דין של בית משפט. המבקש ביצוע שטר יגיש ללשכת ההוצאה לפועל בקשה לביצוע השטר, ורואים את המבקש כזוכה ואת החייב כמי שחויב בפסק דין...',
  'https://he.wikisource.org/wiki/חוק_ההוצאה_לפועל',
  '["open_judgment_case","bounced_checks_notes"]'
),
(
  'stat_fines_center_5',
  'חוק המרכז לגביית קנסות, אגרות והוצאות, תשנ״ה-1995',
  '5ב-5ג',
  'פריסת תשלומים והפחתת תוספות פיגורים',
  'מנהל המרכז או מי שהוא הסמיכו לכך רשאי, על פי בקשת החייב ומטעמים מיוחדים שיירשמו, לפרוס את תשלום החוב לתשלומים או לדחות את מועד פרעונו... וכן להפחית מתוספת הפיגורים שנוספה על חוב אם שוכנע כי הפיגור נבע מסיבות שאינן תלויות בחייב.',
  'https://he.wikisource.org/wiki/חוק_המרכז_לגביית_קנסות',
  '["fine_reduction_and_installments"]'
);
