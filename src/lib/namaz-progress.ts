import { type MatPalette, PALETTES } from "@/lib/namaz-mat"
import { supabase } from "@/lib/supabase"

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
}
type LocalMat = Partial<NamazMat> & { unsaved?: string[] }

const key = (studentId: string) => `namaz:${studentId}:mat`
const isPalette = (v: unknown): v is MatPalette => typeof v === "string" && v in PALETTES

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
    .select("palette, woven")
    .eq("student_id", studentId)
    .maybeSingle()

const join = (a: string[] | undefined, b: string[] | undefined) => [
  ...new Set([...(a ?? []), ...(b ?? [])]),
]

export async function loadMat(studentId: string): Promise<NamazMat> {
  const local = readLocal(studentId)
  const { data, error } = await fetchMat(studentId)
  const mat = {
    palette: [data?.palette, local.palette].find(isPalette) ?? "forest",
    woven: error ? (local.woven ?? []) : join(data?.woven, local.unsaved),
  }
  // An earlier save failed: send it now, so the teacher sees it too.
  if (!error && local.unsaved?.length) void saveMat(studentId, mat)
  return mat
}

/** Save the child's mat; `wovenKey` is the part they just learnt, if that is what changed. */
export async function saveMat(studentId: string, mat: NamazMat, wovenKey?: string): Promise<void> {
  const unsaved = join(readLocal(studentId).unsaved, wovenKey ? [wovenKey] : [])
  writeLocal(studentId, { ...mat, unsaved })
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

/** Teacher: mark one part learnt, or send it back for more practice. Returns the saved list. */
export async function setPartWoven(
  studentId: string,
  partKey: string,
  learnt: boolean,
): Promise<{ woven?: string[]; error?: string }> {
  const { data, error } = await fetchMat(studentId)
  if (error) return { error: error.message }
  const others = ((data?.woven as string[] | undefined) ?? []).filter((k) => k !== partKey)
  const woven = learnt ? [...others, partKey] : others
  const saved = await supabase.from("student_namaz_mat").upsert({ student_id: studentId, woven })
  return saved.error ? { error: saved.error.message } : { woven }
}
