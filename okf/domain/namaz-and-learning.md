---
type: domain-concept
title: "Namaz and Supplementary Islamic Learning"
description: "Open, unassigned step-by-step Namaz guide: steps, parts, Arabic and the student viewer. No badges or certificates."
status: stable
verified: true
sources:
  - "src/lib/namaz.ts"
  - "src/lib/namaz.test.ts"
  - "supabase/migration_namaz_steps.sql"
  - "supabase/migration_namaz_arabic.sql"
  - "supabase/migration_namaz_translation.sql"
  - "supabase/migration_namaz_open_access.sql"
  - "src/app/student/namaz/page.tsx"
  - "src/components/namaz-teacher.tsx"
  - "src/components/namaz-mat.tsx"
  - "src/components/namaz-lesson.tsx"
  - "src/lib/namaz-mat.ts"
  - "supabase/migration_namaz_mat.sql"
  - "supabase/migration_namaz_place.sql"
  - "src/lib/namaz-place.ts"
  - "src/components/namaz-part-panel.tsx"
  - "src/lib/namaz-progress.ts"
  - "supabase/migration_namaz_remove_badge.sql"
  - "supabase/migration_namaz_guidance.sql"
  - "supabase/migration_namaz_audio.sql"
  - "src/app/namaz/audio/page.tsx"
  - "src/components/namaz-audio-row.tsx"
  - "src/app/student/hadiths/page.tsx"
  - "src/components/hadith-book.tsx"
  - "src/components/hadith-reader.tsx"
  - "src/components/hadith-scene.tsx"
  - "src/app/teacher/hadiths/page.tsx"
  - "src/components/hadith-board.tsx"
tags:
  - domain
  - namaz
  - arabic
---

# Namaz and Supplementary Islamic Learning

The Namaz module teaches children prayer postures, steps (Takbeer, Qiyam, Ruku, Sujood, Tashahhud, Salam), and associated Arabic recitations.

---

## 🕌 Hierarchical Step Architecture

1. **`namaz_steps`:** Core prayer postures with ordered sequence (`order_index`), custom card colors (`NAMAZ_CARD_COLORS`), and posture illustration images.
2. **`namaz_step_parts`:** Sub-phrases or specific recitations within a prayer step (e.g., Sana, Surah Fatiha, Tashahhud, Durood-e-Ibrahim).
   * Stores `arabic_text`: Teacher-editable Arabic text for the child to recite.
   * Stores `translation`: its meaning in English, shown under the Arabic. Seeded for the parts that ship with the app by `migration_namaz_translation.sql`, which only fills empty values.
   * Image: a part's own `image_url` if set, otherwise the step's.
   * Guidance columns (`migration_namaz_guidance.sql`): `action_text` (kid instruction), `word_tr` (transliteration, **one entry per Arabic word**), `repeat_count` ("Say it 3 times"), `audio_url` + `word_timings` (teacher recording), `needs_review` + `review_note` (generated content awaiting approval; see [Namaz Content Review List](namaz-review-list.md)).
   * **Word chips never copy the Arabic.** `wordChips(arabic_text, word_tr)` in `src/lib/namaz.ts` splits the stored Arabic on spaces (an ayah marker `۝` rides on the word before it) and pairs each word with `word_tr[i]`; joining the chips gives back `arabic_text` exactly. If the counts disagree (a teacher edited the Arabic), it returns null and the UI shows plain Arabic.
4. **One continuous journey:** `flattenNamaz(steps, parts)` lists every part of every step in prayer order (a part-less step gets one screen), so Next crosses step boundaries. Deep links use `stepSlug(title)` (`second-sujood`) and a 1-based part: `findStop(stops, "ruku", 1)`.
5. **Open Student Access & Memorization Integration (`migration_namaz_open_access.sql`):**
   * Every student automatically has unlocked access to `/student/namaz` and all `namaz_steps` / `namaz_step_parts` via open authenticated `SELECT` RLS policies.
   * Memorization and revision of individual Namaz parts is managed through the unified **Memorization & Revision** module (`memorization_catalog` with `category = 'Namaz'`), replacing the legacy `student_namaz`, `student_namaz_steps`, and `student_namaz_parts` tables.

### Student page: My Prayer Mat (`/student/namaz`)
* **The mat** (`NamazMatHome` in `namaz-mat.tsx`): a prayer mat with 14 patterns, one woven per part learnt, in one of four colour sets the child picks. The next part pulses. Tapping a pattern, or its button under "Every part", opens that lesson; **nothing is locked**, so a teacher can open any part in class. Artwork is fixed SVG markup in `src/lib/namaz-mat.ts`. **No Arabic and no living things on the mat** (people stand on them), and no points, races or silly sounds.
* **If the number of parts changes**, `partOfPattern()` spreads the 14 patterns over them.
* **A lesson** (`namaz-lesson.tsx`), at `?step=<slug>&part=<1-based>`: See (picture, `action_text` as a checklist, one line per sentence) → Listen (`NamazPartPanel`; called Read until the part has a recording) → Say → Play → Weave. Any stage except Weave can be opened from the bar. Opening from the mat **pushes** one history entry and "My mat" pops it, so browser Back returns to the mat.
* **Say:** a short part is said three times, with some words hidden, then all. A long part goes line by line, twice each. `namazPieces()` decides the lines: each ayah (`۝`) of a surah, otherwise at `،` or before a `LINE_OPENERS` word. It never changes the Arabic.
* **Play:** `sayQuestion`, words in order, `nextQuestion`. Wrong options must never be arguably right: "Allahu Akbar" is never one, Bismillah never stands for a surah, and "Sujood" is not offered when the answer is "Second Sujood".
* **Surah text follows the students' own mushaf** (the Para PDFs in `media_library`), e.g. مٰلِكِ, لَّهٗ, not the common Arabic spelling. Check new surahs against the PDF page.
* **Position pictures** are one matching set in `public/namaz/*.jpg` (same boy on the app's own mat; the first and second sujood share one). **He stands at the back end with the arch in front of him**, never mid-mat, so his forehead reaches the arch in sujood. `namaz_steps.image_url` points to them, so a teacher's upload still replaces one.
* **Saved in `student_namaz_mat`** (`src/lib/namaz-progress.ts`): one row per child (`palette`, `woven` part ids). The browser keeps a copy plus the `unsaved` ids that haven't reached the account; loading adds **only those** to the account's list and sends them. Never join the whole local copy: it would bring back a part the teacher sent back for practice.
* **The place in a lesson is saved too** (`src/lib/namaz-place.ts`, `migration_namaz_place.sql`): part, slide and, in Say, the line, on every move. Namaz opens there next time (the line starts with all its words showing). Each part keeps its own spot, so looking at another part loses nothing. A finished or learnt part is not reopened, unless the teacher put the child there. The words hidden so far and the games' taps are not saved.
* **Columns:** `place` (`{key, by, at, spots}`), `held` (the teacher keeps the child here: every visit opens at it), `known` (lines per part the teacher heard), `practised_at` (the child's own last move).
* **Live both ways:** `watchMat()` listens to `postgres_changes` on the child's row and rereads it on every reconnect; no class channel is involved. **Each screen follows only the other one's moves** (`place.by`), and the child's page follows one teacher move once (`place.at`), or an old move would pull the child back.

### Teacher: who is on which part (`src/components/namaz-teacher.tsx`)
* **`/teacher/namaz`, Students card:** every `Reading` student with parts learnt, their exact place ("Sana · Say · line 1 of 4") and when they last practised, linking to `/teacher/students/<id>?tab=namaz`.
* **Student page, Namaz tab:** the child's own `NamazLesson` (no `onExit`, inside a `data-portal="student"` box for the kids' colours), following the child. Clicking in it only looks around until **Move … here**; the **Move screen with mine** box sends every click. **Keep … on these words** sets `held`; **knows line n** sets `known`. Per part **Mark learnt** / **Practise again** (`setPartWoven`); marking learnt also lets go of a held line in that part.

### Teacher audio and review (`/namaz/audio`)
* Linked from the teacher Namaz page ("Audio & review"). Lists every part in prayer order with its Arabic, word chips and action text; a **Needs review** filter shows only `needs_review` parts, each with its `review_note` and an **Approve** button (clears both).
* **Record** (MediaRecorder; the microphone is only ever requested here, and middleware keeps students out of non-`/student` routes), **Re-record**, **Upload file** (mp3 / m4a / webm) and **Delete**. Clips go to the public `namaz-audio` bucket (`migration_namaz_audio.sql`: teacher-only write via `is_teacher()`, audio MIME types only, 10 MB). A new clip clears `word_timings` and removes the old file. `namazAudioType` / `namazAudioPath` in `src/lib/namaz.ts`.
* **Tap-to-time:** "Time the words" plays the clip; the teacher taps the button (or Space) at the start of each word. The draft is previewed with the real student panel (`NamazPartPanel`) before **Save timings**; **Reset timings** sets them back to null (students then get the even spread). `validWordTimings` guards the saved shape.

* **Images** read best as transparent PNGs, portrait ~3:4, one consistent style per posture. A white or cream background shows as a bright box on the dark theme.

---

## 🚫 No assignment, no awards

Any signed-in student opens `/student/namaz`. Nothing is assigned by the teacher and nothing is awarded. The one thing stored per child is their prayer mat (`student_namaz_mat`), which the child writes by finishing lessons and the teacher can correct.

* The per-student tables (`student_namaz`, `student_namaz_steps`, `student_namaz_parts`) were dropped by `migration_namaz_open_access.sql`; their unlock/revision helpers are gone from `src/lib/namaz.ts`.
* The `namaz_complete` ("Namaz Master") badge and its certificate were removed (`migration_namaz_remove_badge.sql`, 2026-10-07). There is no `namaz` domain on the Trophies page.

---

## Hadiths: the student page

`/student/hadiths` loads the data; `HadithBook` draws it.

* **Top card:** the newest assignment that is not completed; with none, `pickTodaysHadith()` offers a different unlearnt hadith each day, so the page is never empty. Numbers in `NOT_FOR_TODAY` (9, 11, 31: wording being checked) are never offered there; they stay in the list.
* **Topics:** `sceneFor()` maps the 11 stored topics onto 7 drawn scenes (`public/hadith-scenes/*.svg`). `cleanliness` and `purity` share one tile.
* **One hadith:** opens at `?hadith=<number>` (`HadithReader`): Arabic, meaning, Urdu, today's action, word-hiding game, Back / Next through the cards in view. Closing returns to the tapped card.
* **Read-only:** only the teacher marks a hadith memorized. The game saves nothing.
* **Scenes hold no people and nothing small in the sky** (a star can read as a dot on the Arabic). `art` in `HADITH_SCENES` keeps text above the drawing; a long hadith makes the card taller.

## Hadiths: the teacher page

`/teacher/hadiths` filters by the same 7 scenes, and `HadithNumber` puts each hadith's number on its topic colour, so a topic looks the same to teacher and child. Opening a hadith shows the child's card.

* **Drops land under the pointer** (`dropUnderPointer` in `hadith-board.tsx`). dnd-kit's default compares the dragged card's box, which hangs below the pointer: a drop on "Drop a hadith here" could mark the hadith memorized.
