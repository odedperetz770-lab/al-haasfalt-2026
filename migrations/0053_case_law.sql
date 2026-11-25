-- Supreme Court of Israel verdicts, imported from the open dataset
-- LevMuchnik/SupremeCourtOfIsrael (2022 snapshot, OpenRAIL; court decisions
-- carry no copyright under s.6 of the Copyright Act 2007). Only substantive
-- verdicts relevant to the site's services are kept, with an excerpt (opening
-- + conclusion). The AI may cite a verdict only when it was retrieved from
-- this table, with its exact case number.

CREATE TABLE IF NOT EXISTS case_law (
  id            INTEGER PRIMARY KEY,
  case_number   TEXT NOT NULL,
  case_name     TEXT NOT NULL,
  court         TEXT NOT NULL,
  decision_date TEXT,
  judges        TEXT,
  topic         TEXT NOT NULL,
  pages         INTEGER,
  excerpt       TEXT NOT NULL,
  source        TEXT NOT NULL DEFAULT 'hf:LevMuchnik/SupremeCourtOfIsrael@2022'
);

CREATE INDEX IF NOT EXISTS idx_case_law_topic ON case_law(topic);
CREATE UNIQUE INDEX IF NOT EXISTS idx_case_law_case ON case_law(case_number, decision_date);

CREATE VIRTUAL TABLE IF NOT EXISTS case_law_fts USING fts5(
  case_name,
  excerpt,
  topic,
  content='case_law',
  content_rowid='id',
  tokenize='unicode61'
);
