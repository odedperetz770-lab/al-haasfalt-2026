-- Employer MATCH intake now collects license + language requirements so
-- scoring vectors 3 are fed from real form data instead of hardcoded false/[].
ALTER TABLE match_employer_jobs ADD COLUMN requires_license INTEGER NOT NULL DEFAULT 0;
ALTER TABLE match_employer_jobs ADD COLUMN required_languages_json TEXT;
