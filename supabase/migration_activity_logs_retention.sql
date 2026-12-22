-- 2026-12-22 schema audit, item 12: keep 15 days of student activity logs.
--
-- PERMANENT: deletes activity_logs rows saved more than 15 days ago, now and
-- then every day at 03:20 UTC (8:20 AM Pakistan). They cannot be brought back.
-- Touches no other table: only the Activity tab on a student's page reads these.
--
-- Goes by created_at (server clock), not occurred_at (the child's device clock),
-- so a device with a wrong date can't get fresh rows deleted.
-- Needs pg_cron (already on). Idempotent.
--
-- To stop the daily clean-up:  SELECT cron.unschedule('purge-old-activity-logs');

BEGIN;
SET LOCAL lock_timeout = '5s';

DELETE FROM public.activity_logs WHERE created_at < now() - interval '15 days';

-- cron.schedule replaces a job of the same name.
SELECT cron.schedule('purge-old-activity-logs', '20 3 * * *',
  $$ DELETE FROM public.activity_logs WHERE created_at < now() - interval '15 days' $$);

-- Record that this script ran (see okf/database/migration-pipeline.md).
INSERT INTO supabase_migrations.schema_migrations (version, name)
SELECT '20261222000006', 'activity_logs_retention'
WHERE NOT EXISTS (SELECT 1 FROM supabase_migrations.schema_migrations WHERE version = '20261222000006');

COMMIT;
