"use client"

import { ChevronLeft, ChevronRight } from "lucide-react"

import { cn } from "@/lib/utils"

/**
 * A panel that slides over the screen from the left or right edge. Closed, only a
 * small labelled tab sticks out of the edge; clicking the tab opens or closes it.
 *
 * The panel stays mounted while closed (just slid away and hidden), so anything it
 * listens for — like the Qaida card shortcuts — keeps working. The parent must be
 * `relative` and clip overflow.
 */
export function EdgeDrawer({
  side,
  open,
  onToggle,
  label,
  icon,
  badge,
  children,
}: {
  side: "left" | "right"
  open: boolean
  onToggle: () => void
  label: string
  icon: React.ReactNode
  /** Small count shown on the tab, e.g. rules sent this class. */
  badge?: number
  children: React.ReactNode
}) {
  const left = side === "left"
  const Arrow = left === open ? ChevronLeft : ChevronRight
  return (
    <div
      className={cn(
        "absolute bottom-0 top-0 z-30 flex transition-[transform,visibility,box-shadow] duration-300 ease-out motion-reduce:transition-none",
        left ? "left-0" : "right-0",
        open
          ? "visible translate-x-0 shadow-2xl"
          : cn("invisible", left ? "-translate-x-full" : "translate-x-full"),
      )}
    >
      {children}
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={open}
        aria-label={`${open ? "Close" : "Open"} ${label}`}
        title={`${open ? "Close" : "Open"} ${label}`}
        className={cn(
          // `visible` keeps the tab showing while the closed panel is hidden.
          "visible absolute top-1/2 flex w-9 -translate-y-1/2 flex-col items-center gap-2 border border-border-primary bg-card-background py-3 text-text-secondary shadow-md transition-colors hover:text-primary",
          left ? "left-full rounded-r-xl border-l-0" : "right-full rounded-l-xl border-r-0",
        )}
      >
        {icon}
        <span className="text-xs font-semibold tracking-wide [writing-mode:vertical-rl]">
          {label}
        </span>
        {!!badge && (
          <span className="flex h-4 min-w-[16px] items-center justify-center rounded-full bg-primary px-1 text-[10px] font-bold text-primary-foreground">
            {badge}
          </span>
        )}
        <Arrow className="h-3.5 w-3.5" />
      </button>
    </div>
  )
}
