-- Lightweight, optional future association between "לפני שחותמים" and
-- ASPHALT MATCH - per this task's explicit Phase 11 scope: architect only,
-- do not implement integration, do not modify Match logic. These two
-- columns are nullable references a future feature could populate (e.g. "this
-- before-sign review was for an opportunity/candidate that also exists in
-- MATCH") - nothing in this codebase writes or reads them yet.
--
-- NOTE ON MIGRATION NUMBERING: this is migration 0006 on this branch's own
-- lineage (feature/before-you-sign-mvp-v2, based on origin/main via the
-- prior feature/before-you-sign-mvp commit). Other independent ASPHALT
-- branches (feature/asphalt-hardening-remediation,
-- feature/asphalt-live-database-engine) separately also claim migration
-- slot 0006 on their own lineages - this is a known, already-documented
-- cross-branch collision (see ASPHALT_NEXT_INTEGRATION_MANIFEST.md from the
-- 2026-08-19 preservation session). Kept at its natural number here rather
-- than pre-emptively renumbered, per this project's established practice:
-- final shared numbering is a controlled-integration decision, not a
-- single branch's to make unilaterally.
--
-- Additive only - does not alter any existing column or table.

ALTER TABLE before_sign_requests ADD COLUMN match_candidate_ref TEXT;
ALTER TABLE before_sign_requests ADD COLUMN match_opportunity_ref TEXT;
