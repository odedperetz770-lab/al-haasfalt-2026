-- ASPHALT MATCH: gentle reminder mechanism ("nudge") for stale ACTIVE
-- listings on both sides. When an agent/employer has not confirmed their
-- listing is still relevant for a while, the weekly cron sends one gentle
-- reminder email with a status link (kept active, or closed the position).
-- last_nudged_at tracks when we last sent one, so we never re-nudge before
-- the next cycle - "not a massive/spammy nudge, something gentle" per spec.

ALTER TABLE match_agent_profiles ADD COLUMN last_nudged_at TEXT;
ALTER TABLE match_employer_jobs ADD COLUMN last_nudged_at TEXT;
