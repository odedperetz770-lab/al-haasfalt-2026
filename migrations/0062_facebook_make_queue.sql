-- Weighted 14-slot weekly Facebook publishing queue for Make.com (2 posts/day).
-- Flagship services (CV, Field Sales Lecture, Small Claims) receive 3x weight (3 slots each);
-- 5 supporting services receive 1 slot each.

CREATE TABLE IF NOT EXISTS facebook_make_queue_slots (
  slot_index INTEGER PRIMARY KEY CHECK (slot_index BETWEEN 1 AND 14),
  service_key TEXT NOT NULL,
  service_name TEXT NOT NULL,
  angle TEXT NOT NULL,
  image_url TEXT NOT NULL,
  target_url TEXT NOT NULL,
  active INTEGER NOT NULL DEFAULT 1,
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS facebook_make_queue_state (
  id INTEGER PRIMARY KEY CHECK (id = 1),
  next_slot INTEGER NOT NULL DEFAULT 1 CHECK (next_slot BETWEEN 1 AND 14),
  cycle_number INTEGER NOT NULL DEFAULT 0,
  total_dispatched INTEGER NOT NULL DEFAULT 0,
  last_dispatched_at TEXT
);

INSERT OR IGNORE INTO facebook_make_queue_state (id, next_slot, cycle_number, total_dispatched)
VALUES (1, 1, 0, 0);
