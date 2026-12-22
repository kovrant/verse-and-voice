-- 2026-12-21 security audit, item 3: lock the history-attachments bucket.
--
-- Before: the INSERT / UPDATE / DELETE policies read
--   bucket_id = 'history-attachments' AND (is_teacher() OR true)
-- and "OR true" made them true for ANY signed-in account (every student), so a
-- student could upload, overwrite or delete Islamic History covers/documents.
-- The bucket also had no allowed_mime_types, so any file type (HTML, SVG, .exe)
-- could be hosted on our public storage URL.
--
-- After: only the teacher can write; anyone can still read (the bucket is public
-- because history covers are shown to students). Uploads are limited to what the
-- teacher History page actually accepts: images, PDF and Word documents. No SVG
-- (it can carry script). Existing files are not touched: the type list is only
-- checked on new uploads.
--
-- Idempotent: safe to run more than once.

UPDATE storage.buckets
SET allowed_mime_types = ARRAY[
      'image/png', 'image/jpeg', 'image/gif', 'image/webp',
      'image/heic', 'image/heif', 'image/bmp',
      'application/pdf',
      'application/msword',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
    ],
    file_size_limit = 20971520 -- 20 MB, unchanged
WHERE id = 'history-attachments';

DROP POLICY IF EXISTS "Teacher upload on history-attachments" ON storage.objects;
CREATE POLICY "Teacher upload on history-attachments"
  ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'history-attachments' AND public.is_teacher());

DROP POLICY IF EXISTS "Teacher update on history-attachments" ON storage.objects;
CREATE POLICY "Teacher update on history-attachments"
  ON storage.objects FOR UPDATE TO authenticated
  USING (bucket_id = 'history-attachments' AND public.is_teacher())
  WITH CHECK (bucket_id = 'history-attachments' AND public.is_teacher());

DROP POLICY IF EXISTS "Teacher delete on history-attachments" ON storage.objects;
CREATE POLICY "Teacher delete on history-attachments"
  ON storage.objects FOR DELETE TO authenticated
  USING (bucket_id = 'history-attachments' AND public.is_teacher());

-- Old open policy names from setup_storage.sql, in case they were ever created.
DROP POLICY IF EXISTS "Allow upload history-attachments" ON storage.objects;
DROP POLICY IF EXISTS "Allow update history-attachments" ON storage.objects;
DROP POLICY IF EXISTS "Allow delete history-attachments" ON storage.objects;
DROP POLICY IF EXISTS "Allow upload media" ON storage.objects;
DROP POLICY IF EXISTS "Allow update media" ON storage.objects;
DROP POLICY IF EXISTS "Allow delete media" ON storage.objects;

-- Record that this script ran (see okf/database/migration-pipeline.md).
INSERT INTO supabase_migrations.schema_migrations (version, name)
SELECT '20261221000002', 'lock_history_attachments'
WHERE NOT EXISTS (SELECT 1 FROM supabase_migrations.schema_migrations WHERE version = '20261221000002');
