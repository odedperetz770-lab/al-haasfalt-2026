-- ====================================================================
-- Cloudflare D1 SQL Schema for "Al-Haasfalt" CRM & Back-Office — V13
-- Migration: 0009_crm_backoffice_v13_schema.sql
-- Version: 2.0.0
-- ====================================================================

PRAGMA foreign_keys = ON;

-- --------------------------------------------------------------------
-- Table 1: CANDIDATES
-- --------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS candidates (
    id TEXT PRIMARY KEY NOT NULL,
    first_name TEXT NOT NULL,
    last_name TEXT NOT NULL,
    email TEXT UNIQUE NOT NULL,
    phone TEXT NOT NULL,
    cv_r2_key TEXT,
    cv_raw_text TEXT,
    cv_v1_polish TEXT,
    cv_v2_polish TEXT,
    cv_v3_polish TEXT,
    cv_status TEXT CHECK(cv_status IN ('uploaded', 'extracted', 'polished_draft', 'approved_by_admin', 'sent_to_client', 'submitted')) DEFAULT 'uploaded',
    video_r2_key TEXT,
    video_token TEXT UNIQUE,
    video_upload_token TEXT UNIQUE,
    video_status TEXT CHECK(video_status IN ('none', 'pending_upload', 'uploaded', 'processed', 'failed')) DEFAULT 'none',
    video_duration_seconds INTEGER,
    driving_license INTEGER DEFAULT 1,
    preferred_territory TEXT,
    preferred_category TEXT,
    expected_salary_base INTEGER,
    expected_allowance_expenses INTEGER,
    languages TEXT,
    admin_notes TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_candidates_email ON candidates(email);
CREATE INDEX IF NOT EXISTS idx_candidates_video_token ON candidates(video_token);
CREATE INDEX IF NOT EXISTS idx_candidates_video_state ON candidates(video_status, video_upload_token);

-- --------------------------------------------------------------------
-- Table 2: JOBS
-- --------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS jobs (
    id TEXT PRIMARY KEY NOT NULL,
    employer_name TEXT NOT NULL,
    employer_email TEXT NOT NULL,
    title TEXT NOT NULL,
    category TEXT NOT NULL,
    territory TEXT NOT NULL,
    salary_base_max INTEGER,
    allowance_expenses_max INTEGER,
    driving_license_required INTEGER DEFAULT 1,
    languages_required TEXT,
    status TEXT CHECK(status IN ('active', 'filled', 'paused')) DEFAULT 'active',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_jobs_territory_category ON jobs(territory, category);

-- --------------------------------------------------------------------
-- Table 3: MATCHES
-- --------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS matches (
    id TEXT PRIMARY KEY NOT NULL,
    candidate_id TEXT NOT NULL,
    job_id TEXT NOT NULL,

    overall_score REAL NOT NULL,
    territory_score REAL NOT NULL,
    category_score REAL NOT NULL,
    experience_score REAL NOT NULL,
    salary_score REAL NOT NULL,
    validation_score REAL NOT NULL,

    status TEXT CHECK(status IN ('pending_review', 'low_match_flagged', 'approved_by_admin', 'rejected_by_admin', 'sent_to_employer')) DEFAULT 'pending_review',
    low_match_report TEXT,
    skeptical_analysis_json TEXT,
    admin_notes TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,

    FOREIGN KEY(candidate_id) REFERENCES candidates(id) ON DELETE CASCADE,
    FOREIGN KEY(job_id) REFERENCES jobs(id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_matches_lookup ON matches(candidate_id, job_id);
CREATE INDEX IF NOT EXISTS idx_matches_score ON matches(overall_score);

-- --------------------------------------------------------------------
-- Table 4: EVIDENCE_ITEMS
-- --------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS evidence_items (
    id TEXT PRIMARY KEY NOT NULL,
    client_id TEXT NOT NULL,
    client_type TEXT CHECK(client_type IN ('candidate', 'employer', 'external')) NOT NULL,
    category TEXT CHECK(category IN ('documents', 'whatsapp_screenshots', 'audio_recordings', 'transcripts', 'video_recordings', 'other')) NOT NULL,
    file_name TEXT NOT NULL,
    r2_key TEXT NOT NULL,
    duration_seconds INTEGER,

    transcript_text TEXT,
    transcript_status TEXT CHECK(transcript_status IN ('none', 'pending', 'completed', 'failed')) DEFAULT 'none',
    skeptical_analysis_json TEXT,

    timeline_date TIMESTAMP,
    timeline_description TEXT,
    timeline_order_index INTEGER,

    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY(client_id) REFERENCES candidates(id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_evidence_client ON evidence_items(client_id, category);

-- --------------------------------------------------------------------
-- Table 5: TRANSACTIONS
-- --------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS transactions (
    id TEXT PRIMARY KEY NOT NULL,
    client_id TEXT NOT NULL,
    client_type TEXT CHECK(client_type IN ('candidate', 'employer')) NOT NULL,
    service_type TEXT CHECK(service_type IN ('cv_polish', 'cv_executive', 'interview_prep', 'before_you-sign', 'before_you_sign', 'right_timing', 'database_access', 'goready', 'consulting', 'match_candidate', 'candidate_screening')) NOT NULL,

    payment_method TEXT CHECK(payment_method IN ('paypal_card', 'paypal_wallet', 'invoice_net30', 'bank_transfer')) NOT NULL,
    external_transaction_id TEXT,
    amount REAL NOT NULL,
    currency TEXT DEFAULT 'ILS',

    status TEXT CHECK(status IN ('pending', 'completed', 'refunded', 'invoice_sent', 'overdue', 'cancelled')) DEFAULT 'pending',
    billing_address_json TEXT,
    invoice_pdf_r2_key TEXT,

    due_date TIMESTAMP,
    completed_at TIMESTAMP,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_transactions_external ON transactions(external_transaction_id);
CREATE INDEX IF NOT EXISTS idx_transactions_due_date ON transactions(due_date);

-- --------------------------------------------------------------------
-- Table 6: NOTIFICATIONS_LOG
-- --------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS notifications_log (
    id TEXT PRIMARY KEY NOT NULL,
    triggering_entity_type TEXT NOT NULL,
    triggering_entity_id TEXT NOT NULL,
    client_email TEXT NOT NULL,
    admin_email TEXT DEFAULT 'odedperetz770@gmail.com',

    client_email_status TEXT CHECK(client_email_status IN ('pending', 'sent', 'failed')) DEFAULT 'pending',
    admin_email_status TEXT CHECK(admin_email_status IN ('pending', 'sent', 'failed')) DEFAULT 'pending',

    resend_attempts INTEGER DEFAULT 0,
    last_error_message TEXT,

    sla_deadline TIMESTAMP NOT NULL,
    sla_breached INTEGER DEFAULT 0,
    resolved_at TIMESTAMP,

    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_notifications_sla ON notifications_log(sla_deadline, sla_breached);

-- --------------------------------------------------------------------
-- Table 7: BLOG_POSTS
-- --------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS blog_posts (
    id TEXT PRIMARY KEY NOT NULL,
    slug TEXT UNIQUE NOT NULL,
    title TEXT NOT NULL,
    summary TEXT,
    content TEXT NOT NULL,
    author TEXT NOT NULL,
    category TEXT DEFAULT 'כללי',
    reading_time_minutes INTEGER DEFAULT 3,
    featured_image_url TEXT,
    seo_title TEXT,
    meta_description TEXT,
    keywords TEXT,
    categories TEXT,
    matched_services TEXT,
    json_ld TEXT,
    status TEXT CHECK(status IN ('draft', 'published')) DEFAULT 'published',
    published_at TIMESTAMP,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_blog_posts_status ON blog_posts(status, published_at);
CREATE INDEX IF NOT EXISTS idx_blog_posts_slug ON blog_posts(slug);

-- --------------------------------------------------------------------
-- Table 8: CONTRACT_REPORTS
-- --------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS contract_reports (
    id TEXT PRIMARY KEY NOT NULL,
    submission_id TEXT,
    token TEXT,
    party_type TEXT CHECK(party_type IN ('employee', 'employer')) DEFAULT 'employee',
    overall_status TEXT CHECK(overall_status IN ('compliant', 'requires_attention', 'critical_breach')) DEFAULT 'requires_attention',
    issues_json TEXT,
    analysis_json TEXT,
    total_score REAL,
    summary TEXT,
    status TEXT CHECK(status IN ('pending_review', 'approved_by_admin', 'sent_to_client', 'completed')) DEFAULT 'completed',
    client_id TEXT,
    candidate_id TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,

    FOREIGN KEY(candidate_id) REFERENCES candidates(id) ON DELETE SET NULL
);

CREATE INDEX IF NOT EXISTS idx_contract_reports_submission ON contract_reports(submission_id);
CREATE INDEX IF NOT EXISTS idx_contract_reports_token ON contract_reports(token);
CREATE INDEX IF NOT EXISTS idx_contract_reports_status ON contract_reports(status);

-- --------------------------------------------------------------------
-- Table 9: AUDIT_LOGS
-- --------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS audit_logs (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_email TEXT DEFAULT 'SYSTEM',
    action_type TEXT NOT NULL,
    entity_type TEXT NOT NULL,
    entity_id TEXT,
    description TEXT NOT NULL,
    ip_address TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_audit_logs_type ON audit_logs(action_type);
