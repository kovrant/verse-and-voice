-- 2026-12-21 security audit, item 4: a student row can't be deleted by accident.
--
-- Twenty tables (fees, attendance, sessions, progress, quizzes, achievements,
-- reports…) reference students ON DELETE CASCADE, so deleting one students row
-- silently wipes that child's whole history. The app never deletes students:
-- a child who stops is kept with status 'Completed' or 'Left Uncompleted'.
-- But one click in the Supabase Table Editor, or a DELETE sent with the
-- teacher's token, would still do it.
--
-- This trigger refuses DELETE and TRUNCATE on students. It also fires for the
-- dashboard and the service role (triggers don't care about RLS). The cascades
-- stay as they are, so a deliberate delete still cleans up properly.
--
-- To really delete a student (e.g. a test row or a parent's data-removal
-- request), do it in ONE transaction that first sets the escape flag:
--   BEGIN;
--   SET LOCAL app.allow_student_delete = 'on';
--   DELETE FROM students WHERE id = '...';
--   COMMIT;
--
-- Idempotent: safe to run more than once.

CREATE OR REPLACE FUNCTION public.guard_student_delete()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = ''
AS $$
BEGIN
  IF coalesce(current_setting('app.allow_student_delete', true), '') <> 'on' THEN
    RAISE EXCEPTION 'Deleting students is blocked: it also deletes their fees, attendance and progress. Set the status to Completed or Left Uncompleted instead. (To really delete, use SET LOCAL app.allow_student_delete = ''on'' in the same transaction.)';
  END IF;
  RETURN CASE WHEN TG_LEVEL = 'ROW' THEN OLD ELSE NULL END;
END;
$$;

REVOKE ALL ON FUNCTION public.guard_student_delete() FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS students_guard_delete ON public.students;
CREATE TRIGGER students_guard_delete
  BEFORE DELETE ON public.students
  FOR EACH ROW EXECUTE FUNCTION public.guard_student_delete();

DROP TRIGGER IF EXISTS students_guard_truncate ON public.students;
CREATE TRIGGER students_guard_truncate
  BEFORE TRUNCATE ON public.students
  FOR EACH STATEMENT EXECUTE FUNCTION public.guard_student_delete();

-- Record that this script ran (see okf/database/migration-pipeline.md).
INSERT INTO supabase_migrations.schema_migrations (version, name)
SELECT '20261221000003', 'guard_student_delete'
WHERE NOT EXISTS (SELECT 1 FROM supabase_migrations.schema_migrations WHERE version = '20261221000003');
