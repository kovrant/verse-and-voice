-- 2026-12-22 schema audit, item 13: leftovers.
--
-- 1. Four functions that only triggers use could also be named by anyone through
--    the API. Postgres refuses such calls anyway; this takes the permission away.
--    Triggers keep working: they don't need it.
-- 2. Drops student_para_days: no rows, no policies, no code has ever used it.
--    Stops, changing nothing, if it has rows after all.
--
-- is_teacher() and my_student_id() stay callable by signed-in users: every access
-- rule calls them, and they only say something about the caller.
-- monthly_report_extras.edited_html stays: it holds one hand-edited report.
-- Idempotent. Gives up after 5 seconds, changing nothing, if a table is busy.

BEGIN;
SET LOCAL lock_timeout = '5s';

REVOKE EXECUTE ON FUNCTION
  public.enforce_notification_update_columns(),
  public.enforce_student_qaida_progress_columns(),
  public.sync_memorization_status(),
  public.rls_auto_enable()
FROM PUBLIC, anon, authenticated;

DO $$
BEGIN
  IF to_regclass('public.student_para_days') IS NOT NULL THEN
    LOCK TABLE public.student_para_days IN ACCESS EXCLUSIVE MODE;
    IF EXISTS (SELECT 1 FROM public.student_para_days) THEN
      RAISE EXCEPTION 'Stopped, nothing changed: student_para_days has rows.';
    END IF;
    DROP TABLE public.student_para_days;
  END IF;
END $$;

-- Record that this script ran (see okf/database/migration-pipeline.md).
INSERT INTO supabase_migrations.schema_migrations (version, name)
SELECT '20261222000007', 'leftovers'
WHERE NOT EXISTS (SELECT 1 FROM supabase_migrations.schema_migrations WHERE version = '20261222000007');

COMMIT;
