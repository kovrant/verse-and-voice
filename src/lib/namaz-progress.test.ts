import { beforeEach, describe, expect, it, vi } from "vitest"

import { moveTo, resumeAt } from "./namaz-place"
import { loadMat, mergeRow, saveMat, savePlace, setNamazRow, setPartWoven } from "./namaz-progress"

type Row = { student_id: string; palette?: string; woven?: string[] } & Record<string, unknown>
const db = vi.hoisted(() => ({ rows: {} as Record<string, Row>, down: false }))

vi.mock("@/lib/use-current-user", () => ({ ensureRealtimeAuth: async () => {} }))
vi.mock("@/lib/supabase", () => ({
  supabase: {
    from: () => ({
      select: () => ({
        eq: (_: string, id: string) => ({
          maybeSingle: async () =>
            db.down
              ? { data: null, error: { message: "offline" } }
              : { data: db.rows[id] ?? null, error: null },
        }),
      }),
      upsert: async (row: Row) => {
        if (db.down) return { error: { message: "offline" } }
        db.rows[row.student_id] = { palette: "forest", ...db.rows[row.student_id], ...row }
        return { error: null }
      },
    }),
  },
}))

const CHILD = "child-1"
const settle = () => new Promise((r) => setTimeout(r, 0))

beforeEach(() => {
  const store: Record<string, string> = {}
  vi.stubGlobal("localStorage", {
    getItem: (k: string) => store[k] ?? null,
    setItem: (k: string, v: string) => void (store[k] = v),
  })
  vi.spyOn(console, "warn").mockImplementation(() => {})
  db.rows = {}
  db.down = false
})

describe("prayer mat saving", () => {
  it("keeps a part the teacher sent back unwoven, even as the child learns the next one", async () => {
    await saveMat(CHILD, { palette: "ocean", woven: ["a"] }, "a")
    await saveMat(CHILD, { palette: "ocean", woven: ["a", "b"] }, "b")
    expect(await setPartWoven(CHILD, "a", false)).toEqual({ row: { woven: ["b"] } })
    expect(await loadMat(CHILD)).toMatchObject({ palette: "ocean", woven: ["b"] })

    // The child's open page still thinks "a" is woven.
    await saveMat(CHILD, { palette: "ocean", woven: ["a", "b", "c"] }, "c")
    expect(db.rows[CHILD].woven).toEqual(["b", "c"])
  })

  it("lets the teacher mark a part learnt without changing the child's colours", async () => {
    await saveMat(CHILD, { palette: "plum", woven: [] })
    await setPartWoven(CHILD, "a", true)
    await setPartWoven(CHILD, "a", true)
    expect(await loadMat(CHILD)).toMatchObject({ palette: "plum", woven: ["a"] })
  })

  it("keeps a part woven offline and sends it on the next load", async () => {
    db.down = true
    await saveMat(CHILD, { palette: "forest", woven: ["a"] }, "a")
    expect((await loadMat(CHILD)).woven).toEqual(["a"])
    expect(await setPartWoven(CHILD, "a", true)).toEqual({ error: "offline" })

    db.down = false
    expect((await loadMat(CHILD)).woven).toEqual(["a"])
    await settle()
    expect(db.rows[CHILD].woven).toEqual(["a"])
  })
})

describe("place in a lesson", () => {
  const say = (line: number) => ({ stage: 2 as const, line })

  it("opens at the same words next time, on another device too", async () => {
    await savePlace(CHILD, moveTo(null, "sana", say(0), "child"))
    localStorage.setItem(`namaz:${CHILD}:mat`, "{}")
    const mat = await loadMat(CHILD)
    expect(resumeAt(mat.place, mat.held, mat.woven)).toEqual({ key: "sana", ...say(0) })
    expect(db.rows[CHILD].practised_at).toBe(mat.place!.at)
  })

  it("keeps only the newest of several quick moves", async () => {
    const a = moveTo(null, "sana", say(0), "child")
    const b = moveTo(a, "sana", say(1), "child")
    await Promise.all([savePlace(CHILD, a), savePlace(CHILD, b)])
    expect(db.rows[CHILD].place).toEqual(b)
  })

  it("sends a move made offline on the next load", async () => {
    await saveMat(CHILD, { palette: "rose", woven: [] })
    db.down = true
    await savePlace(CHILD, moveTo(null, "sana", say(1), "child"))
    db.down = false
    expect((await loadMat(CHILD)).place?.spots.sana).toEqual(say(1))
    await settle()
    expect(db.rows[CHILD]).toMatchObject({ palette: "rose", place: { key: "sana" } })
  })

  it("lets the teacher's move win over one the child made offline", async () => {
    db.down = true
    await savePlace(CHILD, moveTo(null, "sana", say(3), "child"))
    db.down = false
    await setNamazRow(CHILD, { place: moveTo(null, "ruku", say(0), "teacher") })
    expect((await loadMat(CHILD)).place?.key).toBe("ruku")
  })

  it("stops opening a part once the teacher marks it learnt", async () => {
    await setNamazRow(CHILD, {
      place: moveTo(null, "sana", say(0), "teacher"),
      held: { key: "sana", ...say(0) },
    })
    await setPartWoven(CHILD, "sana", true)
    const mat = await loadMat(CHILD)
    expect(mat.held).toBeNull()
    expect(resumeAt(mat.place, mat.held, mat.woven)).toBeNull()
  })

  it("merges the teacher's changes without touching the child's colours or place", async () => {
    await saveMat(CHILD, { palette: "plum", woven: ["a"] }, "a")
    const mat = { ...(await loadMat(CHILD)), place: moveTo(null, "sana", say(1), "child") }
    const merged = mergeRow(CHILD, mat, {
      palette: "rose",
      woven: [],
      known: { sana: [0] },
      held: null,
    })
    expect(merged).toMatchObject({
      palette: "plum",
      woven: [],
      known: { sana: [0] },
      place: mat.place,
    })
  })
})
