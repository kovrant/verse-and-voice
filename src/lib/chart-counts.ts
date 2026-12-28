import { DESIGNS } from "@/lib/ramadan-chart"

export const CHART_ACTIONS = ["printed", "saved", "shared"] as const
/** Names the free dua PDFs are counted under, in the same table as the charts. */
export const DUA_DOWNLOADS = ["Duas in color", "Duas to color in"] as const

export type ChartAction = (typeof CHART_ACTIONS)[number]

/** One row of the `chart_count_totals()` database function. */
export interface ChartCountRow {
  action: ChartAction
  design: string
  today: number
  week: number
  total: number
}

/** Only our own button and design names get through; anything else is null. */
export function parseChartCount(body: unknown): { action: ChartAction; design: string } | null {
  if (!body || typeof body !== "object") return null
  const { action, design } = body as Record<string, unknown>
  const a = CHART_ACTIONS.find((x) => x === action)
  const d = DESIGNS.find((x) => x === design)
  if (a === "saved") {
    const file = DUA_DOWNLOADS.find((x) => x === design)
    if (file) return { action: a, design: file }
  }
  return a && d ? { action: a, design: d } : null
}

/** Sums per button, plus the design used most (null before the first tap). Dua PDFs are added up apart. */
export function summarizeChartCounts(all: ChartCountRow[]) {
  const isDua = (r: ChartCountRow) => DUA_DOWNLOADS.some((x) => x === r.design)
  const rows = all.filter((r) => !isDua(r))
  const lines = CHART_ACTIONS.map((action) => {
    const mine = rows.filter((r) => r.action === action)
    const sum = (key: "today" | "week" | "total") => mine.reduce((n, r) => n + r[key], 0)
    return { action, today: sum("today"), week: sum("week"), total: sum("total") }
  })
  const designs = new Map<string, number>()
  for (const r of rows) designs.set(r.design, (designs.get(r.design) ?? 0) + r.total)
  const top = [...designs].sort((a, b) => b[1] - a[1])[0]?.[0] ?? null
  const duas = { today: 0, week: 0, total: 0 }
  for (const r of all.filter(isDua)) {
    duas.today += r.today
    duas.week += r.week
    duas.total += r.total
  }
  return { lines, top, duas }
}
