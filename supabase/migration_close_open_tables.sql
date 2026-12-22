-- ─────────────────────────────────────────────────────────────────────────────
-- Close the last eight world-open tables (security audit of 2026-12-21)
--
-- Each table below still had an "Allow all" policy granted to `public` with
-- USING (true) / WITH CHECK (true). `public` includes `anon`, and the anon key
-- ships in the browser bundle, so anyone on the internet — not logged in —
-- could read, change or delete every row (checked live: 14 students and 738
-- fee rows readable with only the publishable key).
--
-- Permissive policies are OR'd, so the open policy cancelled the correct
-- teacher/student policies next to it. For six tables dropping it is the whole
-- fix. session_mistakes and student_story_progress had ONLY open policies, so
-- they get the standard teacher + own-student pair first.
--
-- Safe for the app (code checked on main): students only READ these tables;
-- every write comes from teacher pages (is_teacher()) or server routes using
-- the service role (/api/history/progress writes student_story_progress).
-- The public website and login pages don't query them.
--
-- Policy names are the LIVE names from pg_policies. Idempotent: safe to re-run.
-- ─────────────────────────────────────────────────────────────────────────────

-- 1. Standard policies for the two tables that had none besides the open ones.
DROP POLICY IF EXISTS "Teacher full access on session_mistakes" ON public.session_mistakes;
CREATE POLICY "Teacher full access on session_mistakes"
  ON public.session_mistakes FOR ALL TO authenticated
  USING (is_teacher()) WITH CHECK (is_teacher());

DROP POLICY IF EXISTS "Student read own session_mistakes" ON public.session_mistakes;
CREATE POLICY "Student read own session_mistakes"
  ON public.session_mistakes FOR SELECT TO authenticated
  USING (student_id = my_student_id());

DROP POLICY IF EXISTS "Teacher full access on student_story_progress" ON public.student_story_progress;
CREATE POLICY "Teacher full access on student_story_progress"
  ON public.student_story_progress FOR ALL TO authenticated
  USING (is_teacher()) WITH CHECK (is_teacher());

DROP POLICY IF EXISTS "Student read own student_story_progress" ON public.student_story_progress;
CREATE POLICY "Student read own student_story_progress"
  ON public.student_story_progress FOR SELECT TO authenticated
  USING (student_id = my_student_id());

-- 2. Drop the open policies.
DROP POLICY IF EXISTS "Allow all on students"             ON public.students;
DROP POLICY IF EXISTS "Allow all on fee_payments"         ON public.fee_payments;
DROP POLICY IF EXISTS "Allow all on quran_rounds"         ON public.quran_rounds;
DROP POLICY IF EXISTS "Allow all on student_memorization" ON public.student_memorization;
DROP POLICY IF EXISTS "Allow all on memorization_catalog" ON public.memorization_catalog;
DROP POLICY IF EXISTS "Allow all on media_library"        ON public.media_library;
DROP POLICY IF EXISTS "Allow all on session_mistakes"     ON public.session_mistakes;
DROP POLICY IF EXISTS "student_story_progress_select"     ON public.student_story_progress;
DROP POLICY IF EXISTS "student_story_progress_upsert"     ON public.student_story_progress;

-- Verify (expect zero rows):
--   select tablename, policyname from pg_policies
--   where schemaname = 'public' and 'public' = any(roles);

-- Record that this script ran (see okf/database/migration-pipeline.md).
INSERT INTO supabase_migrations.schema_migrations (version, name)
SELECT '20261221000001', 'close_open_tables'
WHERE NOT EXISTS (SELECT 1 FROM supabase_migrations.schema_migrations WHERE version = '20261221000001');
