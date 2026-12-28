---
type: runbook
title: "Database Migration Pipeline and Execution Order"
description: "Sequential dependency chain for hand-applied Supabase SQL migration files."
status: stable
verified: true
sources:
  - "README.md"
  - "supabase/"
tags:
  - database
  - migrations
  - sql
  - pipeline
---

# Database Migration Pipeline and Execution Order

Migrations in Quran Academy are **hand-applied in the Supabase SQL Editor**. 

> [!CAUTION]
> The filenames are **not alphabetically ordered**. Running these files out of order will result in broken foreign key references and missing function errors.

---

## 📜 Canonical Execution Sequence

Execute the SQL files strictly in this order:

1. `schema.sql` — Baseline tables (`profiles`, `students`, initial `quran_rounds`, `fee_payments`).
2. `migration_student_para_progress.sql` — Creates `student_para_progress` (per-(student, para) last-read page) and adds `class_sessions.ending_page` / `last_page`. A no-op on a fresh build (`schema.sql` already has both); kept for databases created before them. Run **before** `migration_para_progress_rls.sql`. Idempotent.
3. `migration_bookmark.sql` — Adds bookmark columns (`last_line`, `last_pointer_x/y` on `student_para_progress`; `ending_line`, `ending_pointer_x/y` on `class_sessions`). Run **after** `migration_student_para_progress.sql`. Idempotent; on a fresh build the columns already exist, so its `CHECK (1..15)` line constraints are skipped.
4. `migration_student_device.sql` — Adds `students.last_device` / `last_device_at` for device tracking. Idempotent.
5. `migration_quran_progress.sql` — Quran progress tracking fields.
6. `migration_memorization.sql` — Hifz catalog and assignment foundation.
7. `setup_storage.sql` — Supabase storage buckets and permissions.
8. `migration_media_library.sql` — Media library table and metadata.
9. `migration_quran_rounds.sql` — Round numbering and dates.
10. `migration_auth_rls.sql` — Base RLS policies for auth tables.
11. `migration_class_sessions.sql` — Live class session records.
12. `migration_student_portal.sql` — Core student portal schema & `is_teacher()` / `my_student_id()` functions (*must come after `migration_auth_rls.sql`*).
13. `migration_realtime_class_auth.sql` — Realtime channel publication and security.
14. `migration_para_progress_rls.sql` — Policies for bookmark tracking.
15. `migration_activity_logs.sql` — Telemetry and portal activity logs.
16. `migration_islamic_history.sql` — Timeline cards and history events.
17. `migration_notifications.sql` — Notification table and indexes.
18. `migration_class_days.sql` — Day-of-week integer array for class schedules.
19. `migration_memorization_chunks.sql` — Breakdown of memorization lessons into chunks.
20. `migration_notifications_retention.sql` — Cleanup jobs for old notifications.
21. `migration_notifications_rls_fix.sql` — Corrected notification RLS checks.
22. `migration_qaida.sql` — Qaida media assignment on students.
23. `migration_qaida_live_class.sql` — **Never existed; skip (see note).** The Qaida live class was built in app code with no migration.
24. `migration_namaz_steps.sql` — Namaz steps and posture schema.
25. `migration_namaz_arabic.sql` — Adds `namaz_step_parts.arabic_text`, seeds the Arabic for the shipped parts and adds the Qawmah / Salam parts. Run **after** `migration_namaz_steps.sql`. Idempotent; never overwrites a teacher's edit.
26. `migration_namaz_realtime.sql` — Adds `student_namaz`, `student_namaz_steps`, `student_namaz_parts` to the `supabase_realtime` publication. Run **after** `migration_namaz_steps.sql`. Idempotent. **Obsolete:** `migration_namaz_open_access.sql` drops these tables.
27. `migration_achievements.sql` — Achievement seed badges.
28. `migration_achievements_module.sql` — Unified badges and certificates.
29. `migration_quizzes.sql` — Quiz module (`quizzes`, `quiz_questions`, `quiz_assignments`, `quiz_attempts`) with open policies, adds `quiz` to the achievement domain check, and seeds three starter quizzes. Run **after** `migration_achievements_module.sql`. **Not idempotent:** a re-run duplicates the seed quizzes and reopens the policies `migration_rls_hardening.sql` closes.
30. `migration_hadiths.sql` — Hadith module (`hadiths`, `student_hadith_progress`, `hadith_assignments`), RLS, 50 seed hadiths, and adds `hadith` to the achievement domain check. Run **after** `migration_quizzes.sql`. Idempotent, but a re-run overwrites edits to seeded hadiths and reopens the student write policy `migration_security_hardening.sql` removes.
31. `migration_memorization_revision.sql` — Revision queue and triggers.
32. `migration_rls_hardening.sql` — Drops the open (`public`) policies on storage, quizzes and `class_sessions`; storage writes and quiz management become teacher-only. Run **after** `migration_quizzes.sql`. Idempotent.
33. `migration_namaz_translation.sql` — Adds `namaz_step_parts.translation` and seeds English meanings. Run **after** `migration_namaz_arabic.sql`. Idempotent; never overwrites a teacher's edit. **Apply before deploying the code that selects the column.**
34. `migration_security_hardening.sql` — 6-Vector AppSec hardening: revokes `PUBLIC`/`anon` execute on `SECURITY DEFINER` helpers, enforces `login_disabled` inside `is_teacher()` and `my_student_id()`, removes student `FOR ALL` write access on `student_hadith_progress`, adds column-immutability `BEFORE UPDATE` triggers on `student_namaz_steps` and `notifications`, restricts student `SELECT` on `quizzes` and `quiz_questions` to `is_published = true`, and enforces a raster/PDF MIME whitelist (`allowed_mime_types`) and 50 MB `file_size_limit` on storage buckets. Idempotent.
35. `migration_namaz_open_access.sql` — Opens `namaz_steps` / `namaz_step_parts` read to every authenticated user and drops the per-student `student_namaz*` tables plus the `enforce_student_namaz_step_columns` trigger. Run **after** `migration_security_hardening.sql`. Idempotent.
36. `migration_ai_usage_logs.sql` — AI usage logging table (`ai_usage_logs`), token telemetry, indexes, and RLS policies for tracking Google Gemini API requests, prompt/completion tokens, and daily quota consumption. Idempotent.
37. `migration_islamic_history_v2.sql` — Islamic History V2 schema extensions (`topic_slug`, `quran_gem`, `life_lessons`, `quiz_id`, `hero_virtue`) and `student_story_progress` reading completion ledger. Idempotent.
38. `migration_namaz_remove_badge.sql` — Deletes the `namaz` achievement domain (`namaz_complete` definition plus any earned rows and certificates). Namaz is an open guide with no awards. Idempotent.
39. `migration_namaz_guidance.sql` — Adds `action_text`, `word_tr`, `repeat_count`, `audio_url`, `word_timings`, `needs_review`, `review_note` to `namaz_step_parts`, seeds them and fixes the "Rabbiyal" part titles. Never touches `arabic_text` / `translation`. Idempotent. **Apply before deploying the code that selects the columns** (`NAMAZ_PART_SELECT`).
40. `migration_namaz_audio.sql` — Creates the public `namaz-audio` storage bucket (audio MIME types, 10 MB) with teacher-only insert/update/delete. Run **after** `migration_namaz_guidance.sql`. Idempotent.
41. `migration_ai_usage_logs_rls_fix.sql` — Drops the open (`public`) `ai_usage_logs_select` / `ai_usage_logs_insert` policies and replaces them with a teacher-only `FOR ALL TO authenticated` policy. App access is service-role only. Run **after** `migration_ai_usage_logs.sql`. Idempotent.
42. `migration_para_progress_fixes.sql` — Re-adds `student_para_progress_bounds_check` as `para_number BETWEEN 0 AND 30` (Qaida sentinel), widens `student_para_progress_last_line_check` and `class_sessions_ending_line_check` to `1..16` (16-line mushaf), and adds `UNIQUE (student_id, para_number)` if missing. Run **after** `migration_security_hardening.sql` and `migration_bookmark.sql`. Idempotent.
43. `migration_class_session_starting_page.sql` — Adds nullable `class_sessions.starting_page` (`>= 1`) so the [monthly report](../domain/monthly-parent-report.md) counts pages read exactly. The class page drops it on a failed insert, so deploying the code first is safe. Idempotent.
44. `migration_class_attendance.sql` — Adds `class_attendance` (one `present` / `student_absent` / `teacher_absent` / `holiday` status per student per PKT `class_date`, `UNIQUE (student_id, class_date)`) with teacher `FOR ALL` and student own-row `SELECT` policies. See [Class Attendance](../domain/class-attendance.md). The class page's auto-present write is best-effort, so deploying the code first is safe (attendance screens show load errors until it runs). Idempotent.
45. `migration_student_gender.sql` — Adds nullable `students.gender` (`'boy'` / `'girl'`), set from the teacher's add/edit student forms and used only to pick the teacher portal's student avatar. **Apply before deploying the code that writes it** (the add/edit forms send the column). Idempotent.
46. `migration_memorization_text.sql` — Adds nullable `arabic_text` to `memorization_catalog` (the full text, drawn on the cover) and `memorization_chunks` (one part). The teacher page paints a pastel card from it and uploads it as `image_url`; see [Memorization](../domain/memorization-and-hifz.md). **Apply before deploying the code that writes it.** Idempotent.
47. `migration_monthly_report_extras.sql` — Adds `monthly_report_extras` (teacher-added `extra_revisions` per student per report month, `UNIQUE (student_id, year, month)`) with a teacher `FOR ALL` policy. See [Monthly Parent Report](../domain/monthly-parent-report.md). The report treats a missing table as no extras, so deploying the code first is safe. Idempotent.
48. `migration_monthly_report_edits.sql` — Adds nullable `edited_html` and `edited_at` to `monthly_report_extras` for the report's full edit mode. Run **after** `migration_monthly_report_extras.sql`. The report reads a missing column as "not edited", so deploying the code first is safe. Idempotent. *(Columns retired 2026-12-04; no longer read.)*
49. `migration_monthly_report_form.sql` — Adds `extra_memorized jsonb` and `hidden_items text[]` (both NOT NULL, empty defaults) to `monthly_report_extras` for the report's Edit memorization form. Run **after** `migration_monthly_report_extras.sql`. The report reads missing columns as "no edits", so deploying the code first is safe. Idempotent.
50. `migration_close_open_tables.sql` — Security audit 2026-12-21: drops the eight remaining open (`public`, `USING (true)`) policies and adds teacher + own-student policies to `session_mistakes` and `student_story_progress`. Idempotent. Applied live by hand 2026-12-21.
51. `migration_lock_history_attachments.sql` — Security audit 2026-12-21: `history-attachments` write policies were `is_teacher() OR true` (any signed-in student could upload/overwrite/delete); now teacher-only, and the bucket allows only images, PDF and Word files (no SVG). Also drops the old open `Allow upload/update/delete` policy names from `setup_storage.sql`, which is itself now teacher-only for writes. Idempotent.
52. `migration_guard_student_delete.sql` — Security audit 2026-12-21: `BEFORE DELETE` / `BEFORE TRUNCATE` trigger on `students` that refuses unless `SET LOCAL app.allow_student_delete = 'on'` is set in the same transaction. Twenty tables cascade from `students`, so one stray delete wiped a child's whole history; status (`Completed` / `Left Uncompleted`) is the archive. Idempotent.
53. `migration_fee_amounts.sql` — Adds `amount`/`currency` to `fee_payments` plus a trigger that stamps them from the student's fee when a month is marked paid (cleared when unmarked), and widens `students_fee_currency_check`. Existing rows untouched. The app reads missing columns as "not recorded", so code and SQL can go in either order, but a new currency can only be saved after the SQL. Idempotent.
54. `migration_class_time_dst.sql` — Adds `students.class_time_local`, a trigger that fills it from `class_time`, and the daily `refresh-class-times` pg_cron job that moves `class_time` by an hour when UK/USA/Canada/Australia clocks change. Changes no class time when run. Needs `pg_cron`. The app does not read the new column. Idempotent.
55. `migration_drop_duplicate_columns.sql` — Drops `students.is_qaida`/`desc_completed`/`asc_completed` (stale copies of `quran_rounds`) and `class_sessions.last_page` (always equal to `ending_page`). **Code first:** older code writes these columns, so run it only after the deploy and after one class has been saved by the new code; the script checks this and refuses otherwise. Idempotent.
56. `migration_updated_at.sql` — Adds `updated_at` to `students`, `quran_rounds`, `fee_payments`, `student_memorization`; one shared trigger (`set_updated_at()`, `zz_set_updated_at`) keeps it right on all eleven tables that have the column; `created_at` becomes NOT NULL everywhere. Replaces `set_islamic_history_updated_at()`. Changes no existing value; independent of step 55. Idempotent.
57. `migration_index_cleanup.sql` — Adds `class_sessions (student_id, started_at DESC)`, missing live, and drops 17 indexes covered by a wider index on the same table (mostly `(student_id)` next to a `UNIQUE (student_id, …)`). Stops if a replacement is missing. Don't re-run older migrations after it: they recreate the dropped ones. Idempotent.
58. `migration_activity_logs_retention.sql` — **Deletes data:** `activity_logs` rows older than 15 days, once and then daily through the pg_cron job `purge-old-activity-logs` (03:20 UTC). Idempotent.
59. `migration_leftovers.sql` — Takes EXECUTE on the four trigger-only `SECURITY DEFINER` functions away from `anon` / `authenticated`; drops the empty, unused `student_para_days` (stops if it has rows). Idempotent.
60. `migration_namaz_mat.sql` — Adds `student_namaz_mat` (one row per child: mat colours and the namaz parts woven). A student reads and writes only their own row; teacher full access. Run **after** `migration_security_hardening.sql`. The page keeps a browser copy, so deploying the code first is safe. Idempotent.
61. `migration_namaz_mushaf_spelling.sql` — Puts Al-Fatiha and Al-Ikhlas in the spelling of the Para PDFs students read, and gives "Allah", "lillah", "Allahumma" and "ilaha" a khari zabar (U+0670) in every namaz part. Run **after** `migration_namaz_arabic.sql`. Text only, needs no deploy. Idempotent.
62. `migration_chart_counts.sql` — Adds `chart_counts` (taps on the free Ramadan chart per day, button and design), `add_chart_count()` for the website server only and `chart_count_totals()` for the teacher. Run **before** deploying the dashboard card. Undo: `rollback_chart_counts.sql`.
63. `migration_namaz_place.sql` — Adds `place`, `held`, `known`, `practised_at` to `student_namaz_mat` and puts the table in `supabase_realtime`. Run **after** `migration_namaz_mat.sql` and **before** the code that reads the columns is live.

> [!NOTE]
> * `migration_qaida_live_class.sql` is listed but has never been in git; skip it. The Qaida live class was built in app code with no migration (see `domain/qaida-curriculum.md`): it only needs `para_number = 0`, which `migration_security_hardening.sql` now allows (`0..30`), and step 42 fixes databases that ran the older `1..30` version.
> * `migration_quizzes.sql` and `migration_hadiths.sql` both drop and recreate `achievement_definitions_domain_check`, and the quizzes one omits `hadith`. Hadiths must run after quizzes, and both after `migration_achievements_module.sql` (which creates the table with a narrower check).
> * `migration_namaz_open_access.sql` drops the trigger `migration_security_hardening.sql` creates on `student_namaz_steps`. Run it before 34 and 34 fails on the missing table.
> * `migration_namaz_realtime.sql` and the `student_namaz*` half of `migration_namaz_steps.sql` are superseded by step 35 but kept so later files apply cleanly.
> * `student_para_progress` `UNIQUE(student_id, para_number)` is now declared in `schema.sql` and `migration_student_para_progress.sql` (fresh builds) and step 42 (existing DBs).
> * `README.md` links here instead of keeping its own run order; this file is the only list.

---

## 🧾 Recording What Ran, and Backups (2026-12-21)
* **Every new migration ends by recording itself** in `supabase_migrations.schema_migrations` (version `YYYYMMDDhhmmss`, name = file name without `migration_`), guarded by `WHERE NOT EXISTS` so re-runs are safe. Copy the block from `migration_guard_student_delete.sql`. The live list (Supabase → Database → Migrations, or `select * from supabase_migrations.schema_migrations`) is then the truth for "has this run?". Steps 1–49 predate this and are not recorded; `supabase/baseline.sql` stands in for them.
* **`supabase/baseline.sql`** is a schema-only `pg_dump` of the live `public` schema, written by `scripts/db-backup.sh`. Commit it whenever it changes: `git diff supabase/baseline.sql` after a migration shows exactly what reached live. It is a snapshot, not a script to run on top of an existing DB.
* **Backups:** the project is on the Supabase **Free plan, which has no restorable backups**. `bash scripts/db-backup.sh` asks for the database password and saves the database (`public`, `auth`, `storage`, `supabase_migrations`) to `~/VersenVoice-backups/<date>/` and the uploaded files to `~/VersenVoice-backups/files/`, outside the repo because they hold children's data. Run it before every migration and at least weekly. Restore one table: `pg_restore -d "$URL" --data-only -t fee_payments full.dump`. Cron jobs and dashboard settings are not in it.

---

## 🛠️ Data-Only Scripts (Do Not Run As Schema)
* `backfill_old_fees_paid.sql`: One-time fee data repair.
* `backfill_notification_copy.sql`: One-time copy migration.
* `move_storage_links.sql`: Rewrites every stored file link. Only if the storage address changes; see `operations/storage-and-caching.md`.
