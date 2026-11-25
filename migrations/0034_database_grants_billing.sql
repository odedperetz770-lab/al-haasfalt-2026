-- B2B database subscriptions: split agent (PayPal, immediate) vs employer (Net+30 invoice)
-- and keep who the grant belongs to, for the admin subscriptions table.
ALTER TABLE database_access_grants ADD COLUMN billing_type TEXT NOT NULL DEFAULT 'agent_paypal';
ALTER TABLE database_access_grants ADD COLUMN customer_email TEXT;
ALTER TABLE database_access_grants ADD COLUMN company_name TEXT;
ALTER TABLE database_access_grants ADD COLUMN service_request_id TEXT;
ALTER TABLE database_access_grants ADD COLUMN activated_at TEXT;
