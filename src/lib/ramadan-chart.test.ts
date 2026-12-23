import { describe, expect, it } from "vitest"

import { chartSvg, chartTitle, DESIGNS, GOALS } from "./ramadan-chart"

const count = (s: string, part: string) => s.split(part).length - 1

describe("ramadan chart", () => {
  it("titles the chart for English, Arabic and missing names", () => {
    expect(chartTitle(" Zoya ")).toBe("Zoya’s Ramadan")
    expect(chartTitle("مریم")).toBe("Ramadan chart: مریم")
    expect(chartTitle("  ")).toBe("My Ramadan")
  })

  it.each(DESIGNS)("%s has 30 days and a circle per goal per day", (design) => {
    for (const n of [0, 1, 5]) {
      const goals = GOALS.slice(0, n)
      const svg = chartSvg(design, "Sage", "Zoya", goals)
      for (let d = 1; d <= 30; d++) expect(svg).toContain(`>${d}</text>`)
      // 30 days plus the key
      for (const g of goals) expect(count(svg, `stroke="${g.color}"`)).toBe(31)
      expect(svg).not.toMatch(/NaN|undefined/)
    }
  })

  it("never lets a typed name or goal become markup", () => {
    const svg = chartSvg("Branch", "Sky", "<img src=x>", [{ label: '"><b>', color: "#000000" }])
    expect(svg).not.toContain("<img")
    expect(svg).not.toContain("<b>")
  })
})
