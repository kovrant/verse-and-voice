import { describe, expect, it } from "vitest"

import { parseChartCount, summarizeChartCounts } from "./chart-counts"

describe("parseChartCount", () => {
  it("accepts our own button and design names and drops everything else sent", () => {
    expect(parseChartCount({ action: "saved", design: "Lantern", name: "Aisha" })).toEqual({
      action: "saved",
      design: "Lantern",
    })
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
