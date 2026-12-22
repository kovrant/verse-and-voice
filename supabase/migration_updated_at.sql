-- 2026-12-22 schema audit, item 10: reliable "created" and "last changed" times.
--
-- 1. students, quran_rounds, fee_payments and student_memorization get updated_at:
--    NULL = not changed since 2026-12-22, when tracking began.
-- 2. One trigger keeps updated_at right on every table that has it. Before, seven
--    tables had the column but only islamic_history set it by itself.
-- 3. created_at (and the older updated_at columns) can no longer be empty. None are.
--
-- Changes no existing value. Idempotent. Gives up after 5 seconds, changing
-- nothing, if a table is busy: just run it again.

BEGIN;
SET LOCAL lock_timeout = '5s';

ALTER TABLE public.students             ADD COLUMN IF NOT EXISTS updated_at timestamptz;
ALTER TABLE public.quran_rounds         ADD COLUMN IF NOT EXISTS updated_at timestamptz;
ALTER TABLE public.fee_payments         ADD COLUMN IF NOT EXISTS updated_at timestamptz;
ALTER TABLE public.student_memorization ADD COLUMN IF NOT EXISTS updated_at timestamptz;

-- Trigger arguments = columns that don't count as a change.
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = ''
AS $$
DECLARE ignored text[] := array_append(TG_ARGV, 'updated_at');
BEGIN
  IF to_jsonb(NEW) - ignored IS DISTINCT FROM to_jsonb(OLD) - ignored THEN
    NEW.updated_at := now();
  END IF;
  RETURN NEW;
END;
$$;
REVOKE ALL ON FUNCTION public.set_updated_at() FROM PUBLIC, anon, authenticated;

-- Triggers run in name order; zz_ goes last, after the ones that fill in values.
DO $$
DECLARE t text;
BEGIN
  FOREACH t IN ARRAY ARRAY[
    'students', 'quran_rounds', 'fee_payments', 'student_memorization',
    'class_attendance', 'hadiths', 'islamic_history', 'monthly_report_extras',
    'quizzes', 'student_hadith_progress', 'student_para_progress'
  ] LOOP
    EXECUTE format('DROP TRIGGER IF EXISTS zz_set_updated_at ON public.%I', t);
    EXECUTE format(
      'CREATE TRIGGER zz_set_updated_at BEFORE UPDATE ON public.%I
         FOR EACH ROW EXECUTE FUNCTION public.set_updated_at(%s)',
      t,
      -- A child opening the portal saves their device; that is not an edit.
      CASE WHEN t = 'students' THEN '''last_device'', ''last_device_at''' ELSE '' END);
  END LOOP;
END $$;

DROP TRIGGER IF EXISTS islamic_history_set_updated_at ON public.islamic_history;
DROP FUNCTION IF EXISTS public.set_islamic_history_updated_at();

DO $$
DECLARE c record;
BEGIN
  FOR c IN
    SELECT table_name, column_name FROM information_schema.columns
    JOIN information_schema.tables USING (table_schema, table_name)
    WHERE table_schema = 'public' AND table_type = 'BASE TABLE' AND is_nullable = 'YES'
      AND column_name IN ('created_at', 'updated_at') AND column_default = 'now()'
  LOOP
    EXECUTE format('ALTER TABLE public.%I ALTER COLUMN %I SET NOT NULL', c.table_name, c.column_name);
  END LOOP;
END $$;

-- Record that this script ran (see okf/database/migration-pipeline.md).
INSERT INTO supabase_migrations.schema_migrations (version, name)
SELECT '20261222000004', 'updated_at'
WHERE NOT EXISTS (SELECT 1 FROM supabase_migrations.schema_migrations WHERE version = '20261222000004');

COMMIT;
