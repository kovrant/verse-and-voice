-- Namaz Arabic in the spelling of the mushaf our students read (the Para PDFs).
-- Text only: word counts, transliteration and timings are unchanged. Idempotent.
-- Rollback: the old spelling of both surahs is in migration_namaz_arabic.sql.

-- 1. Al-Fatiha (Para 1, p. 2) and Al-Ikhlas (Para 30, p. 20), word for word.
--    The small pause letters above the line are left out.
UPDATE public.namaz_step_parts SET arabic_text = 'بِسْمِ اللّٰهِ الرَّحْمٰنِ الرَّحِيْمِ ۝ اَلْحَمْدُ لِلّٰهِ رَبِّ الْعٰلَمِيْنَ ۝ الرَّحْمٰنِ الرَّحِيْمِ ۝ مٰلِكِ يَوْمِ الدِّيْنِ ۝ اِيَّاكَ نَعْبُدُ وَاِيَّاكَ نَسْتَعِيْنُ ۝ اِهْدِنَا الصِّرَاطَ الْمُسْتَقِيْمَ ۝ صِرَاطَ الَّذِيْنَ اَنْعَمْتَ عَلَيْهِمْ غَيْرِ الْمَغْضُوْبِ عَلَيْهِمْ وَلَا الضَّآلِّيْنَ ۝'
WHERE title = 'Al-Fatiha';
UPDATE public.namaz_step_parts SET arabic_text = 'قُلْ هُوَ اللّٰهُ اَحَدٌ ۝ اَللّٰهُ الصَّمَدُ ۝ لَمْ يَلِدْ وَلَمْ يُوْلَدْ ۝ وَلَمْ يَكُنْ لَّهٗ كُفُوًا اَحَدٌ ۝'
WHERE title = 'Al-Ikhlas';

-- 2. Everywhere else, "Allah", "lillah", "Allahumma" and "ilaha" take a khari
--    zabar (U+0670), not a plain zabar (U+064E).
UPDATE public.namaz_step_parts
SET arabic_text = regexp_replace(
  regexp_replace(
    arabic_text,
    U&'\0644(\0650?)\0644(?:\064E\0651|\0651\064E)\0647',
    U&'\0644' || '\1' || U&'\0644\0651\0670\0647', 'g'),
  U&'(\0625\0650)\0644\064E\0647',
  '\1' || U&'\0644\0670\0647', 'g')
WHERE arabic_text ~ U&'\0644\0650?\0644(\064E\0651|\0651\064E)\0647|\0625\0650\0644\064E\0647';

SELECT title, arabic_text FROM public.namaz_step_parts WHERE arabic_text LIKE U&'%\0670\0647%';
