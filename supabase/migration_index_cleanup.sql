-- 2026-12-22 schema audit, item 11: indexes.
--
-- Adds the one that was missing live (it is in migration_class_sessions.sql):
-- a student's classes, newest first. Drops 17 whose columns are the first columns
-- of another index on the same table, which answers the same lookups.
--
-- Indexes hold no data of their own: nothing is lost and no rule changes. Each
-- one is dropped only if its replacement is really there; otherwise the script
-- stops and changes nothing. Gives up after 5 seconds if a table is busy.
-- Idempotent.
--
-- ponytail: indexes that are merely unused (hadiths, quizzes, ai_usage_logs) and
-- foreign keys without one are left alone: tiny tables, parents rarely deleted.

BEGIN;
SET LOCAL lock_timeout = '5s';

CREATE INDEX IF NOT EXISTS idx_class_sessions_student_started
  ON public.class_sessions (student_id, started_at DESC);

DO $$
DECLARE
  idx text;
  replacement text;
BEGIN
  FOREACH idx IN ARRAY ARRAY[
    'idx_class_sessions_student',
    'idx_fee_payments_student_id',
    'idx_hadith_assignments_hadith',
    'idx_media_type',
    'idx_quiz_assignments_quiz',
    'idx_quran_rounds_student',
    'idx_quran_rounds_student_type',
    'idx_spd_student',
    'idx_spd_student_para',
    'idx_spp_student',
    'idx_student_achievements_student',
    'idx_student_certificates_student',
    'idx_student_hadith_progress_student',
    'idx_student_mem_chunks_student',
    'idx_student_mem_student',
    'idx_student_qaida_progress_student',
    'idx_student_story_progress_student'
  ] LOOP
    CONTINUE WHEN to_regclass('public.' || idx) IS NULL;

    -- Same table, whole table, usable, and starting with the same columns.
    SELECT r.indexrelid::regclass::text INTO replacement
    FROM pg_index i
    JOIN pg_index r ON r.indrelid = i.indrelid AND r.indexrelid <> i.indexrelid
    WHERE i.indexrelid = to_regclass('public.' || idx)
      AND r.indisvalid AND r.indpred IS NULL AND r.indexprs IS NULL
      AND r.indkey::text LIKE i.indkey::text || ' %'
    LIMIT 1;

    IF replacement IS NULL THEN
      RAISE EXCEPTION 'Stopped, nothing changed: % has no replacement index.', idx;
    END IF;
    EXECUTE format('DROP INDEX public.%I', idx);
    RAISE NOTICE 'dropped %, covered by %', idx, replacement;
  END LOOP;
END $$;

-- Record that this script ran (see okf/database/migration-pipeline.md).
INSERT INTO supabase_migrations.schema_migrations (version, name)
SELECT '20261222000005', 'index_cleanup'
WHERE NOT EXISTS (SELECT 1 FROM supabase_migrations.schema_migrations WHERE version = '20261222000005');

COMMIT;
