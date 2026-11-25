/**
 * Production D1 is bound to the Worker (same DB as live MATCH).
 * GitHub deploy can `wrangler deploy` but often cannot `d1 migrations apply`
 * (Cloudflare 7403 — token may edit Workers, not query D1).
 * CREATE TABLE IF NOT EXISTS here uses the Worker's D1 binding, which can DDL.
 * Keep in sync with migrations/0030_match_platform.sql, 0031_match_legal_car_policy.sql,
 * and 0033_match_users_accepted_terms.sql.
 */

const SQL_0030 = `
CREATE TABLE IF NOT EXISTS match_users (
  id              TEXT PRIMARY KEY,
  role            TEXT NOT NULL CHECK(role IN ('candidate', 'employer')),
  email           TEXT NOT NULL COLLATE NOCASE,
  google_id       TEXT,
  password_hash   TEXT,
  password_salt   TEXT,
  created_at      TEXT NOT NULL,
  updated_at      TEXT NOT NULL,
  accepted_terms_at TEXT,
  UNIQUE(email),
  UNIQUE(google_id)
);
CREATE INDEX IF NOT EXISTS idx_match_users_email ON match_users(email);
CREATE INDEX IF NOT EXISTS idx_match_users_google ON match_users(google_id);
CREATE TABLE IF NOT EXISTS match_auth_tokens (
  id          TEXT PRIMARY KEY,
  user_id     TEXT NOT NULL REFERENCES match_users(id),
  token_hash  TEXT NOT NULL UNIQUE,
  purpose     TEXT NOT NULL CHECK(purpose IN ('session', 'magic')),
  expires_at  TEXT NOT NULL,
  used_at     TEXT,
  created_at  TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_match_auth_user ON match_auth_tokens(user_id, purpose);
CREATE TABLE IF NOT EXISTS match_password_resets (
  id          TEXT PRIMARY KEY,
  user_id     TEXT NOT NULL REFERENCES match_users(id),
  token_hash  TEXT NOT NULL UNIQUE,
  expires_at  TEXT NOT NULL,
  used_at     TEXT,
  created_at  TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS match_candidates (
  id                     TEXT PRIMARY KEY,
  user_id                TEXT NOT NULL UNIQUE REFERENCES match_users(id),
  agent_profile_id       TEXT,
  territory              TEXT NOT NULL,
  industry_category      TEXT NOT NULL,
  b2b_years_experience   INTEGER NOT NULL DEFAULT 0,
  product_complexity     TEXT NOT NULL CHECK(product_complexity IN ('LOW', 'MEDIUM', 'HIGH_TECHNICAL')),
  current_employer_norm  TEXT,
  status                 TEXT NOT NULL DEFAULT 'ACTIVE' CHECK(status IN ('ACTIVE', 'HIRED_CLOSED', 'REMOVED')),
  created_at             TEXT NOT NULL,
  updated_at             TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_match_candidates_status ON match_candidates(status);
CREATE TABLE IF NOT EXISTS match_employers_jobs (
  id                 TEXT PRIMARY KEY,
  user_id            TEXT NOT NULL REFERENCES match_users(id),
  job_id             TEXT,
  company_tax_id     TEXT NOT NULL DEFAULT '',
  billing_email      TEXT NOT NULL,
  territory          TEXT NOT NULL,
  industry_category  TEXT NOT NULL,
  min_b2b_years      INTEGER NOT NULL DEFAULT 0,
  product_complexity TEXT NOT NULL CHECK(product_complexity IN ('LOW', 'MEDIUM', 'HIGH_TECHNICAL')),
  status             TEXT NOT NULL DEFAULT 'ACTIVE' CHECK(status IN ('ACTIVE', 'HIRED_CLOSED', 'REMOVED')),
  created_at         TEXT NOT NULL,
  updated_at         TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_match_emp_jobs_user ON match_employers_jobs(user_id, status);
CREATE TABLE IF NOT EXISTS match_blacklists (
  id                 TEXT PRIMARY KEY,
  candidate_id       TEXT NOT NULL REFERENCES match_candidates(id),
  employer_job_id    TEXT REFERENCES match_employers_jobs(id),
  employer_norm      TEXT NOT NULL,
  reason             TEXT NOT NULL DEFAULT 'current_employer',
  created_at         TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_match_bl_candidate ON match_blacklists(candidate_id);
CREATE INDEX IF NOT EXISTS idx_match_bl_norm ON match_blacklists(employer_norm);
CREATE TABLE IF NOT EXISTS match_media_video_sessions (
  id               TEXT PRIMARY KEY,
  match_id         TEXT NOT NULL,
  r2_key           TEXT,
  ai_insights_json TEXT NOT NULL DEFAULT '{}',
  created_at       TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS match_matches (
  id                 TEXT PRIMARY KEY,
  candidate_id       TEXT NOT NULL REFERENCES match_candidates(id),
  employer_job_id    TEXT NOT NULL REFERENCES match_employers_jobs(id),
  score              REAL NOT NULL,
  status             TEXT NOT NULL CHECK(status IN (
    'INVITE_READY',
    'PENDING_CANDIDATE',
    'APPROVED_VIDEO',
    'APPROVED_DIRECT',
    'DECLINED',
    'EXPIRED',
    'HIRED_CLOSED'
  )),
  candidate_opt_in   TEXT,
  unblinded_at       TEXT,
  invited_at         TEXT,
  reminder_48h_at    TEXT,
  expires_at         TEXT,
  created_at         TEXT NOT NULL,
  updated_at         TEXT NOT NULL,
  UNIQUE(candidate_id, employer_job_id)
);
CREATE INDEX IF NOT EXISTS idx_match_matches_status ON match_matches(status);
CREATE TABLE IF NOT EXISTS match_payments (
  id                   TEXT PRIMARY KEY,
  kind                 TEXT NOT NULL CHECK(kind IN ('candidate_card', 'employer_net30', 'legal_29')),
  amount_ils           REAL NOT NULL,
  currency             TEXT NOT NULL DEFAULT 'ILS',
  user_id              TEXT REFERENCES match_users(id),
  match_id             TEXT REFERENCES match_matches(id),
  service_request_id   TEXT,
  paypal_order_id      TEXT,
  company_name         TEXT,
  company_tax_id       TEXT,
  billing_email        TEXT,
  due_at               TEXT,
  invoice_no           TEXT,
  settled_at           TEXT,
  webhook_logged_at    TEXT,
  created_at           TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_match_pay_kind ON match_payments(kind, created_at);
CREATE TABLE IF NOT EXISTS match_reminders_log (
  id           TEXT PRIMARY KEY,
  kind         TEXT NOT NULL,
  target_id    TEXT NOT NULL,
  sent_at      TEXT NOT NULL,
  meta_json    TEXT
);
`;

const SQL_0031 = `
CREATE TABLE IF NOT EXISTS match_legal_contract_reviews (
  id                     TEXT PRIMARY KEY,
  user_id                TEXT NOT NULL REFERENCES match_users(id),
  candidate_id           TEXT REFERENCES match_candidates(id),
  document_url           TEXT NOT NULL,
  focus_areas_json       TEXT NOT NULL,
  specific_concerns      TEXT,
  vehicle_audit_enabled  INTEGER NOT NULL DEFAULT 1,
  amount_ils             REAL NOT NULL DEFAULT 29,
  payment_id             TEXT REFERENCES match_payments(id),
  service_request_id     TEXT,
  shelly_notified_at     TEXT,
  status                 TEXT NOT NULL CHECK(status IN ('PENDING_PAYMENT', 'IN_REVIEW', 'COMPLETED', 'CANCELLED')),
  submitted_at           TEXT,
  completed_at           TEXT,
  created_at             TEXT NOT NULL,
  updated_at             TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_match_legal_rev_user ON match_legal_contract_reviews(user_id);
CREATE INDEX IF NOT EXISTS idx_match_legal_rev_status ON match_legal_contract_reviews(status);
CREATE TABLE IF NOT EXISTS match_legal_review_reports (
  id                              TEXT PRIMARY KEY,
  review_request_id               TEXT NOT NULL REFERENCES match_legal_contract_reviews(id),
  overall_risk_score              TEXT NOT NULL CHECK(overall_risk_score IN ('LOW_RISK', 'MEDIUM_RISK', 'HIGH_RISK')),
  executive_summary               TEXT NOT NULL,
  red_flags_json                  TEXT NOT NULL DEFAULT '[]',
  verified_standard_clauses_json  TEXT NOT NULL DEFAULT '[]',
  vehicle_policy_audit_json       TEXT NOT NULL,
  report_pdf_url                  TEXT,
  reviewer_notes                  TEXT,
  created_at                      TEXT NOT NULL,
  updated_at                      TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_match_legal_rep_request ON match_legal_review_reports(review_request_id);
`;

export function sqlStatements(sql: string): string[] {
  return sql
    .split(";")
    .map((s) => s.replace(/\s+/g, " ").trim())
    .filter(Boolean);
}

async function tableExists(db: D1Database, name: string): Promise<boolean> {
  const row = await db
    .prepare(`SELECT name FROM sqlite_master WHERE type = 'table' AND name = ?`)
    .bind(name)
    .first<{ name: string }>();
  return Boolean(row?.name);
}

async function execStatements(db: D1Database, sql: string): Promise<void> {
  for (const stmt of sqlStatements(sql)) {
    try {
      await db.prepare(stmt).run();
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      if (/already exists/i.test(msg)) continue;
      throw err;
    }
  }
}

async function columnNames(db: D1Database, table: string): Promise<Set<string>> {
  const rows = await db.prepare(`PRAGMA table_info(${table})`).all<{ name: string }>();
  return new Set((rows.results ?? []).map((r) => r.name));
}

const OVERLAY_DROP_ORDER = [
  "match_legal_review_reports",
  "match_legal_contract_reviews",
  "match_reminders_log",
  "match_payments",
  "match_matches",
  "match_media_video_sessions",
  "match_blacklists",
  "match_employers_jobs",
  "match_candidates",
  "match_password_resets",
  "match_auth_tokens",
  "match_users",
];

async function rebuildBrokenOverlay(db: D1Database): Promise<void> {
  const users = await tableExists(db, "match_users");
  const cands = await tableExists(db, "match_candidates");
  const candCols = cands ? await columnNames(db, "match_candidates") : new Set<string>();
  const userCols = users ? await columnNames(db, "match_users") : new Set<string>();
  const broken =
    (cands && !candCols.has("status")) || (users && !userCols.has("email"));
  if (!broken) return;
  for (const name of OVERLAY_DROP_ORDER) {
    await db.prepare(`DROP TABLE IF EXISTS ${name}`).run();
  }
}

let inflight: Promise<void> | null = null;

export async function ensureMatchPlatformSchema(db: D1Database): Promise<void> {
  if (!inflight) {
    inflight = (async () => {
      await rebuildBrokenOverlay(db);
      if (!(await tableExists(db, "match_reminders_log"))) {
        await execStatements(db, SQL_0030);
      }
      if (!(await tableExists(db, "match_legal_review_reports"))) {
        await execStatements(db, SQL_0031);
      }
      if (await tableExists(db, "match_users")) {
        const userCols = await columnNames(db, "match_users");
        if (!userCols.has("accepted_terms_at")) {
          try {
            await db.prepare(`ALTER TABLE match_users ADD COLUMN accepted_terms_at TEXT`).run();
          } catch (err) {
            const msg = err instanceof Error ? err.message : String(err);
            if (!/duplicate column/i.test(msg)) throw err;
          }
        }
      }
    })().catch((err) => {
      inflight = null;
      throw err;
    });
  }
  await inflight;
}
