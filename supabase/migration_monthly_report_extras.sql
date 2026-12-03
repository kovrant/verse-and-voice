-- Monthly report extras: what the teacher adds to a student's monthly parent
-- report by hand, one row per student per report month. See
-- okf/domain/monthly-parent-report.md. Idempotent.
--
-- extra_revisions  items revised in class that weren't ticked in the live
--                  class (shown after the recorded ones under "Revised in class")
--
-- UNIQUE (student_id, year, month) already provides the lookup index.

CREATE TABLE IF NOT EXISTS public.monthly_report_extras (
  id               uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id       uuid NOT NULL REFERENCES public.students(id) ON DELETE CASCADE,
  year             int  NOT NULL CHECK (year BETWEEN 2020 AND 2100),
  month            int  NOT NULL CHECK (month BETWEEN 1 AND 12),
  extra_revisions  text[] NOT NULL DEFAULT '{}',
  created_at       timestamptz DEFAULT now(),
  updated_at       timestamptz DEFAULT now(),
  CONSTRAINT monthly_report_extras_student_month_key UNIQUE (student_id, year, month)
);

ALTER TABLE public.monthly_report_extras ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Teacher full access on monthly_report_extras" ON public.monthly_report_extras;
CREATE POLICY "Teacher full access on monthly_report_extras"
  ON public.monthly_report_extras
  FOR ALL
  TO authenticated
  USING (is_teacher())
  WITH CHECK (is_teacher());
