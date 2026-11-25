-- Migration 0021: Add interview_questions table for Question Bank Crawler & Ingestion
CREATE TABLE IF NOT EXISTS interview_questions (
  id TEXT PRIMARY KEY,
  category TEXT NOT NULL,
  category_label TEXT NOT NULL,
  question TEXT NOT NULL,
  purpose TEXT NOT NULL,
  winning_framework TEXT,
  difficulty TEXT DEFAULT 'medium',
  source_type TEXT DEFAULT 'FieldCrawler',
  last_updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_interview_questions_category ON interview_questions(category);
