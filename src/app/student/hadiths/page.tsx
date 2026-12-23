"use client"

import { Suspense, useCallback, useEffect, useState } from "react"

import { HadithBook } from "@/components/hadith-book"
import { KidEmpty } from "@/components/kid-ui"
import { PageLoading } from "@/components/page-loading"
import type { Hadith, HadithWithProgress, StudentHadithProgress } from "@/lib/hadiths/types"
import { supabase } from "@/lib/supabase"
import { useStudent } from "@/lib/use-student"

export default function StudentHadithsPage() {
  // useSearchParams (in HadithBook) needs a Suspense boundary in the App Router.
  return (
    <Suspense fallback={<PageLoading variant="grid-cards" student />}>
      <StudentHadiths />
    </Suspense>
  )
}

function StudentHadiths() {
  const { student, loading: studentLoading } = useStudent()
  const [hadiths, setHadiths] = useState<HadithWithProgress[]>([])
  const [assignedIds, setAssignedIds] = useState<string[]>([])
  const [loading, setLoading] = useState(true)

  const loadData = useCallback(async (studentId: string) => {
    const [hadithsRes, progressRes, assignmentsRes] = await Promise.all([
      supabase.from("hadiths").select("*").order("hadith_number", { ascending: true }),
      supabase.from("student_hadith_progress").select("*").eq("student_id", studentId),
      supabase
        .from("hadith_assignments")
        .select("hadith_id, status")
        .eq("student_id", studentId)
        .order("assigned_at", { ascending: false }),
    ])
    const progress = new Map(
      ((progressRes.data as StudentHadithProgress[]) || []).map((p) => [p.hadith_id, p]),
    )
    const active = ((assignmentsRes.data as { hadith_id: string; status: string }[]) || [])
      .filter((a) => a.status !== "completed")
      .map((a) => a.hadith_id)

    setHadiths(
      ((hadithsRes.data as Hadith[]) || []).map((h) => ({
        ...h,
        progress: progress.get(h.id) || null,
        is_assigned: active.includes(h.id),
      })),
    )
    setAssignedIds(Array.from(new Set(active)))
    setLoading(false)
  }, [])

  useEffect(() => {
    if (!student?.id) {
      if (!studentLoading) setLoading(false)
      return
    }
    setLoading(true)
    void loadData(student.id)
  }, [student?.id, studentLoading, loadData])

  if (loading || studentLoading) return <PageLoading variant="grid-cards" student />

  if (hadiths.length === 0) {
    return (
      <KidEmpty
        mood="sleepy"
        title="We couldn't open the hadiths"
        text="Please try again in a little while."
      />
    )
  }

  return <HadithBook hadiths={hadiths} assignedIds={assignedIds} />
}
