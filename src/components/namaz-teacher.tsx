"use client"

import { formatDistanceToNow } from "date-fns"
import { ChevronRight } from "lucide-react"
import Link from "next/link"
import { useCallback, useEffect, useMemo, useRef, useState } from "react"

import { NamazLesson } from "@/components/namaz-lesson"
import { NamazMat } from "@/components/namaz-mat"
import { PageLoading } from "@/components/page-loading"
import { StudentAvatar } from "@/components/student-avatar"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Progress } from "@/components/ui/progress"
import {
  flattenNamaz,
  NAMAZ_PART_SELECT,
  NAMAZ_STEP_SELECT,
  type NamazStep,
  type NamazStepPart,
  type NamazStop,
  stopKey,
  stopLabel,
} from "@/lib/namaz"
import {
  lineCount,
  moveTo,
  type NamazPlace,
  type NamazSpot,
  placeLabel,
  spotLabel,
  spotOf,
  START,
} from "@/lib/namaz-place"
import {
  isPalette,
  NAMAZ_MAT_SELECT,
  type NamazMat as Mat,
  type NamazMatRow,
  setNamazRow,
  setPartWoven,
  watchMat,
} from "@/lib/namaz-progress"
import { supabase } from "@/lib/supabase"
import { toast } from "@/lib/toast"
import { cn, type StudentGender } from "@/lib/utils"

interface StudentRow {
  id: string
  name: string
  gender: StudentGender | null
}

/** How far a child is: parts learnt, and the first one still to learn. */
function progressOf(stops: NamazStop[], woven: Set<string>) {
  const next = stops.findIndex((s) => !woven.has(stopKey(s)))
  return {
    count: stops.filter((s) => woven.has(stopKey(s))).length,
    next,
    label: next === -1 ? "Whole namaz learnt" : `Next: ${stopLabel(stops[next])}`,
  }
}

/** "5 minutes ago"; a tablet whose clock runs ahead reads as now, not as the future. */
const ago = (at: string) => {
  const then = new Date(at)
  return Date.now() - then.getTime() < 60_000
    ? "just now"
    : formatDistanceToNow(then, { addSuffix: true })
}

/** Teacher's Namaz page: every current student and the part they are on. */
export function NamazStudentsCard({ stops }: { stops: NamazStop[] }) {
  const [students, setStudents] = useState<StudentRow[] | null>(null)
  const [mats, setMats] = useState<NamazMatRow[]>([])
  const [error, setError] = useState("")

  useEffect(() => {
    void Promise.all([
      supabase.from("students").select("id, name, gender").eq("status", "Reading").order("name"),
      supabase.from("student_namaz_mat").select(NAMAZ_MAT_SELECT),
    ]).then(([studentsRes, matsRes]) => {
      setStudents((studentsRes.data as StudentRow[]) || [])
      setMats((matsRes.data as NamazMatRow[]) || [])
      setError((studentsRes.error ?? matsRes.error)?.message ?? "")
    })
  }, [])

  if (!students || stops.length === 0) return null

  return (
    <Card>
      <CardContent className="p-4">
        <h2 className="text-base font-semibold text-text-primary">Students</h2>
        <p className="mb-3 text-sm text-text-tertiary">
          Where each student is. Open a student to see their lesson or move them.
        </p>
        {error ? (
          <p className="text-sm text-red-600">Couldn&apos;t load their progress: {error}</p>
        ) : (
          <ul className="grid grid-cols-1 gap-2 sm:grid-cols-2 xl:grid-cols-3">
            {students.map((student) => {
              const mat = mats.find((m) => m.student_id === student.id)
              const woven = new Set(mat?.woven)
              const { count, label } = progressOf(stops, woven)
              return (
                <li key={student.id}>
                  <Link
                    href={`/teacher/students/${student.id}?tab=namaz`}
                    className="flex items-center gap-3 rounded-lg border border-card-border p-3 transition-colors hover:bg-background-gray-primary"
                  >
                    <span className="relative size-11 flex-shrink-0 overflow-hidden rounded-full">
                      <StudentAvatar
                        id={student.id}
                        name={student.name}
                        gender={student.gender}
                        sizes="44px"
                        initialClassName="text-base"
                      />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="flex items-baseline justify-between gap-2">
                        <span className="truncate text-sm font-semibold text-text-primary">
                          {student.name}
                        </span>
                        <span className="whitespace-nowrap text-xs tabular-nums text-text-tertiary">
                          {count} of {stops.length}
                        </span>
                      </span>
                      <span className="mb-1.5 block truncate text-xs text-text-tertiary">
                        {placeLabel(stops, mat?.place ?? null) ??
                          (count === 0 ? "Not started" : label)}
                      </span>
                      {mat?.practised_at && (
                        <span className="mb-1.5 block truncate text-xs text-text-tertiary">
                          Practised {ago(mat.practised_at)}
                        </span>
                      )}
                      <Progress value={(count / stops.length) * 100} className="h-1.5" />
                    </span>
                    <ChevronRight className="h-4 w-4 flex-shrink-0 text-icon-secondary" />
                  </Link>
                </li>
              )
            })}
          </ul>
        )}
      </CardContent>
    </Card>
  )
}

const EMPTY: Mat & { practised_at: string | null } = {
  palette: "forest",
  woven: [],
  place: null,
  held: null,
  known: {},
  practised_at: null,
}

/**
 * Student page, Namaz tab: the lesson exactly as the child sees it, open where
 * they are. The teacher can look around on their own, move the child, keep them
 * on one line, and decide what is learnt.
 */
export function StudentNamazPanel({ studentId, name }: { studentId: string; name: string }) {
  const [stops, setStops] = useState<NamazStop[] | null>(null)
  const [mat, setMat] = useState(EMPTY)
  const [error, setError] = useState("")
  const [saving, setSaving] = useState(false)
  /** Where the teacher is looking on their own; null follows the child. */
  const [look, setLook] = useState<({ key: string } & NamazSpot) | null>(null)
  /** The child's screen goes wherever the teacher goes. */
  const [lead, setLead] = useState(false)
  const woven = useMemo(() => new Set(mat.woven), [mat.woven])
  const matRef = useRef(mat)
  matRef.current = mat
  const first = name.split(" ")[0]

  const apply = useCallback((row: Partial<NamazMatRow>) => {
    setMat((m) => ({
      ...m,
      ...row,
      palette: isPalette(row.palette) ? row.palette : m.palette,
      known: row.known ?? m.known,
    }))
  }, [])

  useEffect(() => {
    void Promise.all([
      supabase.from("namaz_steps").select(NAMAZ_STEP_SELECT),
      supabase.from("namaz_step_parts").select(NAMAZ_PART_SELECT).order("order_index"),
      supabase
        .from("student_namaz_mat")
        .select(NAMAZ_MAT_SELECT)
        .eq("student_id", studentId)
        .maybeSingle<NamazMatRow>(),
    ]).then(([stepsRes, partsRes, matRes]) => {
      setStops(
        flattenNamaz(
          (stepsRes.data as NamazStep[]) || [],
          (partsRes.data as NamazStepPart[]) || [],
        ),
      )
      if (matRes.data) apply(matRes.data)
      setError((stepsRes.error ?? partsRes.error ?? matRes.error)?.message ?? "")
    })
    return watchMat(studentId, apply)
  }, [studentId, apply])

  /** Show the change at once, and take it back if it couldn't be saved. */
  async function change(next: Partial<Mat>) {
    const before = matRef.current
    apply(next)
    const failed = await setNamazRow(studentId, next)
    if (!failed) return
    toast.error(`Couldn't save: ${failed}`)
    const undo = Object.fromEntries(
      (Object.keys(next) as (keyof Mat)[]).map((k) => [k, before[k]]),
    ) as Partial<Mat>
    setMat((m) => ({ ...m, ...undo }))
  }

  async function mark(stop: NamazStop, learnt: boolean) {
    setSaving(true)
    const res = await setPartWoven(studentId, stopKey(stop), learnt)
    setSaving(false)
    if (res.row) apply(res.row)
    else toast.error(res.error ?? "Couldn't save")
  }

  if (!stops) return <PageLoading variant="detail" />
  if (error)
    return <p className="text-sm text-red-600">Couldn&apos;t load the namaz progress: {error}</p>
  if (stops.length === 0)
    return <p className="text-sm text-text-tertiary">Add steps on the Namaz page first.</p>

  const { count, next, label } = progressOf(stops, woven)
  const indexOf = (key?: string) => stops.findIndex((s) => stopKey(s) === key)
  const childIndex = indexOf(mat.place?.key)
  const childAt = placeLabel(stops, mat.place)
  // Following the child; before their first lesson, the part they would start with.
  const index = Math.max(look ? indexOf(look.key) : childIndex === -1 ? next : childIndex, 0)
  const stop = stops[index]
  const key = stopKey(stop)
  const spot: NamazSpot = look ?? mat.place?.spots[key] ?? START
  const lines = lineCount(stop)
  const line = Math.min(spot.line, Math.max(lines - 1, 0))
  const known = mat.known[key] ?? []
  const lineKnown = known.includes(line)
  const onLine = spot.stage === 2 && lines > 1
  const heldStop = stops[indexOf(mat.held?.key)]
  const heldHere =
    mat.held?.key === key &&
    mat.held.stage === spot.stage &&
    (spot.stage !== 2 || mat.held.line === line)

  const teacherMove = (partKey: string, to: NamazSpot): NamazPlace =>
    moveTo(mat.place, partKey, to, "teacher")
  const goTo = (partKey: string, to: NamazSpot) => {
    // The last slide is a celebration for the child; "Mark learnt" is how a teacher gives it.
    if (lead && to.stage < 4) {
      setLook(null)
      void change({ place: teacherMove(partKey, to) })
    } else setLook({ key: partKey, stage: to.stage, line: to.line })
  }
  const bring = () => {
    setLook(null)
    void change({ place: teacherMove(key, { stage: spot.stage, line }) })
  }

  return (
    <div className="grid animate-fade-in-up items-start gap-6 xl:grid-cols-[minmax(0,1fr)_340px]">
      <section className="min-w-0 space-y-3">
        <div className="rounded-xl border border-card-border p-4">
          <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-3">
            <div className="min-w-0">
              <p className="text-base font-semibold text-text-primary">
                {childAt ?? `${first} hasn't opened a lesson yet`}
              </p>
              <p className="text-sm text-text-tertiary">
                {mat.practised_at
                  ? `${first} practised ${ago(mat.practised_at)}`
                  : "Their place will show here and move as they practise."}
              </p>
            </div>
            <label className="flex cursor-pointer items-center gap-2 text-sm font-medium text-text-primary">
              <input
                type="checkbox"
                checked={lead}
                onChange={(e) => setLead(e.target.checked)}
                className="h-4 w-4 accent-[hsl(var(--primary))]"
              />
              Move {first}&apos;s screen with mine
            </label>
          </div>
          {mat.held && heldStop && (
            <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-900">
              <span>
                Namaz always opens at <b>{spotLabel(heldStop, mat.held)}</b>
              </span>
              <Button size="sm" variant="outline" onClick={() => void change({ held: null })}>
                Let {first} move on
              </Button>
            </div>
          )}
        </div>

        {/* The kids' colours and fonts, inside the teacher's page. */}
        <div
          data-portal="student"
          className="rounded-2xl border border-border bg-background p-3 font-[family-name:var(--font-body)] text-foreground [--font-ui:initial] sm:p-5"
        >
          <NamazLesson
            key={key}
            stops={stops}
            index={index}
            palette={mat.palette}
            woven={woven}
            spot={spot}
            onSpot={(to) => goTo(key, to)}
            known={known}
            onWoven={() => {}}
            onOpen={(i) => goTo(stopKey(stops[i]), START)}
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {look && (
            <>
              <Button size="sm" onClick={bring} disabled={spot.stage === 4}>
                Move {first} here
              </Button>
              <Button size="sm" variant="ghost" onClick={() => setLook(null)}>
                Back to {first}&apos;s place
              </Button>
            </>
          )}
          {onLine && (
            <Button
              size="sm"
              variant="outline"
              onClick={() =>
                void change({
                  known: {
                    ...mat.known,
                    [key]: lineKnown ? known.filter((l) => l !== line) : [...known, line],
                  },
                })
              }
            >
              {lineKnown ? `Practise line ${line + 1} again` : `${first} knows line ${line + 1}`}
            </Button>
          )}
          {!heldHere && spot.stage < 4 && (
            <Button
              size="sm"
              variant="outline"
              onClick={() => {
                const to = { stage: spot.stage, line }
                setLook(null)
                void change({ held: { key, ...to }, place: teacherMove(key, to) })
              }}
            >
              Keep {first} on {onLine ? "these words" : "this slide"}
            </Button>
          )}
        </div>
      </section>

      <aside className="space-y-4">
        <div className="mx-auto w-full max-w-[170px] space-y-3">
          <NamazMat palette={mat.palette} stops={stops} woven={woven} next={next} />
          <p className="text-center text-sm text-text-secondary">
            <span className="block font-semibold text-text-primary">
              {count} of {stops.length} parts
            </span>
            {label}
          </p>
        </div>
        <ol className="divide-y divide-card-border rounded-xl border border-card-border">
          {stops.map((s, i) => {
            const partKey = stopKey(s)
            const learnt = woven.has(partKey)
            const here = i === childIndex
            return (
              <li
                key={partKey}
                className={cn(
                  "flex items-center gap-2 py-1 pl-1 pr-2",
                  i === index && "bg-background-gray-primary",
                )}
              >
                <button
                  type="button"
                  onClick={() => goTo(partKey, spotOf(mat.place, partKey))}
                  aria-current={i === index ? "true" : undefined}
                  className="flex min-w-0 flex-1 items-center gap-3 rounded-lg px-2 py-1.5 text-left hover:bg-background-gray-primary"
                >
                  <span className="w-5 text-right text-xs tabular-nums text-text-tertiary">
                    {i + 1}
                  </span>
                  <span className="min-w-0 flex-1 text-sm font-medium text-text-primary">
                    {stopLabel(s)}
                    <span className="block text-xs font-normal text-text-tertiary">
                      {[learnt ? "Learnt" : !here && "Not yet", here && `${first} is here`]
                        .filter(Boolean)
                        .join(" · ")}
                    </span>
                  </span>
                </button>
                <Button
                  size="sm"
                  variant={learnt ? "ghost" : "outline"}
                  disabled={saving}
                  onClick={() => void mark(s, !learnt)}
                  aria-label={`${learnt ? "Practise again" : "Mark learnt"}: ${stopLabel(s)}`}
                >
                  {learnt ? "Practise again" : "Mark learnt"}
                </Button>
              </li>
            )
          })}
        </ol>
      </aside>
    </div>
  )
}
