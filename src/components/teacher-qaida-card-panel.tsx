"use client"

import { ChevronLeft, ChevronRight, RotateCcw } from "lucide-react"
import { useEffect, useRef, useState } from "react"

import {
  crayonColors,
  KID_COLORS,
  QAIDA_CARDS,
  QAIDA_ORDER,
  QAIDA_PARTS,
  qaidaCardAt,
  type QaidaCardState,
  type QaidaEffect,
  qaidaIndex,
  type QaidaPart,
} from "@/lib/qaida-cards"
import { cn } from "@/lib/utils"

const EFFECTS: { kind: QaidaEffect; emoji: string; label: string; key: string }[] = [
  { kind: "stars", emoji: "⭐", label: "Stars", key: "Q" },
  { kind: "confetti", emoji: "🎉", label: "Confetti", key: "W" },
  { kind: "sparkle", emoji: "✨", label: "Sparkle", key: "E" },
  { kind: "mashallah", emoji: "🏅", label: "Masha'Allah", key: "R" },
  { kind: "wiggle", emoji: "👋", label: "Wiggle", key: "T" },
  { kind: "spotlight", emoji: "🔦", label: "Spotlight", key: "Y" },
]

const pad = (n: number) => String(n).padStart(2, "0")

/**
 * The teacher's live control desk for the Qaida card. Every change hands back the whole
 * new state; the caller broadcasts it, so the child's card always matches this one.
 *
 * Keyboard: ← → letter · F front · B back · Z zoom · 1–4 back parts · A all · X clear
 * · Q W E R T Y celebrations · C next colour · 0 reset. Ignored while typing in a field.
 */
export function TeacherQaidaCardPanel({
  state,
  onChange,
  live = false,
  className,
}: {
  state: QaidaCardState
  onChange: (next: QaidaCardState) => void
  /** The child is in the class and sees the card. */
  live?: boolean
  className?: string
}) {
  const index = qaidaIndex(state)
  const current = QAIDA_CARDS[QAIDA_ORDER[index]]
  const { tint, soft } = crayonColors(state.color)
  const [flash, setFlash] = useState<string | null>(null)

  // Every action reads the newest state through a ref, so the key handler never goes stale.
  const stateRef = useRef(state)
  stateRef.current = state
  const set = (patch: Partial<QaidaCardState>) => onChange({ ...stateRef.current, ...patch })
  const goTo = (i: number) => {
    const next = qaidaCardAt(stateRef.current, i)
    if (next) onChange(next)
  }
  const togglePart = (p: QaidaPart) => {
    const shown = stateRef.current.shown
    // Revealing a part only makes sense on the back.
    set({ side: "back", shown: shown.includes(p) ? shown.filter((x) => x !== p) : [...shown, p] })
  }
  const fire = (kind: QaidaEffect) => {
    set({ effect: { kind, id: Date.now() } })
    setFlash(kind)
  }
  const nextColor = () => {
    const i = KID_COLORS.indexOf(stateRef.current.color)
    set({ color: KID_COLORS[(i + 1) % KID_COLORS.length] })
  }
  const reset = () => set({ side: "front", shown: [], big: false })

  useEffect(() => {
    if (!flash) return
    const t = setTimeout(() => setFlash(null), 450)
    return () => clearTimeout(t)
  }, [flash])

  const actions = useRef<Record<string, () => void>>({})
  actions.current = {
    ArrowLeft: () => goTo(qaidaIndex(stateRef.current) - 1),
    ArrowRight: () => goTo(qaidaIndex(stateRef.current) + 1),
    f: () => set({ side: "front" }),
    b: () => set({ side: "back" }),
    z: () => set({ big: !stateRef.current.big, side: "front" }),
    a: () => set({ side: "back", shown: [...QAIDA_PARTS] }),
    x: () => set({ shown: [] }),
    c: nextColor,
    "0": reset,
    ...Object.fromEntries(QAIDA_PARTS.map((p, i) => [String(i + 1), () => togglePart(p)])),
    ...Object.fromEntries(EFFECTS.map((e) => [e.key.toLowerCase(), () => fire(e.kind)])),
  }

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey || e.repeat) return
      const t = e.target as HTMLElement | null
      if (t?.closest("input, textarea, select, [contenteditable='true']")) return
      const run = actions.current[e.key.length === 1 ? e.key.toLowerCase() : e.key]
      if (!run) return
      e.preventDefault()
      run()
    }
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  }, [])

  return (
    <aside
      aria-label="Qaida card controls"
      className={cn(
        "flex w-[340px] flex-shrink-0 flex-col overflow-y-auto border-l border-border-primary bg-card-background",
        className,
      )}
    >
      {/* Status bar */}
      <div className="sticky top-0 z-10 flex items-center justify-between border-b border-border-primary bg-card-background/95 px-4 py-2.5 backdrop-blur">
        <span className="font-mono text-[11px] font-semibold uppercase tracking-[0.18em] text-muted-foreground">
          Card control
        </span>
        <span
          className={cn(
            "flex items-center gap-1.5 rounded-full border px-2 py-0.5 font-mono text-[10px] font-bold uppercase tracking-wider",
            live
              ? "border-emerald-500/40 bg-emerald-500/10 text-emerald-500"
              : "border-amber-500/40 bg-amber-500/10 text-amber-500",
          )}
        >
          <Led on color={live ? "#10b981" : "#f59e0b"} pulse={live} />
          {live ? "Live" : "Standby"}
        </span>
      </div>

      <div className="flex flex-col gap-3 p-3">
        {/* Monitor: what the child is looking at, at a glance */}
        <div className="relative overflow-hidden rounded-xl border border-white/10 bg-[#0b0e14] p-3 text-white">
          <div
            aria-hidden
            className="pointer-events-none absolute inset-0 opacity-[0.07]"
            style={{
              backgroundImage:
                "linear-gradient(rgba(255,255,255,.6) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,.6) 1px, transparent 1px)",
              backgroundSize: "14px 14px",
            }}
          />
          <div className="relative flex items-center gap-3">
            <button
              type="button"
              onClick={() => goTo(index - 1)}
              disabled={index <= 0}
              aria-label="Previous letter"
              title="Previous letter (←)"
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-white/15 bg-white/5 hover:bg-white/10 disabled:opacity-25"
            >
              <ChevronLeft className="h-5 w-5" />
            </button>
            <div className="flex min-w-0 flex-1 items-center gap-3">
              <span
                lang="ar"
                className="flex h-14 w-14 shrink-0 items-center justify-center rounded-lg border text-4xl font-bold leading-none"
                style={{ borderColor: tint, color: tint, background: soft }}
              >
                <span className="font-arabic">{current.ch}</span>
              </span>
              <div className="min-w-0 leading-tight">
                <div className="font-mono text-[10px] uppercase tracking-[0.2em] text-white/50">
                  CH {pad(index + 1)}/{QAIDA_ORDER.length}
                </div>
                <div className="truncate text-lg font-semibold">{current.name}</div>
                <div className="font-mono text-[10px] uppercase tracking-wider text-white/50">
                  {state.side === "back" ? "Back" : "Front"}
                  {state.big ? " · Zoom" : ""} · {state.shown.length}/{QAIDA_PARTS.length} parts
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={() => goTo(index + 1)}
              disabled={index >= QAIDA_ORDER.length - 1}
              aria-label="Next letter"
              title="Next letter (→)"
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-white/15 bg-white/5 hover:bg-white/10 disabled:opacity-25"
            >
              <ChevronRight className="h-5 w-5" />
            </button>
          </div>
          {/* Progress through the 29 letters */}
          <div className="relative mt-3 flex gap-[2px]">
            {QAIDA_ORDER.map((key, i) => (
              <span
                key={key}
                className={cn(
                  "h-1.5 flex-1 rounded-[1px]",
                  i === index ? "bg-white" : i < index ? "bg-white/40" : "bg-white/10",
                )}
              />
            ))}
          </div>
        </div>

        <Module title="Letters" hint="← →">
          {/* Book order reads right to left, like the Qaida page. */}
          <div dir="rtl" className="grid grid-cols-10 gap-1">
            {QAIDA_ORDER.map((key, i) => {
              const c = QAIDA_CARDS[key]
              const on = state.card === key
              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => goTo(i)}
                  title={`${pad(i + 1)} · ${c.name}`}
                  className={cn(
                    "flex aspect-square items-center justify-center rounded-md border text-base font-bold transition-colors",
                    on
                      ? "border-primary bg-primary text-primary-foreground"
                      : "border-border-primary hover:border-primary/60 hover:bg-muted",
                  )}
                >
                  <span lang="ar" className="font-arabic leading-none">
                    {c.ch}
                  </span>
                </button>
              )
            })}
          </div>
        </Module>

        <Module title="Colour" hint="C" value={state.color}>
          <div className="grid grid-cols-8 gap-1.5">
            {KID_COLORS.map((c) => (
              <button
                key={c}
                type="button"
                aria-label={c}
                title={c}
                onClick={() => set({ color: c })}
                className={cn(
                  "aspect-square rounded-md ring-offset-2 ring-offset-card-background transition-transform hover:scale-110",
                  state.color === c && "ring-2 ring-foreground",
                )}
                style={{ background: crayonColors(c).tint }}
              />
            ))}
          </div>
        </Module>

        <Module title="View">
          <div className="flex gap-1.5">
            <div className="grid flex-1 grid-cols-2 rounded-lg border border-border-primary p-0.5">
              {(["front", "back"] as const).map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => set({ side: s })}
                  className={cn(
                    "flex items-center justify-center gap-1.5 rounded-md py-1.5 text-xs font-semibold uppercase tracking-wider transition-colors",
                    state.side === s
                      ? "bg-primary text-primary-foreground"
                      : "text-muted-foreground hover:text-foreground",
                  )}
                >
                  {s}
                  <Kbd inverted={state.side === s}>{s === "front" ? "F" : "B"}</Kbd>
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={() => set({ big: !state.big, side: "front" })}
              title="Make the letter bigger"
              className={cn(
                "flex items-center gap-1.5 rounded-lg border px-2.5 text-xs font-semibold uppercase tracking-wider",
                state.big
                  ? "border-primary/60 bg-primary/10 text-primary"
                  : "border-border-primary text-muted-foreground hover:text-foreground",
              )}
            >
              <Led on={state.big} />
              Zoom
              <Kbd>Z</Kbd>
            </button>
          </div>
        </Module>

        <Module title="Back of card" hint="1–4">
          <div className="flex flex-col divide-y divide-border-primary overflow-hidden rounded-lg border border-border-primary">
            {QAIDA_PARTS.map((p, i) => {
              const on = state.shown.includes(p)
              const part = current.parts[p]
              return (
                <button
                  key={p}
                  type="button"
                  role="switch"
                  aria-checked={on}
                  onClick={() => togglePart(p)}
                  className={cn(
                    "flex items-center gap-2.5 px-2.5 py-2 text-left transition-colors",
                    on ? "bg-primary/[0.07]" : "hover:bg-muted",
                  )}
                >
                  <span className="font-mono text-[10px] text-muted-foreground">{pad(i + 1)}</span>
                  <span className="min-w-0 flex-1">
                    <span
                      className={cn(
                        "block text-sm font-medium",
                        on ? "text-foreground" : "text-muted-foreground",
                      )}
                    >
                      {part.label}
                    </span>
                    <span className="block truncate text-[11px] text-muted-foreground/80">
                      {part.text}
                    </span>
                  </span>
                  <Switch on={on} />
                </button>
              )
            })}
          </div>
          <div className="grid grid-cols-2 gap-1.5">
            <DeskButton onClick={actions.current.a} kbd="A">
              All on
            </DeskButton>
            <DeskButton onClick={actions.current.x} kbd="X">
              Clear
            </DeskButton>
          </div>
        </Module>

        <Module title="FX" hint="Q–Y">
          <div className="grid grid-cols-3 gap-1.5">
            {EFFECTS.map((e) => (
              <button
                key={e.kind}
                type="button"
                onClick={() => fire(e.kind)}
                className={cn(
                  "relative flex flex-col items-center gap-1 rounded-lg border py-2.5 text-[11px] font-semibold transition-all active:scale-95",
                  flash === e.kind
                    ? "border-primary bg-primary/15 shadow-[0_0_0_3px_hsl(var(--primary)/0.25)]"
                    : "border-border-primary bg-muted/40 hover:border-primary/50",
                )}
              >
                <span className="absolute right-1.5 top-1.5">
                  <Kbd>{e.key}</Kbd>
                </span>
                <span className="text-2xl leading-none">{e.emoji}</span>
                {e.label}
              </button>
            ))}
          </div>
        </Module>

        <DeskButton onClick={reset} kbd="0">
          <RotateCcw className="h-3.5 w-3.5" />
          Reset card
        </DeskButton>

        <p className="px-1 pb-1 font-mono text-[10px] leading-relaxed text-muted-foreground">
          Keys work anywhere on this screen, except while typing in a box.
        </p>
      </div>
    </aside>
  )
}

/** Big round Prev / Next arrow beside the teacher's card preview. */
export function QaidaSlideButton({
  state,
  step,
  onChange,
}: {
  state: QaidaCardState
  step: -1 | 1
  onChange: (next: QaidaCardState) => void
}) {
  const next = qaidaCardAt(state, qaidaIndex(state) + step)
  const label = step < 0 ? "Previous letter" : "Next letter"
  const Icon = step < 0 ? ChevronLeft : ChevronRight
  return (
    <button
      type="button"
      onClick={() => next && onChange(next)}
      disabled={!next}
      aria-label={label}
      title={`${label} (${step < 0 ? "←" : "→"})`}
      className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full border border-border-primary bg-card-background shadow-sm hover:bg-muted disabled:opacity-30"
    >
      <Icon className="h-6 w-6" />
    </button>
  )
}

function Module({
  title,
  hint,
  value,
  children,
}: {
  title: string
  hint?: string
  value?: string
  children: React.ReactNode
}) {
  return (
    <section className="flex flex-col gap-2 rounded-xl border border-border-primary p-2.5">
      <header className="flex items-center gap-2">
        <h3 className="font-mono text-[10px] font-semibold uppercase tracking-[0.18em] text-muted-foreground">
          {title}
        </h3>
        {value && (
          <span className="font-mono text-[10px] uppercase tracking-wider text-foreground">
            · {value}
          </span>
        )}
        {hint && (
          <span className="ml-auto">
            <Kbd>{hint}</Kbd>
          </span>
        )}
      </header>
      {children}
    </section>
  )
}

function Kbd({ children, inverted }: { children: React.ReactNode; inverted?: boolean }) {
  return (
    <kbd
      className={cn(
        "rounded border px-1 py-px font-mono text-[9px] font-semibold leading-none",
        inverted
          ? "border-white/30 text-white/80"
          : "border-border-primary bg-background text-muted-foreground",
      )}
    >
      {children}
    </kbd>
  )
}

function Led({ on, color, pulse }: { on: boolean; color?: string; pulse?: boolean }) {
  const c = color ?? "hsl(var(--primary))"
  return (
    <span
      aria-hidden
      className={cn("inline-block h-1.5 w-1.5 shrink-0 rounded-full", pulse && "animate-pulse")}
      style={
        on
          ? { background: c, boxShadow: `0 0 6px ${c}` }
          : { background: "currentColor", opacity: 0.3 }
      }
    />
  )
}

function Switch({ on }: { on: boolean }) {
  return (
    <span
      aria-hidden
      className={cn(
        "relative h-4 w-7 shrink-0 rounded-full transition-colors",
        on ? "bg-primary" : "bg-muted-foreground/30",
      )}
    >
      <span
        className={cn(
          "absolute top-0.5 h-3 w-3 rounded-full bg-white shadow transition-all",
          on ? "left-[14px]" : "left-0.5",
        )}
      />
    </span>
  )
}

function DeskButton({
  onClick,
  kbd,
  children,
}: {
  onClick: () => void
  kbd: string
  children: React.ReactNode
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="flex items-center justify-center gap-1.5 rounded-lg border border-border-primary py-1.5 text-xs font-semibold uppercase tracking-wider text-muted-foreground hover:border-primary/50 hover:text-foreground"
    >
      {children}
      <Kbd>{kbd}</Kbd>
    </button>
  )
}
