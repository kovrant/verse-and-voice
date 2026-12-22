-- 2026-12-22 schema audit, item 9: one place for each fact.
--
-- students.is_qaida / desc_completed / asc_completed were copied to quran_rounds
-- long ago and only written when a student was added, so they went stale (7 of 14
-- students). quran_rounds is the truth. class_sessions.last_page always equalled
-- ending_page. Nothing reads any of the four.
--
-- !! RUN ONLY AFTER THE NEW CODE IS LIVE and every open teacher tab is reloaded.
-- !! The old code writes these columns: with them gone, "Add student" and saving
-- !! a class would fail. The check below refuses until a class has been saved by
-- !! the new code (it leaves last_page empty).
--
-- student_para_progress.last_page is a different, live column: not touched.
-- Idempotent.

BEGIN;

DO $$
DECLARE saved_by_new_code boolean;
BEGIN
  IF EXISTS (SELECT 1 FROM information_schema.columns
             WHERE table_schema = 'public' AND table_name = 'class_sessions' AND column_name = 'last_page') THEN
    EXECUTE 'SELECT last_page IS NULL FROM public.class_sessions
             WHERE ending_page IS NOT NULL ORDER BY created_at DESC LIMIT 1' INTO saved_by_new_code;
    IF NOT coalesce(saved_by_new_code, true) THEN
      RAISE EXCEPTION 'Stopped, nothing changed: the last class was saved by the old code. Deploy, reload the teacher page, teach one class, then run this again.';
    END IF;
    EXECUTE 'SELECT count(*) = 0 FROM public.class_sessions
             WHERE last_page IS NOT NULL AND last_page IS DISTINCT FROM ending_page' INTO saved_by_new_code;
    IF NOT saved_by_new_code THEN
      RAISE EXCEPTION 'Stopped, nothing changed: some classes have a last_page that differs from ending_page.';
    END IF;
  END IF;
END $$;

ALTER TABLE public.class_sessions DROP COLUMN IF EXISTS last_page;
ALTER TABLE public.students
  DROP COLUMN IF EXISTS is_qaida,
  DROP COLUMN IF EXISTS desc_completed,
  DROP COLUMN IF EXISTS asc_completed;

-- Record that this script ran (see okf/database/migration-pipeline.md).
INSERT INTO supabase_migrations.schema_migrations (version, name)
SELECT '20261222000003', 'drop_duplicate_columns'
WHERE NOT EXISTS (SELECT 1 FROM supabase_migrations.schema_migrations WHERE version = '20261222000003');

COMMIT;
