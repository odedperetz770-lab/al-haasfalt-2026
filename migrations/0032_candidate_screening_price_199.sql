-- Production D1 still stores candidate_screening at 399 ₪ (admin override from
-- before the list price of 199). GET /api/prices prefers that row, so LivePrices
-- overwrites the footer card. Align the stored amount with the current default.
-- Does not change PayPal credentials or mode.
UPDATE service_prices
SET amount_ils = 199, updated_at = datetime('now')
WHERE service_id = 'candidate_screening' AND amount_ils = 399;
