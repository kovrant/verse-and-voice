---
type: architecture
title: "Row Level Security (RLS) Model"
description: "Client-side direct data querying patterns and RLS policy rules as the sole security perimeter."
status: stable
verified: true
sources:
  - "supabase/schema.sql"
  - "supabase/migration_auth_rls.sql"
  - "supabase/migration_student_portal.sql"
  - "supabase/migration_security_hardening.sql"
  - "src/lib/supabase.ts"
tags:
  - security
  - rls
  - supabase
  - postgresql
---

# Row Level Security (RLS) Model

In Quran Academy, almost every page is a Next.js **Client Component querying Supabase directly using the public anon key** (`NEXT_PUBLIC_SUPABASE_ANON_KEY`). There is no intermediate server-side API or data-access layer for normal page rendering.

> [!CAUTION]
> **RLS is the ONLY security boundary in this application.** If a developer or migration script creates a table without enabling and defining RLS policies, that table is readable and writable by any authenticated student.

---

## 📐 Canonical Policy Pattern

All application tables must strictly adhere to the security pattern established in `supabase/migration_student_portal.sql` and hardened in `supabase/migration_security_hardening.sql`:

1. **Teacher Access:** Full access (SELECT, INSERT, UPDATE, DELETE) via the `is_teacher()` SQL helper function.
2. **Student Access:** Strictly scoped to rows matching the student's own ID via the `my_student_id()` SQL helper function (which automatically returns `NULL` if `app_metadata.login_disabled = true`).
3. **Column-Level Immutability on Student `UPDATE`s:** Where a student or recipient is granted `FOR UPDATE` on their own row (`student_namaz_steps` for `last_viewed_at`, `notifications` for `read_at`), a `BEFORE UPDATE` trigger locks all teacher/system columns to `OLD.*` to prevent Broken Object Property Level Authorization (BOPLA).

### SQL Helper Functions
```sql
CREATE OR REPLACE FUNCTION public.is_teacher()
  RETURNS boolean
  LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
    SELECT
      COALESCE((auth.jwt() -> 'app_metadata' ->> 'login_disabled')::boolean, false) = false
      AND (
        COALESCE(auth.jwt() -> 'app_metadata' ->> 'role', '') = 'teacher'
        OR EXISTS (
          SELECT 1 FROM public.profiles
          WHERE id = auth.uid() AND role = 'teacher'
        )
      );
$$;

CREATE OR REPLACE FUNCTION public.my_student_id()
  RETURNS uuid
  LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
    SELECT CASE
      WHEN COALESCE((auth.jwt() -> 'app_metadata' ->> 'login_disabled')::boolean, false) = true
        THEN NULL::uuid
      ELSE (SELECT student_id FROM public.profiles WHERE id = auth.uid())
    END;
$$;
```

---

## 📋 Standard Table Policy Blueprint

When provisioning any new table:

```sql
ALTER TABLE new_feature ENABLE ROW LEVEL SECURITY;

-- 1. Full teacher access
CREATE POLICY "Teacher full access on new_feature"
  ON new_feature
  FOR ALL
  TO authenticated
  USING (is_teacher())
  WITH CHECK (is_teacher());

-- 2. Scoped student access
CREATE POLICY "Student read own new_feature"
  ON new_feature
  FOR SELECT
  TO authenticated
  USING (student_id = my_student_id());
```

---

## ⚠️ Historical Gotchas & Traps

1. **The Silent 403 Lockout:**  
   If RLS is enabled on a table (`ALTER TABLE ... ENABLE ROW LEVEL SECURITY`) but no policies are declared, PostgreSQL defaults to rejecting all queries. This happened with `student_para_progress`, causing client reads and writes to silently 403 without informative errors.
2. **Service-Role Boundary:**  
   The `SUPABASE_SERVICE_ROLE_KEY` bypasses all RLS checks. It must **only** be imported in server-side API routes via `src/lib/supabase-admin.ts` and must never be exposed or passed to the browser bundle.
3. **One open policy cancels every correct one.**
   Policies are *permissive* and OR'd. A leftover `USING (true)` next to a careful `is_teacher()` policy makes the table fully open — the careful policy never gets a say. Adding a correct policy is not enough; the open one must be **dropped**. The 2026-09-26 audit found exactly this on `class_sessions`, all four quiz tables and both storage buckets (fixed by `migration_rls_hardening.sql`). `ai_usage_logs` had the same hole (open `SELECT`/`INSERT` to `public`), fixed by `migration_ai_usage_logs_rls_fix.sql`. The 2026-12-21 audit found it again on eight tables — `students`, `fee_payments`, `quran_rounds`, `student_memorization`, `memorization_catalog`, `media_library`, `session_mistakes`, `student_story_progress` — readable and writable by anyone with the publishable key (fixed by `migration_close_open_tables.sql`; `session_mistakes` and `student_story_progress` got their first teacher/own-student policies there). The same audit found `OR true` tacked onto the `history-attachments` storage write policies (`is_teacher() OR true` is just `true`), fixed by `migration_lock_history_attachments.sql`.
4. **A policy with no `TO` clause applies to `public`, which includes `anon`.**
   The anon key ships in the browser bundle, so `public` means *anyone on the internet, logged in or not*. Every write policy must say `TO authenticated` **and** check `is_teacher()` or ownership.
5. **Students never write quiz tables or storage.** Quiz attempts and assignments are written server-side with the service role (`src/app/api/quizzes/*`); only teacher pages upload files. So those tables need student `SELECT` only.
6. **Audit against `pg_policies`, not the migration files.** Policies have been created and renamed in the dashboard (see [Schema Drift](../database/schema-drift-and-parity.md) #3), so the files are not the truth. Run:
   ```sql
   select schemaname, tablename, policyname, roles, cmd, qual, with_check
   from pg_policies where schemaname in ('public','storage') order by 1,2,3;
   ```
   Any row with `roles = {public}` other than the storage "Public read …" `SELECT` policies is a hole.
