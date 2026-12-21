-- Setup: Create storage buckets
-- Run this in Supabase SQL Editor ONCE
-- Writes are teacher-only (2026-12-21 audit); reads stay public.

-- Single unified media bucket (public for viewing)
INSERT INTO storage.buckets (id, name, public)
VALUES ('media', 'media', true)
ON CONFLICT DO NOTHING;

DROP POLICY IF EXISTS "Public read media" ON storage.objects;
DROP POLICY IF EXISTS "Allow upload media" ON storage.objects;
DROP POLICY IF EXISTS "Allow update media" ON storage.objects;
DROP POLICY IF EXISTS "Allow delete media" ON storage.objects;

CREATE POLICY "Public read media"
ON storage.objects FOR SELECT
USING (bucket_id = 'media');

CREATE POLICY "Allow upload media"
ON storage.objects FOR INSERT
WITH CHECK (bucket_id = 'media' AND public.is_teacher());

CREATE POLICY "Allow update media"
ON storage.objects FOR UPDATE
USING (bucket_id = 'media' AND public.is_teacher());

CREATE POLICY "Allow delete media"
ON storage.objects FOR DELETE
USING (bucket_id = 'media' AND public.is_teacher());

-- Keep old bucket for backward compatibility
INSERT INTO storage.buckets (id, name, public)
VALUES ('memorization-images', 'memorization-images', true)
ON CONFLICT DO NOTHING;

-- Islamic history attachments bucket (with covers/ and documents/ subfolders)
INSERT INTO storage.buckets (id, name, public, file_size_limit)
VALUES ('history-attachments', 'history-attachments', true, 20971520)
ON CONFLICT (id) DO UPDATE SET
  public = true,
  file_size_limit = 20971520;

DROP POLICY IF EXISTS "Public read history-attachments" ON storage.objects;
CREATE POLICY "Public read history-attachments"
ON storage.objects FOR SELECT
USING (bucket_id = 'history-attachments');

DROP POLICY IF EXISTS "Allow upload history-attachments" ON storage.objects;
CREATE POLICY "Allow upload history-attachments"
ON storage.objects FOR INSERT
WITH CHECK (bucket_id = 'history-attachments' AND public.is_teacher());

DROP POLICY IF EXISTS "Allow update history-attachments" ON storage.objects;
CREATE POLICY "Allow update history-attachments"
ON storage.objects FOR UPDATE
USING (bucket_id = 'history-attachments' AND public.is_teacher());

DROP POLICY IF EXISTS "Allow delete history-attachments" ON storage.objects;
CREATE POLICY "Allow delete history-attachments"
ON storage.objects FOR DELETE
USING (bucket_id = 'history-attachments' AND public.is_teacher());

