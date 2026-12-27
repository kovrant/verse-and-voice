import { NextResponse } from "next/server"

import { parseChartCount } from "@/lib/chart-counts"
import { createSupabaseAdminClient } from "@/lib/supabase-admin"

/** Our own pages only: browsers always send Origin on a POST. */
function fromOurSite(request: Request) {
  try {
    return new URL(request.headers.get("origin") ?? "").host === request.headers.get("host")
  } catch {
    return false
  }
}

// POST /api/chart-count  { action, design }
// Public on purpose (the Ramadan chart needs no login). Adds 1 to a daily number
// and stores nothing about the visitor. The answer never says what happened.
export async function POST(request: Request) {
  const done = new NextResponse(null, { status: 204 })
  // Local and preview copies share the live database; don't count our own testing.
  if (process.env.VERCEL_ENV !== "production" || !fromOurSite(request)) return done

  const tap = parseChartCount(await request.json().catch(() => null))
  if (!tap) return done

  const { error } = await createSupabaseAdminClient().rpc("add_chart_count", {
    p_action: tap.action,
    p_design: tap.design,
  })
  if (error) console.error("chart-count:", error.message)
  return done
}
