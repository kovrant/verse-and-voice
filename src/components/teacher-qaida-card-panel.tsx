"use client"

import { ChevronLeft, ChevronRight, Eye, EyeOff, Maximize2, RotateCcw } from "lucide-react"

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

const EFFECTS: { kind: QaidaEffect; emoji: string; label: string }[] = [
  { kind: "stars", emoji: "⭐", label: "Stars" },
  { kind: "confetti", emoji: "🎉", label: "Confetti" },
  { kind: "sparkle", emoji: "✨", label: "Sparkle" },
  { kind: "mashallah", emoji: "🏅", label: "Masha'Allah" },
  { kind: "wiggle", emoji: "👋", label: "Wiggle" },
  { kind: "spotlight", emoji: "🔦", label: "Spotlight" },
]

/**
 * The teacher's live controls for the Qaida card. Every change hands back the whole
 * new state; the caller broadcasts it, so the child's card always matches this one.
 */
export function TeacherQaidaCardPanel({
  state,
  onChange,
  className,
}: {
  state: QaidaCardState
  onChange: (next: QaidaCardState) => void
  className?: string
}) {
  const set = (patch: Partial<QaidaCardState>) => onChange({ ...state, ...patch })
  const index = qaidaIndex(state)
  const current = QAIDA_CARDS[QAIDA_ORDER[index]]
  const goTo = (i: number) => {
    const next = qaidaCardAt(state, i)
    if (next) onChange(next)
  }
  const togglePart = (p: QaidaPart) =>
    set({
      side: "back", // revealing a part only makes sense on the back
      shown: state.shown.includes(p) ? state.shown.filter((x) => x !== p) : [...state.shown, p],
    })

  return (
    <aside
      aria-label="Qaida card controls"
      className={cn(
        "flex w-80 flex-shrink-0 flex-col gap-5 overflow-y-auto border-l border-border-primary bg-card-background p-4",
        className,
      )}
    >
      <Section title="Card">
        <div className="flex items-center gap-2">
          <PanelButton
            onClick={() => goTo(index - 1)}
            disabled={index <= 0}
            title="Previous letter"
          >
            <ChevronLeft className="h-5 w-5" />
          </PanelButton>
          <div className="flex-1 text-center leading-tight">
            <div className="text-sm font-semibold">{current.name}</div>
            <div className="text-xs text-muted-foreground">
              {index + 1} of {QAIDA_ORDER.length}
            </div>
          </div>
          <PanelButton
            onClick={() => goTo(index + 1)}
            disabled={index >= QAIDA_ORDER.length - 1}
            title="Next letter"
          >
            <ChevronRight className="h-5 w-5" />
          </PanelButton>
        </div>
        {/* Book order reads right to left, like the Qaida page. */}
        <div dir="rtl" className="grid grid-cols-6 gap-1.5">
          {QAIDA_ORDER.map((key, i) => {
            const c = QAIDA_CARDS[key]
            return (
              <button
                key={key}
                type="button"
                onClick={() => goTo(i)}
                className={cn(
                  "flex aspect-square items-center justify-center rounded-lg border text-xl font-bold",
                  state.card === key
                    ? "border-primary bg-primary/10 text-primary"
                    : "border-border-primary hover:bg-muted",
                )}
                title={c.name}
              >
                <span lang="ar" className="font-arabic">
                  {c.ch}
                </span>
              </button>
            )
          })}
        </div>
      </Section>

      <Section title="Colour">
        <div className="grid grid-cols-8 gap-1.5">
          {KID_COLORS.map((c) => (
            <button
              key={c}
              type="button"
              aria-label={c}
              title={c}
              onClick={() => set({ color: c })}
              className={cn(
                "aspect-square rounded-full border-2 transition-transform hover:scale-110",
                state.color === c ? "scale-110 border-foreground" : "border-transparent",
              )}
              style={{ background: crayonColors(c).tint }}
            />
          ))}
        </div>
      </Section>

      <Section title="Card side">
        <div className="grid grid-cols-3 gap-2">
          <PanelButton active={state.side === "front"} onClick={() => set({ side: "front" })}>
            Letter
          </PanelButton>
          <PanelButton active={state.side === "back"} onClick={() => set({ side: "back" })}>
            Back
          </PanelButton>
          <PanelButton
            active={state.big}
            onClick={() => set({ big: !state.big, side: "front" })}
            title="Make the letter bigger"
          >
            <Maximize2 className="mr-1 h-3.5 w-3.5" />
            Big
          </PanelButton>
        </div>
      </Section>

      <Section title="Show on the back">
        <div className="flex flex-col gap-1.5">
          {QAIDA_PARTS.map((p) => {
            const on = state.shown.includes(p)
            return (
              <button
                key={p}
                type="button"
                onClick={() => togglePart(p)}
                className={cn(
                  "flex items-center justify-between rounded-lg border px-3 py-2 text-left text-sm font-medium",
                  on
                    ? "border-primary bg-primary/10 text-primary"
                    : "border-border-primary text-muted-foreground hover:bg-muted",
                )}
              >
                <span className="min-w-0">
                  <span className="block">{current.parts[p].label}</span>
                  <span className="block truncate text-xs font-normal opacity-80">
                    {current.parts[p].text}
                  </span>
                </span>
                {on ? (
                  <Eye className="h-4 w-4 shrink-0" />
                ) : (
                  <EyeOff className="h-4 w-4 shrink-0" />
                )}
              </button>
            )
          })}
          <div className="grid grid-cols-2 gap-2 pt-1">
            <PanelButton onClick={() => set({ side: "back", shown: [...QAIDA_PARTS] })}>
              Show all
            </PanelButton>
            <PanelButton onClick={() => set({ shown: [] })}>Hide all</PanelButton>
          </div>
        </div>
      </Section>

      <Section title="Celebrate">
        <div className="grid grid-cols-3 gap-2">
          {EFFECTS.map((e) => (
            <button
              key={e.kind}
              type="button"
              onClick={() => set({ effect: { kind: e.kind, id: Date.now() } })}
              className="flex flex-col items-center gap-1 rounded-lg border border-border-primary py-2 text-xs font-medium hover:bg-muted active:scale-95"
            >
              <span className="text-2xl leading-none">{e.emoji}</span>
              {e.label}
            </button>
          ))}
        </div>
      </Section>

      <PanelButton
        onClick={() => set({ side: "front", shown: [], big: false })}
        title="Back to the plain letter"
      >
        <RotateCcw className="mr-1 h-3.5 w-3.5" />
        Reset card
      </PanelButton>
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
      title={label}
      className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full border border-border-primary bg-card-background shadow-sm hover:bg-muted disabled:opacity-30"
    >
      <Icon className="h-6 w-6" />
    </button>
  )
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="flex flex-col gap-2">
      <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
        {title}
      </h3>
      {children}
    </section>
  )
}

function PanelButton({
  active,
  onClick,
  title,
  disabled,
  children,
}: {
  active?: boolean
  onClick: () => void
  title?: string
  disabled?: boolean
  children: React.ReactNode
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      title={title}
      aria-label={title}
      disabled={disabled}
      className={cn(
        "flex items-center justify-center rounded-lg border px-2 py-2 text-sm font-medium disabled:pointer-events-none disabled:opacity-40",
        active
          ? "border-primary bg-primary/10 text-primary"
          : "border-border-primary hover:bg-muted",
      )}
    >
      {children}
    </button>
  )
}
