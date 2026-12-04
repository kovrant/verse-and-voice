---
type: domain-concept
title: "Monthly Parent Report"
description: "Per-student, per-month progress report the teacher downloads as a PDF and sends to parents."
status: stable
verified: true
sources:
  - "src/lib/monthly-report.ts"
  - "src/lib/monthly-report.test.ts"
  - "src/app/students/[id]/page.tsx"
  - "src/components/student-detail-nav.tsx"
  - "src/components/monthly-report-sheet.tsx"
  - "src/components/app-shell.tsx"
  - "supabase/migration_class_session_starting_page.sql"
  - "supabase/migration_monthly_report_extras.sql"
  - "supabase/migration_monthly_report_edits.sql"
  - "src/components/report-memorization-dialog.tsx"
  - "src/lib/surahs.ts"
  - "src/lib/attendance.ts"
  - "supabase/migration_monthly_report_form.sql"
tags:
  - domain
  - reports
  - parents
  - pdf
---

# Monthly Parent Report

At the start of each month the teacher sends every parent a report on the previous month. It lives in the **Monthly Report** tab of the student page (`/students/[id]`), next to Trophies: a month picker (defaults to last month, PKT), **Download PDF**, and the report shown inline. `StudentMonthlyReport` in `src/components/monthly-report-sheet.tsx` renders it.

There is deliberately **no separate reports section or all-students page** — the teacher asked for it per student, inside the student page (a `/reports` page and a `/students/[id]/report` route were built and removed on 2026-10-12).

## 🖨️ How the PDF is made
No PDF library. The tab renders an A4 sheet and **Download PDF** calls `window.print()`; the teacher picks "Save as PDF". The student page's breadcrumb, header, tab bar and the tab's toolbar are `print:hidden`, so only the sheet prints.
* Arabic shaping, the self-hosted fonts and the Indo-Pak jazm render exactly as on screen — PDF libraries handle Arabic badly.
* **Brand look** (matches the Verse & Voice Canva/Instagram posts and the student portal): cream paper `#F8F6EE`, forest-green Baloo 2 headings, peach pills, sage leaf sprigs, gold crescent-and-stars and geometric corners, all inline SVG. Fixed hex colours (`BRAND` in the sheet), not theme tokens, so it prints the same in dark mode. `globals.css` sets `@page { margin: 0 }` and a cream print background so the page is full-bleed; the sheet carries its own print padding.
* `app-shell.tsx` carries print-only classes on the **teacher** shell: sidebar, top bar and background layer are `print:hidden`, and the `h-screen overflow-hidden` frame becomes `print:h-auto print:overflow-visible` (otherwise only the visible scroll area prints). `globals.css` sets `@page { size: A4; margin: 12mm }`. Screen rendering is unchanged.
* The teacher sends the file themselves; nothing is emailed. No parent contact details are stored.

## 📊 Contents and sources
All calculations live in `src/lib/monthly-report.ts` (pure, tested). Month bounds are PKT midnight: `[YYYY-MM-01T00:00:00+05:00, next month)`.

| Section | Source |
|---|---|
| Class days | `buildAttendanceDays` from [Class Attendance](class-attendance.md): scheduled days (enrolment → today) plus any day with a session or mark, each Read / Absent / Teacher away / Holiday / Not marked, shown as a strip of day chips (dashed = extra class). "Classes attended" = present ÷ scheduled days that weren't teacher-absent or holiday (`attendanceTotals`). |
| Quran / Qaida reading | **Net movement** (`computeReadingProgress`): start = end of the last class before the month (first tracked month: the first class's recorded opening page if any, else where it ended); end = where the last class ended. Moves in between are ignored on purpose — the teacher often opens a class on one para and clicks to another to find the place, and sessions can end on a para that was only browsed (Ahmed, Sep 2026: "Para 20 ✓, Para 22 ✓" before this rule). Completed rounds from `quran_rounds.completed_at`. |
| Pages completed | Page distance from start to end: same para → difference; otherwise the rest of the start para (`size − page + 1`), every para in between, and `page − 1` into the end para. Size = `student_para_progress.total_pages`, else `DEFAULT_PARA_PAGES = 18` (16-line mushaf). `≈` when the month's starting page wasn't recorded. |
| Paras completed | Every Quran para from the start para up to (not including) the end para, in either direction; Qaida is never counted. Plus round progress `x / 30` from the active round (`computeProgress`). |
| Memorization | `memorizationLines`: lessons finished this month ("Completed ✓"); parts memorized this month (`student_memorization_chunks.memorized_at`) with progress "· done of total"; and every other unfinished lesson assigned before the month ended (`student_memorization.created_at`) as "In progress · done of total parts", so a lesson being practised without new parts (Mahad, Dua e Qanoot 2, Nov 2026) still appears. |
| Revision | Titles in `class_sessions.memorization_revised` (with a `×n` count) plus any added by hand, on one "Revised:" line. |
| Hadith, quizzes, stories | `student_hadith_progress.memorized_at`, `quiz_attempts.completed_at`, `student_story_progress.completed_at`. Empty sections are hidden. |
| Fee | `fee_payments` row for that month/year: Paid / Unpaid. |

## 🌍 Student-local days
`students.class_days` are the **student's own weekdays**. For a student abroad whose class is early morning PKT (Zoyal, USA, 5:00 AM PKT: Tuesday in Pakistan is Monday evening for her), the report moves every class and attendance mark onto the student's calendar day: `studentDayShift(class_time, country, mid-month)` in `src/lib/attendance.ts` gives -1 or 0, and `shiftDate` applies it. **Only US students are shifted** (`COUNTRY_TIME_ZONE` = United States → New York, owner's choice 2026-12-04: one US student); every other country keeps PKT dates. Add a country there when it needs the same treatment. Sessions and marks are fetched a day either side of the PKT month and filtered by the shifted date, so a 5 AM PKT class on the 1st belongs to the previous month. Hadith, quizzes and stories still use the PKT month.

## ✏️ Editing the Memorization & Revision section
The rest of the sheet is always automatic. **Edit memorization** (next to Download PDF) opens `ReportMemorizationDialog` (`src/components/report-memorization-dialog.tsx`), saved per (student, year, month) in `monthly_report_extras`:

| Form part | Stored in | Report |
|---|---|---|
| Class lessons (completed / parts this month), each with a Shown/Hidden switch | `hidden_items` (`lesson:<title>`) | hidden lessons are left out, and their parts leave the "Parts memorized" tile |
| Memorized items added by hand (name + optional note, default "Memorized ✓") | `extra_memorized` jsonb `[{title, detail}]` | lines after the class lessons |
| Class revisions as chips (click to hide) | `hidden_items` (`revision:<title>`) | hidden ones are left out |
| Revised items added by hand; comma-separated input adds several | `extra_revisions` | after class revisions on one "Revised:" line, skipping duplicates |

Name fields suggest the memorization catalogue's titles and the 114 surahs (`src/lib/surahs.ts`). The merge is `applyMemorizationExtras` in `src/lib/monthly-report.ts` (tested). Hand-added items are report-only; ongoing tracking still belongs in the student's Memorization tab.

**History:** a free-form `contentEditable` edit mode (2026-12-03, `edited_html` / `edited_at`) was retired the next day because it was too easy to delete sections by accident and it changed font sizes. Those columns are no longer read; one old saved edit (Ahmed, Nov 2026) is ignored.

## 🚫 Not in the report
* **Trophies and badges** — left out until the teacher decides how to present them (2026-10-12).
* **Teacher's class notes** — removed at the teacher's request (2026-10-12).
* **Namaz** — progress is `localStorage` only (see [Namaz](namaz-and-learning.md)).
* **Teacher comment** — deliberately left out (decision 2026-10-11).
