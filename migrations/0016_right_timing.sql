-- "הזמן המתאים" (Right Timing) - real backend. The live page previously had
-- zero backend at all: no fetch call anywhere, no PayPal integration
-- despite claiming one, and the on-page "report" was a hardcoded fictional
-- demo (customer "ישראל ישראלי") shown to every visitor regardless of
-- input - the only "logic" checked whether the mother's name contained
-- "שרה"/"לאה" to flip two lines of text. The real RightTimingEngine
-- (src/lib/right-timing-engine.ts) existed and was correct, just never
-- called with real user input.
--
-- Same manager-approval-before-delivery pattern as before_sign/
-- contract_generation, matching the page's own existing promise
-- ("בקרת מנהל אנושית לפני שליחתו למייל הלקוח").
--
-- Reuses existing infrastructure: service_requests (service_type =
-- 'right_timing'), customers. Additive only.

CREATE TABLE IF NOT EXISTS right_timing_requests (
  id                      TEXT PRIMARY KEY,
  service_request_id      TEXT NOT NULL REFERENCES service_requests(id),
  customer_id             TEXT REFERENCES customers(id),
  customer_full_name      TEXT NOT NULL,
  mother_full_name        TEXT NOT NULL,
  gregorian_dob           TEXT NOT NULL,
  hebrew_day              TEXT,
  hebrew_month            TEXT,
  hebrew_year             TEXT,
  dilemma_context         TEXT NOT NULL,
  contact_email           TEXT,
  contact_phone           TEXT NOT NULL,
  -- Computed once at submission time from the REAL input above, via the
  -- real RightTimingEngine.calculateTiming() - never recomputed with
  -- different data, never shown until status = DELIVERED.
  computed_output_json    TEXT NOT NULL,
  status                  TEXT NOT NULL DEFAULT 'AWAITING_PAYMENT', -- AWAITING_PAYMENT | PAID | DELIVERED
  paid_at                 TEXT,
  created_at              TEXT NOT NULL,
  updated_at              TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_right_timing_service_request ON right_timing_requests(service_request_id);
CREATE INDEX IF NOT EXISTS idx_right_timing_status ON right_timing_requests(status);
