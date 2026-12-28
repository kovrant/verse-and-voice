import { type MatPalette, PALETTES } from "@/lib/namaz-mat"
import { moveTo, type NamazHeld, type NamazKnown, type NamazPlace } from "@/lib/namaz-place"
import { supabase } from "@/lib/supabase"
import { ensureRealtimeAuth } from "@/lib/use-current-user"

/**
 * A child's prayer mat: which parts they have woven, and in which colours.
 * Saved to `student_namaz_mat` so it looks the same on every device and the
 * teacher can see it. This browser keeps a copy for when the network fails, and
 * remembers which parts haven't reached the account yet (`unsaved`). Only those
 * are added on top of the account's mat, so a part the teacher sends back for
 * more practice stays unwoven.
 * ponytail: one row per child. Two devices weaving in the same second could drop
 * a pattern; move to a row per part if that ever shows.
 */
export interface NamazMat {
  palette: MatPalette
  /** `stopKey`s of the parts learnt. */
  woven: string[]
  place: NamazPlace | null
  held: NamazHeld | null
  known: NamazKnown
}
export type NamazMatRow = NamazMat & { student_id: string; practised_at: string | null }
type LocalMat = Partial<NamazMat> & { unsaved?: string[]; placeUnsaved?: boolean }

export const NAMAZ_MAT_SELECT = "student_id, palette, woven, place, held, known, practised_at"

const key = (studentId: string) => `namaz:${studentId}:mat`
export const isPalette = (v: unknown): v is MatPalette => typeof v === "string" && v in PALETTES

function readLocal(studentId: string): LocalMat {
  try {
    return JSON.parse(localStorage.getItem(key(studentId)) ?? "{}") as LocalMat
  } catch {
    return {}
  }
}

function writeLocal(studentId: string, mat: LocalMat) {
  try {
    localStorage.setItem(key(studentId), JSON.stringify(mat))
  } catch {
    // private mode / blocked storage: the table still has it
  }
}

const fetchMat = (studentId: string) =>
  supabase
    .from("student_namaz_mat")
    .select(NAMAZ_MAT_SELECT)
    .eq("student_id", studentId)
    .maybeSingle<NamazMatRow>()

const join = (a: string[] | undefined, b: string[] | undefined) => [
  ...new Set([...(a ?? []), ...(b ?? [])]),
]

export async function loadMat(studentId: string): Promise<NamazMat> {
  const local = readLocal(studentId)
  const { data, error } = await fetchMat(studentId)
  // A move that never reached the account wins, unless the teacher has moved the child.
  const ownPlace = local.placeUnsaved && data?.place?.by !== "teacher"
  const mat: NamazMat = {
    palette: [data?.palette, local.palette].find(isPalette) ?? "forest",
    woven: error ? (local.woven ?? []) : join(data?.woven, local.unsaved),
    place: (error || ownPlace ? local.place : data?.place) ?? null,
    held: (error ? local.held : data?.held) ?? null,
    known: (error ? local.known : data?.known) ?? {},
  }
  // An earlier save failed: send it now, so the teacher sees it too.
  if (!error && local.unsaved?.length) void saveMat(studentId, mat)
  if (!error && ownPlace && mat.place) void savePlace(studentId, mat.place)
  else if (!error) writeLocal(studentId, { ...readLocal(studentId), ...mat, placeUnsaved: false })
  return mat
}

/** Save the child's mat; `wovenKey` is the part they just learnt, if that is what changed. */
export async function saveMat(
  studentId: string,
  mat: Pick<NamazMat, "palette" | "woven">,
  wovenKey?: string,
): Promise<void> {
  const before = readLocal(studentId)
  const unsaved = join(before.unsaved, wovenKey ? [wovenKey] : [])
  writeLocal(studentId, { ...before, palette: mat.palette, woven: mat.woven, unsaved })
  const { data, error } = await fetchMat(studentId)
  const failed =
    error ??
    (
      await supabase.from("student_namaz_mat").upsert({
        student_id: studentId,
        palette: mat.palette,
        woven: join(data?.woven, unsaved),
      })
    ).error
  if (failed) {
    console.warn("Prayer mat not saved to the account:", failed.message)
    return
  }
  const now = readLocal(studentId)
  writeLocal(studentId, { ...now, unsaved: now.unsaved?.filter((k) => !unsaved.includes(k)) })
}

let latestPlace: NamazPlace | null = null
let placeQueue = Promise.resolve()

/**
 * Save where the child is. Saves go one after another and skip to the newest, so
 * a slow connection can't put an older place on top of a newer one.
 */
export function savePlace(studentId: string, place: NamazPlace): Promise<void> {
  latestPlace = place
  writeLocal(studentId, { ...readLocal(studentId), place, placeUnsaved: true })
  placeQueue = placeQueue.then(async () => {
    if (latestPlace !== place) return
    const { error } = await supabase
      .from("student_namaz_mat")
      .upsert({ student_id: studentId, place, practised_at: place.at })
    if (error) console.warn("Namaz place not saved to the account:", error.message)
    else if (latestPlace === place)
      writeLocal(studentId, { ...readLocal(studentId), placeUnsaved: false })
  })
  return placeQueue
}

/** The child's screen follows a move the teacher made: that move is already saved. */
export function followPlace(studentId: string, place: NamazPlace) {
  latestPlace = place
  writeLocal(studentId, { ...readLocal(studentId), place, placeUnsaved: false })
}

/** What a changed row means for the child's open page. Their colours and place stay their own. */
export function mergeRow(studentId: string, mat: NamazMat, row: Partial<NamazMatRow>): NamazMat {
  return {
    ...mat,
    woven: row.woven ? join(row.woven, readLocal(studentId).unsaved) : mat.woven,
    held: row.held === undefined ? mat.held : row.held,
    known: row.known ?? mat.known,
  }
}

/** Teacher: change where the child is, what is kept open for them, or the lines they know. */
export async function setNamazRow(
  studentId: string,
  change: Partial<Pick<NamazMat, "place" | "held" | "known">>,
): Promise<string | null> {
  const { error } = await supabase
    .from("student_namaz_mat")
    .upsert({ student_id: studentId, ...change })
  return error?.message ?? null
}

/**
 * Every change to a child's row while this screen is open, whoever made it. Also
 * reads the row each time the connection (re)opens, for what was missed meanwhile.
 */
export function watchMat(studentId: string, onRow: (row: Partial<NamazMatRow>) => void) {
  let closed = false
  const channel = supabase.channel(`namaz-mat:${studentId}`).on(
    "postgres_changes",
    {
      event: "*",
      schema: "public",
      table: "student_namaz_mat",
      filter: `student_id=eq.${studentId}`,
    },
    (payload) => onRow(payload.new as Partial<NamazMatRow>),
  )
  // Row rules on postgres_changes use the login's JWT: attach it first.
  void ensureRealtimeAuth().finally(() => {
    if (closed) return
    channel.subscribe((status) => {
      if (status !== "SUBSCRIBED") return
      void fetchMat(studentId).then(({ data }) => {
        if (data && !closed) onRow(data)
      })
    })
  })
  return () => {
    closed = true
    void supabase.removeChannel(channel)
  }
}

/** Teacher: mark one part learnt, or send it back for more practice. Returns the saved list. */
export async function setPartWoven(
  studentId: string,
  partKey: string,
  learnt: boolean,
): Promise<{ row?: Partial<NamazMatRow>; error?: string }> {
  const { data, error } = await fetchMat(studentId)
  if (error) return { error: error.message }
  const others = (data?.woven ?? []).filter((k) => k !== partKey)
  const row: Partial<NamazMatRow> = { woven: learnt ? [...others, partKey] : others }
  // Learnt: the child is done here, so Namaz must not keep opening at it.
  if (learnt && data?.held?.key === partKey) row.held = null
  if (learnt && data?.place?.key === partKey)
    row.place = moveTo(data.place, partKey, { stage: 4, line: 0 }, "teacher")
  const saved = await supabase.from("student_namaz_mat").upsert({ student_id: studentId, ...row })
  return saved.error ? { error: saved.error.message } : { row }
}
