-- Ramadan chart counter: how often parents print, save or share a chart.
--
-- One row per day (Pakistan date), button and design, holding only a number.
-- No names, goals, IP addresses or anything else about the visitor.
--
-- Who can do what:
--   visitors, students : nothing
--   teacher            : read the totals
--   website server     : add 1, through add_chart_count() only
--
-- New table and functions only; nothing existing changes. Idempotent.
-- Undo with rollback_chart_counts.sql (deletes the counts).
--
-- ponytail: a row stops at 2000 a day, so faked taps can't run away with the
-- numbers. Add real rate limiting if someone ever bothers.

BEGIN;

CREATE TABLE IF NOT EXISTS public.chart_counts (
  day    date    NOT NULL,
  action text    NOT NULL CHECK (action IN ('printed', 'saved', 'shared')),
  design text    NOT NULL CHECK (char_length(design) BETWEEN 1 AND 40),
  count  integer NOT NULL DEFAULT 1 CHECK (count > 0),
  PRIMARY KEY (day, action, design)
);

ALTER TABLE public.chart_counts ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.chart_counts FROM PUBLIC, anon, authenticated;
GRANT SELECT ON public.chart_counts TO authenticated;
GRANT SELECT, INSERT, UPDATE ON public.chart_counts TO service_role;

DROP POLICY IF EXISTS "Teacher reads chart_counts" ON public.chart_counts;
CREATE POLICY "Teacher reads chart_counts"
  ON public.chart_counts FOR SELECT TO authenticated
  USING (is_teacher());

-- Add 1 to today's number. Only the website server may call it.
CREATE OR REPLACE FUNCTION public.add_chart_count(p_action text, p_design text)
RETURNS void
LANGUAGE sql
SET search_path TO ''
AS $$
  INSERT INTO public.chart_counts AS c (day, action, design)
  VALUES ((now() AT TIME ZONE 'Asia/Karachi')::date, p_action, p_design)
  ON CONFLICT (day, action, design)
  DO UPDATE SET count = c.count + 1 WHERE c.count < 2000;
$$;
REVOKE ALL ON FUNCTION public.add_chart_count(text, text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.add_chart_count(text, text) TO service_role;

-- Totals for the dashboard. Runs as the caller, so the policy above still
-- applies: a student gets no rows.
CREATE OR REPLACE FUNCTION public.chart_count_totals()
RETURNS TABLE (action text, design text, today bigint, week bigint, total bigint)
LANGUAGE sql STABLE
SET search_path TO ''
AS $$
  SELECT c.action, c.design,
         COALESCE(sum(c.count) FILTER (WHERE c.day = t.d), 0),
         COALESCE(sum(c.count) FILTER (WHERE c.day > t.d - 7), 0),
         sum(c.count)
  FROM public.chart_counts c,
       (SELECT (now() AT TIME ZONE 'Asia/Karachi')::date AS d) t
  GROUP BY c.action, c.design;
$$;
REVOKE ALL ON FUNCTION public.chart_count_totals() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.chart_count_totals() TO authenticated;

-- Record that this ran.
INSERT INTO supabase_migrations.schema_migrations (version, name)
SELECT '20261227160000', 'chart_counts'
WHERE NOT EXISTS (
  SELECT 1 FROM supabase_migrations.schema_migrations WHERE name = 'chart_counts'
);

COMMIT;
