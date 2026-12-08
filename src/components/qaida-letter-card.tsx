"use client"

import { Star } from "lucide-react"
import { useEffect, useRef, useState } from "react"
import { createPortal } from "react-dom"

import {
  crayonColors,
  QAIDA_CARDS,
  QAIDA_PARTS,
  type QaidaCardState,
  type QaidaEffect,
} from "@/lib/qaida-cards"
import { playTajweedChime } from "@/lib/tajweed/audio-chime"

const NASKH = "var(--font-naskh), 'Noto Naskh Arabic', var(--font-arabic), serif"

/** How long each one-shot effect stays on screen. */
const EFFECT_MS: Record<QaidaEffect, number> = {
  stars: 1400,
  confetti: 4200,
  sparkle: 2000,
  mashallah: 2600,
  wiggle: 1500,
  spotlight: 4500,
}

/**
 * One live Qaida letter card, fully controlled by the teacher's broadcast state:
 * colour, side, revealed parts, zoom and one-shot effects. The student only watches.
 * Flip layout adapted from the shelved flash card (commit 5d0ea0a).
 *
 * `preview` (teacher side) keeps every effect inside the card, so confetti and the
 * spotlight don't cover the teacher's control panel, and stays silent.
 */
export function QaidaLetterCard({
  state,
  preview = false,
}: {
  state: QaidaCardState
  preview?: boolean
}) {
  const card = QAIDA_CARDS[state.card] ?? QAIDA_CARDS.alif
  const { tint, soft, ink } = crayonColors(state.color)
  const flipped = state.side === "back"
  const active = useEffectPlayer(state.effect, preview)

  return (
    <div
      className="relative"
      style={{ width: "min(440px, 90vw, calc((100dvh - 10rem) * 0.8))", aspectRatio: "440 / 550" }}
    >
      <div className={`h-full w-full ${active === "wiggle" ? "qaida-wiggle" : ""}`}>
        {/* Keyed by letter so each new card pops in, like a fresh card being dealt. */}
        <div
          key={card.key}
          className="celebrate-pop h-full w-full"
          style={{ perspective: "1400px", containerType: "inline-size" }}
        >
          <div
            className="relative h-full w-full transition-transform duration-[600ms] ease-in-out motion-reduce:transition-none"
            style={{
              transformStyle: "preserve-3d",
              transform: flipped ? "rotateY(180deg)" : "rotateY(0deg)",
            }}
          >
            {/* Front: the letter */}
            <div
              className="absolute inset-0 flex items-center justify-center overflow-hidden rounded-[28px] border-2 bg-card shadow-soft-lg transition-colors duration-500"
              style={{ backfaceVisibility: "hidden", borderColor: tint }}
            >
              <span
                aria-hidden
                className={`absolute aspect-square w-[62%] rounded-full transition-colors duration-500 ${
                  active === "sparkle" ? "qaida-glow" : "opacity-40"
                }`}
                style={{ background: tint, filter: "blur(44px)" }}
              />
              <span
                dir="rtl"
                lang="ar"
                className="relative pb-6 font-bold leading-none transition-all duration-500"
                style={{
                  fontFamily: NASKH,
                  fontSize: state.big ? "clamp(220px, 82cqw, 440px)" : "clamp(160px, 56cqw, 300px)",
                  color: ink,
                }}
              >
                {card.ch}
              </span>
            </div>

            {/* Back: the parts the teacher has revealed */}
            <div
              className="absolute inset-0 flex flex-col gap-4 overflow-hidden rounded-[28px] border-2 p-[7cqw] shadow-soft-lg transition-colors duration-500"
              style={{
                backfaceVisibility: "hidden",
                transform: "rotateY(180deg)",
                borderColor: tint,
                background: `linear-gradient(160deg, ${soft}, transparent 70%), hsl(var(--card))`,
              }}
            >
              <span
                dir="rtl"
                lang="ar"
                className="self-center text-[22cqw] font-bold leading-[1.15]"
                style={{ fontFamily: NASKH, color: ink }}
              >
                {card.ch}
              </span>
              {state.shown.length === 0 ? (
                <p className="m-auto text-center font-heading text-[6cqw] font-bold text-muted-foreground">
                  Listen to your teacher 👂
                </p>
              ) : (
                <div className="flex flex-1 flex-col justify-center gap-[4cqw]">
                  {QAIDA_PARTS.filter((p) => state.shown.includes(p)).map((p) => {
                    const part = card.parts[p]
                    return (
                      <div key={p} className="celebrate-pop flex items-center gap-3">
                        <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                          <span
                            className="text-[3.2cqw] font-extrabold uppercase tracking-[0.1em]"
                            style={{ color: ink }}
                          >
                            {part.label}
                          </span>
                          <span className="text-[4.6cqw] font-semibold leading-snug text-foreground">
                            {part.text}
                          </span>
                        </div>
                        {part.ar && (
                          <span
                            dir="rtl"
                            lang="ar"
                            className="shrink-0 text-[9cqw] font-bold leading-none"
                            style={{ fontFamily: NASKH, color: ink }}
                          >
                            {part.ar}
                          </span>
                        )}
                      </div>
                    )
                  })}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Effects that live on the card */}
      {active === "stars" && <StarBurst />}
      {active === "mashallah" && (
        <div className="pointer-events-none absolute inset-0 z-10 flex items-center justify-center">
          <span
            className="medal-drop rounded-full border-4 border-white px-7 py-3 font-heading text-[clamp(22px,6vw,34px)] font-extrabold text-white shadow-2xl"
            style={{ background: "hsl(var(--kid-saffron))" }}
          >
            Masha&apos;Allah! 🏅
          </span>
        </div>
      )}
      {active === "confetti" && <Confetti contained={preview} />}
      {active === "spotlight" && <Spotlight contained={preview} />}
    </div>
  )
}

/**
 * Plays each effect once per new id. The id seen at mount is skipped, so a card that
 * remounts (PDF ↔ cards) doesn't replay the last celebration.
 */
function useEffectPlayer(effect: QaidaCardState["effect"], silent: boolean) {
  const [active, setActive] = useState<QaidaEffect | null>(null)
  const seen = useRef(effect?.id ?? null)
  const id = effect?.id ?? null
  const kind = effect?.kind ?? null

  useEffect(() => {
    if (id === null || kind === null || id === seen.current) return
    seen.current = id
    setActive(kind)
    if (!silent && (kind === "stars" || kind === "mashallah" || kind === "confetti")) {
      playTajweedChime()
    }
    const t = setTimeout(() => setActive(null), EFFECT_MS[kind])
    return () => clearTimeout(t)
  }, [id, kind, silent])

  return active
}

const STARS = Array.from({ length: 10 }, (_, i) => {
  const a = (i / 10) * Math.PI * 2
  const r = 150 + (i % 3) * 40
  return { x: `${Math.round(Math.cos(a) * r)}px`, y: `${Math.round(Math.sin(a) * r)}px` }
})

function StarBurst() {
  return (
    <span aria-hidden className="pointer-events-none absolute inset-0 z-10">
      {STARS.map((s, i) => (
        <Star
          key={i}
          className="star-burst absolute left-1/2 top-1/2 h-9 w-9 -translate-x-1/2 -translate-y-1/2 fill-current text-[hsl(var(--kid-saffron))]"
          style={{ "--burst-x": s.x, "--burst-y": s.y } as React.CSSProperties}
        />
      ))}
    </span>
  )
}

/* Deterministic tracks, as in memorization-celebration.tsx (no hydration mismatch). */
const CONFETTI = Array.from({ length: 28 }, (_, i) => ({
  left: `${(i * 5.7 + (i % 3) * 9) % 96}%`,
  delay: `${(i % 7) * 140}ms`,
  fall: `${2400 + (i % 5) * 350}ms`,
  spin: `${((i % 4) + 1) * 360}deg`,
  color: ["#E3B04B", "#8FA97A", "#D98363", "#7FA3B8", "#9D8BB5", "#6FA3A0"][i % 6],
}))

/** Full screen for the student (portalled out of the card), inside the card on the teacher's preview. */
function Confetti({ contained }: { contained: boolean }) {
  const layer = (
    <span
      aria-hidden
      className={`pointer-events-none ${contained ? "absolute rounded-[28px]" : "fixed"} inset-0 z-[90] overflow-hidden`}
    >
      {CONFETTI.map((c, i) => (
        <span
          key={i}
          className="confetti-piece absolute top-0 block h-3 w-2 rounded-[2px]"
          style={
            {
              left: c.left,
              background: c.color,
              "--delay": c.delay,
              "--fall": c.fall,
              "--spin": c.spin,
            } as React.CSSProperties
          }
        />
      ))}
    </span>
  )
  return contained ? layer : createPortal(layer, document.body)
}

/** Dims everything around the card so a wandering eye comes back to it. */
function Spotlight({ contained }: { contained: boolean }) {
  if (contained) {
    return (
      <span
        aria-hidden
        className="qaida-spotlight pointer-events-none absolute -inset-3 z-10 rounded-[34px] ring-4 ring-[hsl(var(--kid-saffron))]"
      />
    )
  }
  // A huge box-shadow around the card's own box darkens the rest of the screen.
  return (
    <span
      aria-hidden
      className="qaida-spotlight pointer-events-none absolute inset-0 z-[80] rounded-[28px]"
      style={{ boxShadow: "0 0 0 200vmax rgba(15, 18, 30, 0.72)" }}
    />
  )
}
