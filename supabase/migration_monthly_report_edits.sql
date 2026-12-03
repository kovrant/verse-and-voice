-- Monthly report edits: the teacher's hand-edited copy of a student's monthly
-- parent report ("Edit report" on the Monthly Report tab). While set, it
-- replaces the automatic sheet for that month; "Reset to automatic" clears it.
-- See okf/domain/monthly-parent-report.md. Needs migration_monthly_report_extras.sql.
-- Idempotent.
--
-- edited_html  the sheet's inner HTML, cleaned client-side (no scripts, event
--              attributes or javascript: links); NULL = automatic report
-- edited_at    when it was last saved

ALTER TABLE public.monthly_report_extras
  ADD COLUMN IF NOT EXISTS edited_html text,
  ADD COLUMN IF NOT EXISTS edited_at   timestamptz;
