"use client"

import { useEffect, useState } from "react"

import { Card } from "@/components/ui/card"
import { type ChartCountRow, summarizeChartCounts } from "@/lib/chart-counts"
import { supabase } from "@/lib/supabase"

const LABEL = { printed: "printed", saved: "saved", shared: "shared" }

/** How often parents use the free Ramadan chart and download the dua cards. */
export function ChartCountsCard() {
  const [rows, setRows] = useState<ChartCountRow[] | null>(null)
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    let active = true
    void supabase.rpc("chart_count_totals").then(({ data, error }) => {
      if (!active) return
      if (error) setFailed(true)
      else setRows((data as ChartCountRow[]) ?? [])
    })
    return () => {
      active = false
    }
  }, [])

  const { lines, top, duas } = summarizeChartCounts(rows ?? [])

  return (
    <Card className="p-5">
      <p className="font-semibold leading-6 tracking-[-0.2px] text-text-primary">Free resources</p>
      <p className="text-sm text-text-tertiary">Taps by parents on the website</p>
      {failed ? (
        <p className="py-6 text-center text-sm text-text-tertiary">
          Couldn&apos;t load the numbers. Refresh the page to try again.
        </p>
      ) : (
        <table className="mt-4 w-full text-sm tabular-nums">
          <thead>
            <tr className="text-text-tertiary">
              <th className="pb-2 text-left font-normal">
                <span className="sr-only">Button</span>
              </th>
              <th className="pb-2 text-right font-normal">Today</th>
              <th className="pb-2 text-right font-normal">7 days</th>
              <th className="pb-2 text-right font-normal">Total</th>
            </tr>
          </thead>
          <tbody>
            {[
              ...lines.map((l) => ({ ...l, label: `Chart ${LABEL[l.action]}` })),
              { ...duas, action: "duas", label: "Dua cards downloaded" },
            ].map((l) => (
              <tr key={l.action} className="border-t border-border-primary text-text-primary">
                <th className="py-2.5 text-left font-medium">{l.label}</th>
                {[l.today, l.week, l.total].map((n, i) => (
                  <td key={i} className="py-2.5 text-right last:font-semibold">
                    {rows ? n.toLocaleString() : "…"}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      )}
      {top && (
        <p className="mt-2 border-t border-border-primary pt-3 text-sm text-text-tertiary">
          Most used chart design: <span className="font-medium text-text-primary">{top}</span>
        </p>
      )}
    </Card>
  )
}
