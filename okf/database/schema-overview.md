---
type: data-model
title: "Database Schema and PostgREST Query Limits"
description: "Core PostgreSQL tables, relational entities, and the PostgREST 1000-row pagination invariant."
status: stable
verified: true
sources:
  - "supabase/schema.sql"
  - "src/lib/supabase.ts"
tags:
  - database
  - schema
  - postgrest
  - postgresql
---

# Database Schema and PostgREST Query Limits

Quran Academy runs on Supabase (PostgreSQL 15+). Tables are partitioned conceptually into core entities, academic progress, curriculum materials, and administrative logs.

---

## 🗄️ Primary Relational Schema

```mermaid
erDiagram
    students ||--o{ quran_rounds : "has"
    students ||--o{ class_sessions : "attends"
    students ||--o{ fee_payments : "billed"
    students ||--o{ student_memorization : "memorizes"
    students ||--o{ student_para_progress : "bookmarks"
    students ||--o| student_namaz_mat : "weaves"
    students ||--o{ student_achievements : "earns"
    students }o--o| media_library : "assigned qaida"
    memorization_catalog ||--o{ memorization_chunks : "subdivided into"
    memorization_catalog ||--o{ student_memorization : "assigned"
    namaz_steps ||--o{ namaz_step_parts : "contains"
```

### Table Summary
* **`profiles`:** Identity records linking Supabase Auth `auth.users(id)` to academy roles (`teacher`).
* **`students`:** Student identity, guardian information, scheduled class times (`"h:mm AM/PM PKT"`), status, and an optional `gender` (`'boy'` / `'girl'`, picks the teacher portal's avatar). **Never deleted:** a trigger (`migration_guard_student_delete.sql`) refuses DELETE/TRUNCATE because twenty tables cascade from it; a child who stops keeps their row with status `Completed` or `Left Uncompleted`.
* **`quran_rounds`:** Khatm and reading stages; stores `desc_completed` (countdown from 30) and `asc_completed`.
* **`student_para_progress`:** Real-time bookmarking for paras `0..30` (page, line, $(X,Y)$ pointer).
* **`class_sessions`:** Historic records of conducted 1-on-1 classes.
* **`fee_payments`:** Monthly tuition status ledger. `amount` + `currency` record what was paid, stamped by a trigger when a month is marked paid (`migration_fee_amounts.sql`); NULL on paid months from before 2026-12-22 means "not recorded".
* **`monthly_report_extras`:** One row per (student, year, month) of teacher edits to the monthly report's Memorization & Revision section: `extra_memorized` (jsonb), `extra_revisions`, `hidden_items`. `edited_html` / `edited_at` are retired and unused.
* **`media_library`:** Uploaded Quran and Qaida PDFs.
* **`memorization_catalog` & `chunks`:** Structured Hifz curriculum and sub-parts.
* **`namaz_steps` & `parts`:** Prayer postures and Arabic text.
* **`student_namaz_mat`:** One row per child: the prayer mat's colours and which parts they have woven, their place inside a lesson, the line the teacher keeps them on and the lines they know. Written by the child and the teacher; in Realtime.
* **`achievements` & `student_achievements`:** Gamification badges and milestone awards.
* **`chart_counts`:** How often the free Ramadan chart was printed, saved or shared, a free PDF downloaded, the practice plan used or the letters game played (a timer or game start is stored as `saved`): one number per (Pakistan day, button, design), nothing about the visitor. Written only by `/api/chart-count` through `add_chart_count()`; read by the teacher through `chart_count_totals()`.
* **`activity_logs`:** High-resolution student portal audit stream. Kept for 15 days (daily pg_cron job `purge-old-activity-logs`), so never build reports or progress on it.

### Indexes
A `UNIQUE (student_id, …)` already serves lookups by `student_id`, so don't add a separate `(student_id)` index next to one. Add an index for a query that is really slow, not for every foreign key.

### Timestamps
`updated_at` is set by the shared `set_updated_at()` trigger (`migration_updated_at.sql`), so code need not send it. It moves only when something in the row really changed; on `students`, `last_device` / `last_device_at` don't count. On `students`, `quran_rounds`, `fee_payments` and `student_memorization`, NULL means "not changed since 2026-12-22". It says when, not what or who. **A new table with `updated_at` needs its own `zz_set_updated_at` trigger.**

---

## ⚠️ The PostgREST 1000-Row Truncation Invariant

PostgREST (the engine behind Supabase client queries) enforces an unconditional **default cap of 1,000 rows** on unfiltered queries.

> [!WARNING]
> Calling `.select("*")` without a pagination range on tables that grow over time (`quran_rounds`, `class_sessions`, `activity_logs`, or large `students` lists) **silently drops all records after the 1,000th row**.

### Mandatory Solution: `fetchAllRows`
```typescript
// src/lib/supabase.ts
const rounds = await fetchAllRows<QuranRound>("quran_rounds", (q) =>
  q.select("*").order("started_at", { ascending: true })
)
```
Always use `fetchAllRows` when querying unbounded tables from client components.
