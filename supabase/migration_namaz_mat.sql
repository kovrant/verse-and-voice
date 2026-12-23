-- Prayer mat: which namaz parts a child has woven, and in which colours.
-- One row per child. A child reads and writes only their own row.
-- Run after migration_security_hardening.sql. Idempotent.
-- Run it once the site with public/namaz/*.jpg is live, or the new pictures will be missing.
-- Rollback: DROP TABLE public.student_namaz_mat; the old pictures are still in the
-- memorization-images bucket under namaz/<step id>-*.png.

CREATE TABLE IF NOT EXISTS public.student_namaz_mat (
  student_id uuid PRIMARY KEY REFERENCES public.students (id) ON DELETE CASCADE,
  palette text NOT NULL DEFAULT 'forest' CHECK (palette IN ('forest', 'ocean', 'rose', 'plum')),
  woven uuid[] NOT NULL DEFAULT '{}' CHECK (cardinality(woven) <= 100)
);

ALTER TABLE public.student_namaz_mat ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON public.student_namaz_mat FROM anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.student_namaz_mat TO authenticated;

DROP POLICY IF EXISTS "Teacher full access on student_namaz_mat" ON public.student_namaz_mat;
CREATE POLICY "Teacher full access on student_namaz_mat" ON public.student_namaz_mat
  FOR ALL TO authenticated USING (is_teacher()) WITH CHECK (is_teacher());

DROP POLICY IF EXISTS "Student read own namaz mat" ON public.student_namaz_mat;
CREATE POLICY "Student read own namaz mat" ON public.student_namaz_mat
  FOR SELECT TO authenticated USING (student_id = my_student_id());

DROP POLICY IF EXISTS "Student insert own namaz mat" ON public.student_namaz_mat;
CREATE POLICY "Student insert own namaz mat" ON public.student_namaz_mat
  FOR INSERT TO authenticated WITH CHECK (student_id = my_student_id());

DROP POLICY IF EXISTS "Student update own namaz mat" ON public.student_namaz_mat;
CREATE POLICY "Student update own namaz mat" ON public.student_namaz_mat
  FOR UPDATE TO authenticated
  USING (student_id = my_student_id()) WITH CHECK (student_id = my_student_id());

-- One matching set of position pictures. A teacher can still upload another on /teacher/namaz.
UPDATE public.namaz_steps AS s
SET image_url = '/namaz/' || p.file || '.jpg'
FROM (VALUES
  ('Takbir', 'takbir'),
  ('Qiyam', 'qiyam'),
  ('Ruku', 'ruku'),
  ('Qawmah', 'qawmah'),
  ('Sujood', 'sujood'),
  ('Jalsa', 'jalsa'),
  ('Second Sujood', 'sujood'),
  ('Tashahhud', 'tashahhud'),
  ('Salam', 'salam')
) AS p (title, file)
WHERE s.title = p.title;
