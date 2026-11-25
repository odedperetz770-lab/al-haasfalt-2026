-- Migration 0035: ASPHALT MATCH candidates, employer requests and match results schema (D1/SQLite)

CREATE TABLE IF NOT EXISTS match_candidates (
    id TEXT PRIMARY KEY,
    created_at TEXT DEFAULT (datetime('now')),
    is_active INTEGER DEFAULT 1,
    full_name TEXT NOT NULL,
    phone TEXT NOT NULL,
    email TEXT NOT NULL,
    territory TEXT NOT NULL,
    industry TEXT NOT NULL,
    years_experience INTEGER NOT NULL,
    has_active_portfolio INTEGER DEFAULT 0,
    achievements TEXT,
    current_company_masked TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS match_employer_requests (
    id TEXT PRIMARY KEY,
    created_at TEXT DEFAULT (datetime('now')),
    is_active INTEGER DEFAULT 1,
    company_name TEXT NOT NULL,
    contact_person TEXT NOT NULL,
    contact_email TEXT NOT NULL,
    required_territory TEXT NOT NULL,
    required_industry TEXT NOT NULL,
    min_years_experience INTEGER NOT NULL,
    requires_active_portfolio INTEGER DEFAULT 0,
    job_description TEXT
);

CREATE TABLE IF NOT EXISTS match_results (
    id TEXT PRIMARY KEY,
    created_at TEXT DEFAULT (datetime('now')),
    candidate_id TEXT NOT NULL,
    employer_request_id TEXT NOT NULL,
    match_score INTEGER NOT NULL,
    status TEXT DEFAULT 'pending',
    FOREIGN KEY(candidate_id) REFERENCES match_candidates(id),
    FOREIGN KEY(employer_request_id) REFERENCES match_employer_requests(id)
);
