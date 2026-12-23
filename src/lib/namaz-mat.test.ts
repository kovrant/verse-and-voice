import { describe, expect, it } from "vitest"

import { matMarkup, partOfPattern, PATTERN_NAMES } from "./namaz-mat"

const all = (count: number) => PATTERN_NAMES.map((_, k) => partOfPattern(k, count))

describe("partOfPattern", () => {
  it("gives each of the 14 parts its own pattern", () => {
    expect(all(14)).toEqual([...Array(14).keys()])
  })

  it("still uses every pattern, and only real parts, when the count changes", () => {
    expect(new Set(all(9)).size).toBe(9)
    expect(Math.max(...all(20))).toBeLessThan(20)
  })
})

describe("matMarkup", () => {
  it("draws unwoven parts faint, the next one pulsing and the fresh one weaving in", () => {
    const svg = matMarkup("forest", 14, (p) => p < 5, 5, 4)
    expect(svg.match(/namaz-todo/g)).toHaveLength(8)
    expect(svg.match(/namaz-next/g)).toHaveLength(1)
    expect(svg).toMatch(/data-part="4"[^>]*clip-path/)
  })
})
