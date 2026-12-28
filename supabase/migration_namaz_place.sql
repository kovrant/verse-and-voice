-- Where each child is inside a namaz lesson, so it opens there next time and
-- the teacher can see it, move it, or keep the child on one line.
-- Run after migration_namaz_mat.sql and BEFORE the site that uses it goes live
-- (the old site ignores the new columns). Idempotent. Keeps every saved mat.
-- Rollback (only after the old site is back):
--   ALTER PUBLICATION supabase_realtime DROP TABLE public.student_namaz_mat;
--   ALTER TABLE public.student_namaz_mat DROP COLUMN place, DROP COLUMN held,
--     DROP COLUMN known, DROP COLUMN practised_at;

ALTER TABLE public.student_namaz_mat
  -- { key: part id, by: 'child' | 'teacher', at, spots: { part id: { stage, line } } }
  ADD COLUMN IF NOT EXISTS place jsonb,
  -- { key, stage, line }: Namaz opens here every time until the teacher lets go.
  ADD COLUMN IF NOT EXISTS held jsonb,
  -- { part id: [line, ...] }: lines the teacher heard and marked as known.
  ADD COLUMN IF NOT EXISTS known jsonb NOT NULL DEFAULT '{}',
  -- Last time the child themself moved in a lesson.
  ADD COLUMN IF NOT EXISTS practised_at timestamptz;

-- Live updates both ways. Realtime checks the same row rules (RLS) as a read.
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_publication_tables
    WHERE pubname = 'supabase_realtime' AND schemaname = 'public'
      AND tablename = 'student_namaz_mat'
  ) THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.student_namaz_mat;
  END IF;
END $$;

-- Should say: 4 columns, live = true.
SELECT
  (SELECT count(*) FROM information_schema.columns
   WHERE table_schema = 'public' AND table_name = 'student_namaz_mat'
     AND column_name IN ('place', 'held', 'known', 'practised_at')) AS columns,
  EXISTS (SELECT 1 FROM pg_publication_tables
          WHERE pubname = 'supabase_realtime' AND tablename = 'student_namaz_mat') AS live;
