"use client"

import { ChevronRight } from "lucide-react"
import Link from "next/link"
import { useEffect, useMemo, useState } from "react"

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
import { type MatPalette, PALETTES } from "@/lib/namaz-mat"
import { setPartWoven } from "@/lib/namaz-progress"
import { supabase } from "@/lib/supabase"
import { toast } from "@/lib/toast"
import type { StudentGender } from "@/lib/utils"

interface MatRow {
  student_id: string
  palette: MatPalette
  woven: string[]
}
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
    label: next === -1 ? "Whole namaz learnt" : `On: ${stopLabel(stops[next])}`,
  }
}

/** Teacher's Namaz page: every current student and the part they are on. */
export function NamazStudentsCard({ stops }: { stops: NamazStop[] }) {
  const [students, setStudents] = useState<StudentRow[] | null>(null)
  const [mats, setMats] = useState<MatRow[]>([])
  const [error, setError] = useState("")

  useEffect(() => {
    void Promise.all([
      supabase.from("students").select("id, name, gender").eq("status", "Reading").order("name"),
      supabase.from("student_namaz_mat").select("student_id, palette, woven"),
    ]).then(([studentsRes, matsRes]) => {
      setStudents((studentsRes.data as StudentRow[]) || [])
      setMats((matsRes.data as MatRow[]) || [])
      setError((studentsRes.error ?? matsRes.error)?.message ?? "")
    })
  }, [])

  if (!students || stops.length === 0) return null

  return (
    <Card>
      <CardContent className="p-4">
        <h2 className="text-base font-semibold text-text-primary">Students</h2>
        <p className="mb-3 text-sm text-text-tertiary">
          The part each student is on. Open a student to see their mat or change it.
        </p>
        {error ? (
          <p className="text-sm text-red-600">Couldn&apos;t load their progress: {error}</p>
        ) : (
          <ul className="grid grid-cols-1 gap-2 sm:grid-cols-2 xl:grid-cols-3">
            {students.map((student) => {
              const woven = new Set(mats.find((m) => m.student_id === student.id)?.woven)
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
                        {count === 0 ? "Not started" : label}
                      </span>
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

/** Student page, Namaz tab: the child's mat, and the teacher's say over each part. */
export function StudentNamazPanel({ studentId }: { studentId: string }) {
  const [stops, setStops] = useState<NamazStop[] | null>(null)
  const [mat, setMat] = useState<Pick<MatRow, "palette" | "woven">>({
    palette: "forest",
    woven: [],
  })
  const [error, setError] = useState("")
  const [saving, setSaving] = useState<string | null>(null)
  const woven = useMemo(() => new Set(mat.woven), [mat.woven])

  useEffect(() => {
    void Promise.all([
      supabase.from("namaz_steps").select(NAMAZ_STEP_SELECT),
      supabase.from("namaz_step_parts").select(NAMAZ_PART_SELECT).order("order_index"),
      supabase
        .from("student_namaz_mat")
        .select("palette, woven")
        .eq("student_id", studentId)
        .maybeSingle(),
    ]).then(([stepsRes, partsRes, matRes]) => {
      setStops(
        flattenNamaz(
          (stepsRes.data as NamazStep[]) || [],
          (partsRes.data as NamazStepPart[]) || [],
        ),
      )
      const row = matRes.data as Pick<MatRow, "palette" | "woven"> | null
      if (row) setMat({ ...row, palette: row.palette in PALETTES ? row.palette : "forest" })
      setError((stepsRes.error ?? partsRes.error ?? matRes.error)?.message ?? "")
    })
  }, [studentId])

  async function mark(stop: NamazStop, learnt: boolean) {
    const partKey = stopKey(stop)
    setSaving(partKey)
    const res = await setPartWoven(studentId, partKey, learnt)
    setSaving(null)
    if (res.woven) setMat((m) => ({ ...m, woven: res.woven! }))
    else toast.error(res.error ?? "Couldn't save")
  }

  if (!stops) return <PageLoading variant="detail" />
  if (error)
    return <p className="text-sm text-red-600">Couldn&apos;t load the namaz progress: {error}</p>
  if (stops.length === 0)
    return <p className="text-sm text-text-tertiary">Add steps on the Namaz page first.</p>

  const { count, next, label } = progressOf(stops, woven)
  return (
    <div className="grid animate-fade-in-up items-start gap-6 md:grid-cols-[200px_minmax(0,1fr)]">
      <div className="mx-auto w-full max-w-[200px] space-y-3">
        <NamazMat palette={mat.palette} stops={stops} woven={woven} next={next} />
        <p className="text-center text-sm text-text-secondary">
          <span className="block font-semibold text-text-primary">
            {count} of {stops.length} parts
          </span>
          {label}
        </p>
      </div>

      <div>
        <p className="mb-3 text-sm text-text-tertiary">
          A part is learnt when the student finishes its lesson. You can mark one yourself after
          hearing it, or send it back for more practice.
        </p>
        <ol className="divide-y divide-card-border rounded-xl border border-card-border">
          {stops.map((stop, i) => {
            const learnt = woven.has(stopKey(stop))
            return (
              <li key={stopKey(stop)} className="flex items-center gap-3 px-3 py-2">
                <span className="w-5 text-right text-xs tabular-nums text-text-tertiary">
                  {i + 1}
                </span>
                <span className="min-w-0 flex-1 text-sm font-medium text-text-primary">
                  {stopLabel(stop)}
                  <span className="block text-xs font-normal text-text-tertiary">
                    {learnt ? "Learnt" : i === next ? "On this part now" : "Not yet"}
                  </span>
                </span>
                <Button
                  size="sm"
                  variant={learnt ? "ghost" : "outline"}
                  disabled={saving !== null}
                  onClick={() => void mark(stop, !learnt)}
                  aria-label={`${learnt ? "Practise again" : "Mark learnt"}: ${stopLabel(stop)}`}
                >
                  {saving === stopKey(stop) ? "Saving…" : learnt ? "Practise again" : "Mark learnt"}
                </Button>
              </li>
            )
          })}
        </ol>
      </div>
    </div>
  )
}
