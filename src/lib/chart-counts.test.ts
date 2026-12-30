import { describe, expect, it } from "vitest"

import { parseChartCount, summarizeChartCounts } from "./chart-counts"

describe("parseChartCount", () => {
  it("accepts our own button and design names and drops everything else sent", () => {
    expect(parseChartCount({ action: "saved", design: "Lantern", name: "Aisha" })).toEqual({
      action: "saved",
      design: "Lantern",
    })
  })

  it("counts a PDF download, but no other button for it", () => {
    expect(parseChartCount({ action: "saved", design: "Duas in color" })).toEqual({
      action: "saved",
      design: "Duas in color",
    })
    expect(parseChartCount({ action: "printed", design: "Duas in color" })).toBeNull()
  })

  it("counts the practice plan and letters game buttons and nothing else for them", () => {
    for (const tap of [
      { action: "printed", design: "Practice week" },
      { action: "saved", design: "Practice timer" },
      { action: "saved", design: "Letters game" },
    ])
      expect(parseChartCount({ ...tap, name: "Aisha" })).toEqual(tap)
    expect(parseChartCount({ action: "shared", design: "Practice week" })).toBeNull()
  })

  it("rejects anything not on the lists", () => {
    for (const bad of [
      null,
      "saved",
      [],
      {},
      { action: "saved" },
      { action: "deleted", design: "Lantern" },
      { action: "saved", design: "'; drop table students; --" },
      { action: ["saved"], design: "Lantern" },
      { action: "saved", design: "constructor" },
    ])
      expect(parseChartCount(bad)).toBeNull()
  })
})

describe("summarizeChartCounts", () => {
  it("keeps each other resource out of the chart numbers and on its own line", () => {
    const { lines, top, others } = summarizeChartCounts([
      { action: "saved", design: "Lantern", today: 1, week: 2, total: 3 },
      { action: "saved", design: "Duas in color", today: 4, week: 5, total: 60 },
      { action: "saved", design: "Duas to color in", today: 1, week: 1, total: 1 },
      { action: "saved", design: "Al-Fil in color", today: 0, week: 2, total: 2 },
      { action: "printed", design: "Practice week", today: 1, week: 1, total: 7 },
    ])
    expect(lines.find((l) => l.action === "printed")?.total).toBe(0)
    expect(lines.find((l) => l.action === "saved")?.total).toBe(3)
    expect(top).toBe("Lantern")
    expect(others).toEqual([
      { label: "Dua cards downloaded", today: 5, week: 6, total: 61 },
      { label: "Surah Al-Fil downloaded", today: 0, week: 2, total: 2 },
      { label: "Practice week printed", today: 1, week: 1, total: 7 },
      { label: "Practice timer started", today: 0, week: 0, total: 0 },
      { label: "Letters game played", today: 0, week: 0, total: 0 },
    ])
  })

  it("adds up designs per button and finds the favourite design", () => {
    const { lines, top } = summarizeChartCounts([
      { action: "saved", design: "Lantern", today: 1, week: 3, total: 5 },
      { action: "saved", design: "Moon", today: 0, week: 1, total: 6 },
      { action: "printed", design: "Lantern", today: 2, week: 2, total: 2 },
    ])
    expect(lines).toEqual([
      { action: "printed", today: 2, week: 2, total: 2 },
      { action: "saved", today: 1, week: 4, total: 11 },
      { action: "shared", today: 0, week: 0, total: 0 },
    ])
    expect(top).toBe("Lantern")
  })

  it("has no favourite before the first tap", () => {
    expect(summarizeChartCounts([]).top).toBeNull()
  })
})
