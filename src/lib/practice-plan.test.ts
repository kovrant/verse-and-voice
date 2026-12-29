import { describe, expect, it } from "vitest"

import { MINUTES, planTitle, practicePlan, READING, type Reading } from "./practice-plan"

describe("practicePlan", () => {
  it("has four steps that add up to the chosen minutes, for every reading", () => {
    for (const reading of Object.keys(READING) as Reading[])
      for (const minutes of MINUTES) {
        const steps = practicePlan(reading, minutes)
        expect(steps).toHaveLength(4)
        expect(steps.reduce((sum, s) => sum + s.minutes, 0)).toBe(minutes)
      }
  })
  it("names the chart after the child, or 'My' when the name is empty", () => {
    expect(planTitle(" Maryam ")).toBe("Maryam’s Quran practice")
    expect(planTitle("  ")).toBe("My Quran practice")
  })
})
