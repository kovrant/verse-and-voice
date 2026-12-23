"use client"

import { useRouter, useSearchParams } from "next/navigation"
import { Suspense, useCallback, useEffect, useMemo, useState } from "react"

import { KidEmpty } from "@/components/kid-ui"
import { NamazLesson } from "@/components/namaz-lesson"
import { NamazMatHome } from "@/components/namaz-mat"
import { PageLoading } from "@/components/page-loading"
import {
  findStop,
  flattenNamaz,
  NAMAZ_PART_SELECT,
  NAMAZ_STEP_SELECT,
  type NamazStep,
  type NamazStepPart,
  stepSlug,
  stopKey,
} from "@/lib/namaz"
import { loadMat, type NamazMat, saveMat } from "@/lib/namaz-progress"
import { supabase } from "@/lib/supabase"
import { useStudent } from "@/lib/use-student"

const BASE = "/student/namaz"

// Set when the mat opens a lesson, so "My mat" can pop that history entry
// instead of stacking a new one. A deep link lands without it and replaces instead.
let openedFromMat = false

export default function StudentNamazPage() {
  // useSearchParams needs a Suspense boundary in the App Router.
  return (
    <Suspense fallback={<PageLoading variant="grid-cards" count={6} student />}>
      <NamazGuide />
    </Suspense>
  )
}

function NamazGuide() {
  const { student, loading: studentLoading, error } = useStudent()
  const router = useRouter()
  const params = useSearchParams()
  const [steps, setSteps] = useState<NamazStep[]>([])
  const [parts, setParts] = useState<NamazStepPart[]>([])
  const [mat, setMat] = useState<NamazMat | null>(null)
  const studentId = student?.id

  useEffect(() => {
    if (!studentId) return
    let gone = false
    void Promise.all([
      supabase.from("namaz_steps").select(NAMAZ_STEP_SELECT).order("order_index"),
      supabase.from("namaz_step_parts").select(NAMAZ_PART_SELECT).order("order_index"),
      loadMat(studentId),
    ]).then(([stepsRes, partsRes, loaded]) => {
      if (gone) return
      setSteps((stepsRes.data as NamazStep[]) || [])
      setParts((partsRes.data as NamazStepPart[]) || [])
      setMat(loaded)
    })
    return () => {
      gone = true
    }
  }, [studentId])

  const stops = useMemo(() => flattenNamaz(steps, parts), [steps, parts])
  const woven = useMemo(() => new Set(mat?.woven), [mat?.woven])
  const stepParam = params.get("step")
  const index = stepParam ? findStop(stops, stepParam, Number(params.get("part")) || 1) : -1

  const change = useCallback(
    (next: NamazMat, wovenKey?: string) => {
      setMat(next)
      if (studentId) void saveMat(studentId, next, wovenKey)
    },
    [studentId],
  )

  const href = (i: number) =>
    `${BASE}?step=${stepSlug(stops[i].step.title)}&part=${stops[i].partIndex + 1}`
  const openAt = (i: number) => {
    openedFromMat = true
    router.push(href(i), { scroll: false })
  }
  const exitToMat = () => {
    if (openedFromMat) {
      openedFromMat = false
      router.back()
    } else router.replace(BASE, { scroll: false })
  }

  if (studentLoading || (studentId && !mat))
    return <PageLoading variant="grid-cards" count={6} student />

  if (error || !student || !mat) {
    return (
      <KidEmpty
        mood="sleepy"
        title="We couldn't load your profile"
        text={error || "Please ask your teacher for help."}
      />
    )
  }

  if (stops.length === 0) {
    return (
      <KidEmpty
        title="Namaz is coming soon"
        text="Namaz steps will appear here once your teacher adds them."
      />
    )
  }

  if (index >= 0) {
    return (
      <NamazLesson
        key={stopKey(stops[index])}
        stops={stops}
        index={index}
        palette={mat.palette}
        woven={woven}
        onWoven={(key) => !woven.has(key) && change({ ...mat, woven: [...mat.woven, key] }, key)}
        onOpen={(i) => router.replace(href(i), { scroll: false })}
        onExit={exitToMat}
      />
    )
  }

  return (
    <NamazMatHome
      stops={stops}
      palette={mat.palette}
      woven={woven}
      onPalette={(palette) => change({ ...mat, palette })}
      onOpen={openAt}
    />
  )
}
