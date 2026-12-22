-- 2026-12-22 schema audit, item 7: class times follow the student's clock changes.
--
-- class_time is Pakistan wall time ("9:00 PM PKT") and Pakistan never changes
-- its clocks, but the UK, USA, Canada and Australia do. A 5 PM class in London
-- is 9 PM PKT in summer and 10 PM in winter, so class_time went an hour wrong
-- twice a year until someone edited every student by hand.
--
-- class_time stays as it is (every page reads it, the teacher still types PKT).
-- class_time_local remembers the hour on the student's own clock, filled in by
-- a trigger whenever class_time or country is saved. A daily job then rewrites
-- class_time from it, which only changes anything the day after a clock change.
-- Countries without clock changes (Pakistan, Gulf, Other) have NULL and never move.
--
-- ponytail: one zone per country. Good enough because only the DATE of the clock
-- change matters, not the exact zone; wrong only for places with no DST (Arizona,
-- Hawaii, Saskatchewan, Queensland...). Upgrade: a students.time_zone column.
--
-- Changes no class_time by itself. Needs pg_cron (already on). Idempotent.

BEGIN;

ALTER TABLE public.students ADD COLUMN IF NOT EXISTS class_time_local time;
COMMENT ON COLUMN public.students.class_time_local IS
  'Class time on the student''s own clock. Set by trigger from class_time; NULL where clocks never change. Do not edit: edit class_time.';

-- How far the student's clock is from Pakistan's right now (UK winter: -5h).
CREATE OR REPLACE FUNCTION public.pkt_to_student_shift(p_country text)
RETURNS interval
LANGUAGE sql STABLE
SET search_path = ''
AS $$
  SELECT (now() AT TIME ZONE z) - (now() AT TIME ZONE 'Asia/Karachi')
  FROM (SELECT CASE p_country
    WHEN 'United Kingdom' THEN 'Europe/London'
    WHEN 'United States'  THEN 'America/New_York'
    WHEN 'Canada'         THEN 'America/Toronto'
    WHEN 'Australia'      THEN 'Australia/Sydney'
  END AS z) t
$$;

CREATE OR REPLACE FUNCTION public.set_class_time_local()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = ''
AS $$
BEGIN
  IF TG_OP = 'UPDATE'
     AND NEW.class_time IS NOT DISTINCT FROM OLD.class_time
     AND NEW.country IS NOT DISTINCT FROM OLD.country THEN
    RETURN NEW;
  END IF;
  NEW.class_time_local := CASE
    WHEN NEW.class_time ~* '^\s*(0?[1-9]|1[0-2]):[0-5]\d\s*[AP]M'
    THEN substring(NEW.class_time from '(?i)\d{1,2}:\d{2}\s*[AP]M')::time
         + public.pkt_to_student_shift(NEW.country)
  END;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS students_set_class_time_local ON public.students;
CREATE TRIGGER students_set_class_time_local
  BEFORE INSERT OR UPDATE OF class_time, country ON public.students
  FOR EACH ROW EXECUTE FUNCTION public.set_class_time_local();

-- Rewrites class_time for students whose clocks have changed. Returns how many.
CREATE OR REPLACE FUNCTION public.refresh_class_times()
RETURNS integer
LANGUAGE plpgsql
SET search_path = ''
AS $$
DECLARE n integer;
BEGIN
  UPDATE public.students s
  SET class_time = t.pkt
  FROM (
    SELECT id, to_char(date '2000-01-01'
                       + (class_time_local - public.pkt_to_student_shift(country)),
                       'FMHH12:MI AM') || ' PKT' AS pkt
    FROM public.students
    WHERE class_time_local IS NOT NULL
  ) t
  WHERE t.id = s.id AND t.pkt IS NOT NULL AND s.class_time IS DISTINCT FROM t.pkt;
  GET DIAGNOSTICS n = ROW_COUNT;
  RETURN n;
END;
$$;

-- The trigger runs as the signed-in teacher, so they need the shift helper.
REVOKE ALL ON FUNCTION public.pkt_to_student_shift(text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.pkt_to_student_shift(text) TO authenticated, service_role;
REVOKE ALL ON FUNCTION public.set_class_time_local() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.refresh_class_times() FROM PUBLIC, anon, authenticated;

-- Remember today's class times as the students' local times.
UPDATE public.students
SET class_time_local = substring(class_time from '(?i)\d{1,2}:\d{2}\s*[AP]M')::time
                       + public.pkt_to_student_shift(country)
WHERE class_time_local IS NULL
  AND class_time ~* '^\s*(0?[1-9]|1[0-2]):[0-5]\d\s*[AP]M';

-- Daily at 08:10 UTC (1:10 PM PKT), after the UK and US have changed clocks.
-- cron.schedule replaces a job of the same name.
SELECT cron.schedule('refresh-class-times', '10 8 * * *',
                     $$ SELECT public.refresh_class_times() $$);

-- Record that this script ran (see okf/database/migration-pipeline.md).
INSERT INTO supabase_migrations.schema_migrations (version, name)
SELECT '20261222000002', 'class_time_dst'
WHERE NOT EXISTS (SELECT 1 FROM supabase_migrations.schema_migrations WHERE version = '20261222000002');

COMMIT;
