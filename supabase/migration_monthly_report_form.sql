-- Monthly report form: the teacher's edits to one month's "Memorization &
-- Revision" section, from the "Edit memorization" form on the Monthly Report
-- tab. See okf/domain/monthly-parent-report.md.
-- Needs migration_monthly_report_extras.sql. Idempotent.
--
-- extra_memorized  [{ "title": "Surah Al-Fil", "detail": "Memorized ✓" }, …]
--                  items memorized outside the Memorization tab's lessons
-- hidden_items     class items to leave out of the report:
--                  'lesson:<title>' / 'revision:<title>'
-- (extra_revisions, from migration_monthly_report_extras.sql, holds the
--  revised items added by hand. edited_html / edited_at, from the retired
--  free-edit mode, are no longer read.)

ALTER TABLE public.monthly_report_extras
  ADD COLUMN IF NOT EXISTS extra_memorized jsonb  NOT NULL DEFAULT '[]'::jsonb,
  ADD COLUMN IF NOT EXISTS hidden_items    text[] NOT NULL DEFAULT '{}';
