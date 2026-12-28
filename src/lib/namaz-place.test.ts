import { describe, expect, it } from "vitest"

import type { NamazStop } from "./namaz"
import { moveTo, placeLabel, resumeAt, spotOf, START } from "./namaz-place"

const stop = (id: string, title: string, arabic: string): NamazStop => ({
  step: { id: "q", title: "Qiyam", order_index: 1, image_url: null, card_color: "#000" },
  part: { id, title, arabic_text: arabic, audio_url: null } as NamazStop["part"],
  stepIndex: 1,
  partIndex: 0,
  partCount: 2,
})
const stops = [
  stop(
    "sana",
    "Sana",
    "سُبْحَانَكَ اللّٰهُمَّ وَبِحَمْدِكَ، وَتَبَارَكَ اسْمُكَ، وَتَعَالَى جَدُّكَ، وَلَا إِلٰهَ غَيْرُكَ",
  ),
]
const say = { stage: 2 as const, line: 0 }

describe("namaz place", () => {
  it("says where the child is in words", () => {
    expect(placeLabel(stops, moveTo(null, "sana", say, "child"))).toBe("Sana · Say · line 1 of 4")
    expect(placeLabel(stops, moveTo(null, "sana", { stage: 1, line: 0 }, "child"))).toBe(
      "Sana · Read",
    )
    expect(placeLabel(stops, moveTo(null, "gone", say, "child"))).toBeNull()
    expect(placeLabel(stops, null)).toBeNull()
  })

  it("remembers each part, and starts a finished one again", () => {
    const place = moveTo(moveTo(null, "sana", say, "child"), "ruku", { stage: 4, line: 0 }, "child")
    expect(spotOf(place, "sana")).toEqual(say)
    expect(spotOf(place, "ruku")).toEqual(START)
  })

  it("reopens a learnt part only when the teacher put the child there", () => {
    expect(resumeAt(moveTo(null, "sana", say, "child"), null, ["sana"])).toBeNull()
    expect(resumeAt(moveTo(null, "sana", say, "teacher"), null, ["sana"])).toEqual({
      key: "sana",
      ...say,
    })
  })

  it("goes to the kept line even if the child went ahead", () => {
    const ahead = moveTo(null, "sana", { stage: 3, line: 0 }, "child")
    expect(resumeAt(ahead, { key: "sana", ...say }, [])).toEqual({ key: "sana", ...say })
  })
})
