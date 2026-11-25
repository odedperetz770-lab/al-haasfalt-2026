-- Employer Net+30 aging receivables. Tax invoices are issued by Shelly
-- (GreenInvoice is not connected). This table drives CRM status + email reminders.

CREATE TABLE IF NOT EXISTS net30_receivables (
  id                       TEXT PRIMARY KEY,
  service_request_id       TEXT NOT NULL,
  invoice_no               TEXT NOT NULL UNIQUE,
  company_name             TEXT NOT NULL,
  contact_name             TEXT NOT NULL,
  phone                    TEXT NOT NULL,
  accounting_email         TEXT NOT NULL,
  tax_id                   TEXT NOT NULL DEFAULT '',
  service_type             TEXT NOT NULL,
  amount_ils               REAL NOT NULL,
  currency                 TEXT NOT NULL DEFAULT 'ILS',
  issued_at                TEXT NOT NULL,
  due_at                   TEXT NOT NULL,
  status                   TEXT NOT NULL DEFAULT 'open_net30', -- open_net30 | paid | void
  pay_path                 TEXT NOT NULL DEFAULT '/',
  reminder_5d_sent_at      TEXT,
  reminder_due_sent_at     TEXT,
  reminder_overdue_sent_at TEXT,
  paid_at                  TEXT,
  created_at               TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_net30_status_due ON net30_receivables (status, due_at);
CREATE INDEX IF NOT EXISTS idx_net30_service_request ON net30_receivables (service_request_id);
