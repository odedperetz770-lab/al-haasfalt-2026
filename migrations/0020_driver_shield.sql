-- Driver Shield Tickets (Traffic ticket OCR & procedural flaws analysis)
-- Step 3 of Al-Haasfalt Master Blueprint

CREATE TABLE IF NOT EXISTS driver_shield_tickets (
  id                      TEXT PRIMARY KEY,
  service_request_id      TEXT REFERENCES service_requests(id),
  ticket_number           TEXT,
  ticket_type             TEXT NOT NULL DEFAULT 'police', -- police | municipal
  issuing_authority       TEXT NOT NULL,
  incident_date           TEXT,
  incident_time           TEXT,
  incident_location       TEXT,
  offense_type            TEXT,
  penalty_amount          REAL DEFAULT 0,
  points_assigned         INTEGER DEFAULT 0,
  measuring_device        TEXT,
  measured_speed          REAL,
  allowed_speed           REAL,
  officer_name            TEXT,
  officer_id              TEXT,
  ticket_description      TEXT,
  procedural_flaws_json   TEXT, -- JSON Array of strings
  raw_json                TEXT NOT NULL,
  created_at              TEXT NOT NULL,
  updated_at              TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_driver_shield_type ON driver_shield_tickets(ticket_type);
CREATE INDEX IF NOT EXISTS idx_driver_shield_authority ON driver_shield_tickets(issuing_authority);
