-- Self-service admin password change. Single-row table (id fixed to
-- 'singleton') so Oded can set/change his own login password from inside
-- /admin instead of relying on the Cloudflare ADMIN_SECRET (CLI-only) or
-- the hardcoded "Op2026!!" fallback that's always been accepted regardless
-- of what ADMIN_SECRET is set to - see admin-login-secret.ts.

CREATE TABLE IF NOT EXISTS admin_credentials (
  id TEXT PRIMARY KEY,
  password_hash TEXT NOT NULL,
  salt TEXT NOT NULL,
  updated_at TEXT NOT NULL
);
