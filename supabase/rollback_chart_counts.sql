-- Undo migration_chart_counts.sql. This deletes the counts for good.
-- The website keeps working: charts still print and save, nothing is counted.
BEGIN;
DROP FUNCTION IF EXISTS public.chart_count_totals();
DROP FUNCTION IF EXISTS public.add_chart_count(text, text);
DROP TABLE IF EXISTS public.chart_counts;
DELETE FROM supabase_migrations.schema_migrations WHERE name = 'chart_counts';
COMMIT;
