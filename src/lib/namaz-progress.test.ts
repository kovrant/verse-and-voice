import { beforeEach, describe, expect, it, vi } from "vitest"

import { loadMat, saveMat, setPartWoven } from "./namaz-progress"

type Row = { student_id: string; palette?: string; woven?: string[] }
const db = vi.hoisted(() => ({ rows: {} as Record<string, Row>, down: false }))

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
    expect(await setPartWoven(CHILD, "a", false)).toEqual({ woven: ["b"] })
    expect(await loadMat(CHILD)).toEqual({ palette: "ocean", woven: ["b"] })

    // The child's open page still thinks "a" is woven.
    await saveMat(CHILD, { palette: "ocean", woven: ["a", "b", "c"] }, "c")
    expect(db.rows[CHILD].woven).toEqual(["b", "c"])
  })

  it("lets the teacher mark a part learnt without changing the child's colours", async () => {
    await saveMat(CHILD, { palette: "plum", woven: [] })
    await setPartWoven(CHILD, "a", true)
    await setPartWoven(CHILD, "a", true)
    expect(await loadMat(CHILD)).toEqual({ palette: "plum", woven: ["a"] })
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
