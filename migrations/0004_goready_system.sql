-- 0004_goready_system.sql: GoReady Legal Brief & Document Case System

CREATE TABLE IF NOT EXISTS goready_cases (
  id TEXT PRIMARY KEY,
  docket_number TEXT,
  offense_code TEXT,
  description TEXT,
  status TEXT DEFAULT 'ready_for_lawyer',
  created_at TEXT DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS goready_documents (
  id TEXT PRIMARY KEY,
  case_id TEXT,
  filename TEXT NOT NULL,
  mime_type TEXT NOT NULL,
  size_bytes INTEGER NOT NULL,
  uploaded_at TEXT DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (case_id) REFERENCES goready_cases(id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_cases_created ON goready_cases(created_at);
CREATE INDEX IF NOT EXISTS idx_docs_case ON goready_documents(case_id);
