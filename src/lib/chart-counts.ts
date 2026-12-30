import { DESIGNS } from "@/lib/ramadan-chart"

export const CHART_ACTIONS = ["printed", "saved", "shared"] as const
/** The free PDFs by file name, and what each is counted under in the same table as the charts. */
export const PDF_DOWNLOADS = {
  "duas-for-kids": {
    label: "Dua cards downloaded",
    color: "Duas in color",
    coloring: "Duas to color in",
  },
  "surah-al-fil": {
    label: "Surah Al-Fil downloaded",
    color: "Al-Fil in color",
    coloring: "Al-Fil to color in",
  },
} as const
const PDFS = Object.values(PDF_DOWNLOADS)
/**
 * The two buttons of the practice plan maker.
 * ponytail: the table only knows printed, saved and shared, so a started timer is stored as "saved".
 */
export const PRACTICE_TAPS = {
  week: { label: "Practice week printed", action: "printed", design: "Practice week" },
  timer: { label: "Practice timer started", action: "saved", design: "Practice timer" },
} as const
/** Play on the look-alike letters game, stored as "saved" for the same reason. */
export const LETTERS_GAME = {
  label: "Letters game played",
  action: "saved",
  design: "Letters game",
} as const
const TAPS = [...Object.values(PRACTICE_TAPS), LETTERS_GAME]
/** Everything counted besides the Ramadan chart: one dashboard line each. */
const OTHERS: { label: string; designs: string[] }[] = [
  ...PDFS.map((p) => ({ label: p.label, designs: [p.color, p.coloring] })),
  ...TAPS.map((p) => ({ label: p.label, designs: [p.design] })),
]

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
    const file = PDFS.flatMap((p) => [p.color, p.coloring]).find((x) => x === design)
    if (file) return { action: a, design: file }
  }
  if (a && TAPS.some((p) => p.action === a && p.design === design))
    return { action: a, design: design as string }
  return a && d ? { action: a, design: d } : null
}

/** Sums per button, plus the design used most (null before the first tap). Every other resource is added up apart. */
export function summarizeChartCounts(all: ChartCountRow[]) {
  const add = (mine: ChartCountRow[]) => {
    const sum = (key: "today" | "week" | "total") => mine.reduce((n, r) => n + r[key], 0)
    return { today: sum("today"), week: sum("week"), total: sum("total") }
  }
  const rows = all.filter((r) => !OTHERS.some((o) => o.designs.includes(r.design)))
  const lines = CHART_ACTIONS.map((action) => ({
    action,
    ...add(rows.filter((r) => r.action === action)),
  }))
  const designs = new Map<string, number>()
  for (const r of rows) designs.set(r.design, (designs.get(r.design) ?? 0) + r.total)
  const top = [...designs].sort((a, b) => b[1] - a[1])[0]?.[0] ?? null
  const others = OTHERS.map((o) => ({
    label: o.label,
    ...add(all.filter((r) => o.designs.includes(r.design))),
  }))
  return { lines, top, others }
}
