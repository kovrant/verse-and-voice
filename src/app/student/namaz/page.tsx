"use client"

import { useRouter, useSearchParams } from "next/navigation"
import { Suspense, useCallback, useEffect, useMemo, useRef, useState } from "react"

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
  type NamazStop,
  stepSlug,
  stopKey,
} from "@/lib/namaz"
import { moveTo, type NamazSpot, resumeAt, spotOf, START } from "@/lib/namaz-place"
import {
  followPlace,
  loadMat,
  mergeRow,
  type NamazMat,
  saveMat,
  savePlace,
  watchMat,
} from "@/lib/namaz-progress"
import { supabase } from "@/lib/supabase"
import { useStudent } from "@/lib/use-student"

const BASE = "/student/namaz"

// Set when the mat opens a lesson, so "My mat" can pop that history entry
// instead of stacking a new one. A deep link lands without it and replaces instead.
let openedFromMat = false

const hrefOf = (stop: NamazStop) =>
  `${BASE}?step=${stepSlug(stop.step.title)}&part=${stop.partIndex + 1}`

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
  /** Opening the saved lesson: don't flash the mat first. */
  const [resuming, setResuming] = useState(false)
  const studentId = student?.id
  const stepParam = params.get("step")
  const partParam = Number(params.get("part")) || 1
  const matRef = useRef(mat)
  matRef.current = mat
  const stopsRef = useRef<NamazStop[]>([])
  /** The teacher's last move this page already made (or knew about). */
  const teacherMove = useRef<string | null>(null)

  /** The child is now at this spot: show it and save it. */
  const goTo = useCallback(
    (key: string, spot: NamazSpot) => {
      if (!studentId) return
      const place = moveTo(matRef.current?.place ?? null, key, spot, "child")
      setMat((m) => m && { ...m, place })
      void savePlace(studentId, place)
    },
    [studentId],
  )

  useEffect(() => {
    if (!studentId) return
    let gone = false
    void Promise.all([
      supabase.from("namaz_steps").select(NAMAZ_STEP_SELECT).order("order_index"),
      supabase.from("namaz_step_parts").select(NAMAZ_PART_SELECT).order("order_index"),
      loadMat(studentId),
    ]).then(([stepsRes, partsRes, loaded]) => {
      if (gone) return
      const stepRows = (stepsRes.data as NamazStep[]) || []
      const partRows = (partsRes.data as NamazStepPart[]) || []
      const byTeacher = loaded.place?.by === "teacher"
      if (byTeacher) teacherMove.current = loaded.place!.at
      // Open where the child stopped. A link to a part wins, but not over the teacher.
      const target = resumeAt(loaded.place, loaded.held, loaded.woven)
      const stop = flattenNamaz(stepRows, partRows).find((s) => stopKey(s) === target?.key)
      if (target && stop && (loaded.held || byTeacher || !stepParam)) {
        const place = moveTo(loaded.place, target.key, target, "child")
        loaded = { ...loaded, place }
        void savePlace(studentId, place)
        setResuming(true)
        router.replace(hrefOf(stop), { scroll: false })
      }
      setSteps(stepRows)
      setParts(partRows)
      setMat(loaded)
    })
    return () => {
      gone = true
    }
    // Once per visit: afterwards the child moves freely, back to the mat too.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [studentId])

  const stops = useMemo(() => flattenNamaz(steps, parts), [steps, parts])
  stopsRef.current = stops
  const woven = useMemo(() => new Set(mat?.woven), [mat?.woven])
  const index = stepParam ? findStop(stops, stepParam, partParam) : -1
  const openKey = index >= 0 ? stopKey(stops[index]) : null

  // The address bar changed the part (browser Back, a link): the place follows.
  useEffect(() => {
    if (!openKey) return
    setResuming(false)
    const place = matRef.current?.place ?? null
    if (place?.key !== openKey) goTo(openKey, spotOf(place, openKey))
  }, [openKey, goTo])

  // While Namaz is open, the teacher's changes arrive by themselves.
  const loaded = !!mat
  useEffect(() => {
    if (!studentId || !loaded) return
    return watchMat(studentId, (row) => {
      setMat((m) => m && mergeRow(studentId, m, row))
      const place = row.place
      if (place?.by !== "teacher" || place.at === teacherMove.current) return
      const stop = stopsRef.current.find((s) => stopKey(s) === place.key)
      if (!stop) return
      teacherMove.current = place.at
      followPlace(studentId, place)
      setMat((m) => m && { ...m, place })
      router.replace(hrefOf(stop), { scroll: false })
    })
  }, [studentId, loaded, router])

  const change = (next: Partial<NamazMat>, wovenKey?: string) => {
    if (!mat || !studentId) return
    setMat((m) => m && { ...m, ...next })
    void saveMat(studentId, { ...mat, ...next }, wovenKey)
  }

  const open = (i: number) => {
    const key = stopKey(stops[i])
    goTo(key, spotOf(mat?.place ?? null, key))
  }
  const openAt = (i: number) => {
    openedFromMat = true
    open(i)
    router.push(hrefOf(stops[i]), { scroll: false })
  }
  const exitToMat = () => {
    if (openedFromMat) {
      openedFromMat = false
      router.back()
    } else router.replace(BASE, { scroll: false })
  }

  if (studentLoading || (studentId && !mat) || (resuming && index < 0))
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
        key={openKey}
        stops={stops}
        index={index}
        palette={mat.palette}
        woven={woven}
        spot={mat.place?.spots[openKey!] ?? START}
        onSpot={(spot) => goTo(openKey!, spot)}
        known={mat.known[openKey!]}
        onWoven={(key) => !woven.has(key) && change({ woven: [...mat.woven, key] }, key)}
        onOpen={(i) => {
          open(i)
          router.replace(hrefOf(stops[i]), { scroll: false })
        }}
        onExit={exitToMat}
      />
    )
  }

  return (
    <NamazMatHome
      stops={stops}
      palette={mat.palette}
      woven={woven}
      onPalette={(palette) => change({ palette })}
      onOpen={openAt}
    />
  )
}
