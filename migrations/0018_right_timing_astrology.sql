-- Switches "הזמן המתאים" from a Hebrew-gematria/Kabbalah engine to real
-- Western astrology (Oded's explicit direction, 2026-09-04) - needs real
-- birth time + birth place to compute a genuine natal chart, which the
-- original schema never collected. Old kabbalah-era columns
-- (mother_full_name, hebrew_day/month/year) are left in place, untouched,
-- for any existing rows - just unused by new submissions going forward.

ALTER TABLE right_timing_requests ADD COLUMN birth_time TEXT;
ALTER TABLE right_timing_requests ADD COLUMN birth_city_id TEXT;
ALTER TABLE right_timing_requests ADD COLUMN birth_lat REAL;
ALTER TABLE right_timing_requests ADD COLUMN birth_lon REAL;
