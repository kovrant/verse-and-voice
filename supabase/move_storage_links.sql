-- Data-only, NOT a migration. Run only if the uploaded files move to a new
-- address (new Supabase project or region, Cloudflare R2, ...).
--
-- Every file link is stored as a full public URL. That is deliberate: pages use
-- it as is, and moving is this one script. Copy the files first, keeping the same
-- bucket names and paths, and check one opens at the new address.
--
-- Fill in new_base, run, read the notices. To undo, swap the two addresses.
-- activity_logs.href is left alone: it is history, nothing opens it.

DO $$
DECLARE
  old_base constant text := 'https://xuqjrwusdvgbryjzkaqg.supabase.co/storage/v1/object/public/';
  new_base constant text := 'https://CHANGE-ME/';
  target text[];
  n integer;
BEGIN
  IF new_base LIKE '%CHANGE-ME%' OR new_base !~ '^https://.+/$' OR old_base !~ '^https://.+/$' THEN
    RAISE EXCEPTION 'Set new_base first: it must start with https:// and end with /';
  END IF;

  FOREACH target SLICE 1 IN ARRAY ARRAY[
    ['media_library',           'file_url'],
    ['memorization_catalog',    'image_url'],
    ['memorization_chunks',     'image_url'],
    ['namaz_steps',             'image_url'],
    ['namaz_step_parts',        'image_url'],
    ['namaz_step_parts',        'audio_url'],
    ['islamic_history',         'cover_image_url'],
    ['islamic_history',         'file_url'],
    ['achievement_definitions', 'image_url'],
    ['qaida_audio',             'audio_url']
  ] LOOP
    EXECUTE format(
      'UPDATE public.%1$I SET %2$I = $2 || substr(%2$I, length($1) + 1) WHERE starts_with(%2$I, $1)',
      target[1], target[2]) USING old_base, new_base;
    GET DIAGNOSTICS n = ROW_COUNT;
    RAISE NOTICE '%.%: % links moved', target[1], target[2], n;
  END LOOP;
END $$;
