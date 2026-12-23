"use client"

import { Check } from "lucide-react"
import { useMemo } from "react"

import { KidButton, KidPageHeader } from "@/components/kid-ui"
import { type NamazStop, stopKey, stopLabel } from "@/lib/namaz"
import { matMarkup, type MatPalette, PALETTES } from "@/lib/namaz-mat"
import { cn } from "@/lib/utils"

/** The child's mat. `onPart` makes the patterns tappable; the list below the mat does the same by keyboard. */
export function NamazMat({
  palette,
  stops,
  woven,
  next,
  fresh,
  onPart,
  className,
}: {
  palette: MatPalette
  stops: NamazStop[]
  woven: Set<string>
  next?: number
  fresh?: number
  onPart?: (index: number) => void
  className?: string
}) {
  const markup = useMemo(
    () => matMarkup(palette, stops.length, (i) => woven.has(stopKey(stops[i])), next, fresh),
    [palette, stops, woven, next, fresh],
  )
  const count = stops.filter((s) => woven.has(stopKey(s))).length
  return (
    <svg
      viewBox="0 0 300 460"
      role="img"
      aria-label={`Prayer mat: ${count} of ${stops.length} parts woven`}
      className={cn(
        "h-auto w-full drop-shadow-[0_14px_22px_rgba(91,69,32,0.16)]",
        onPart && "[&_[data-part]]:cursor-pointer",
        className,
      )}
      onClick={(e) => {
        const part = (e.target as Element).closest("[data-part]")?.getAttribute("data-part")
        if (part && onPart) onPart(Number(part))
      }}
      // Fixed artwork from lib/namaz-mat.ts, never user or database text.
      dangerouslySetInnerHTML={{ __html: markup }}
    />
  )
}

/** The Namaz front page: the mat, the next lesson, the colours, and every part to pick from. */
export function NamazMatHome({
  stops,
  palette,
  woven,
  onPalette,
  onOpen,
}: {
  stops: NamazStop[]
  palette: MatPalette
  woven: Set<string>
  onPalette: (p: MatPalette) => void
  onOpen: (index: number) => void
}) {
  const isWoven = (s: NamazStop) => woven.has(stopKey(s))
  const next = stops.findIndex((s) => !isWoven(s))
  const count = stops.filter(isWoven).length
  const finished = next === -1

  return (
    <div className="mx-auto max-w-4xl pb-6 motion-safe:animate-fade-in-up">
      <KidPageHeader
        emoji="🕌"
        color="rose"
        title="My Prayer Mat"
        subtitle={
          finished
            ? "MashaAllah! You wove your whole mat, from Takbir to Salam."
            : "Learn a part of your namaz and weave a new pattern"
        }
      />

      <div className="grid items-center justify-items-center gap-5 md:grid-cols-2 md:gap-10">
        <NamazMat
          palette={palette}
          stops={stops}
          woven={woven}
          next={next}
          onPart={onOpen}
          className="max-w-[215px] sm:max-w-[270px] md:max-w-[340px]"
        />

        <div className="flex w-full max-w-md flex-col gap-5">
          <div>
            <div className="h-3 overflow-hidden rounded-full bg-muted-foreground/20" aria-hidden>
              <div
                className="h-full rounded-full bg-[hsl(var(--sage))]"
                style={{ width: `${(count / stops.length) * 100}%` }}
              />
            </div>
            <p className="mt-1.5 text-[16px] font-bold text-foreground">
              {count} of {stops.length} parts woven
            </p>
          </div>

          <KidButton onClick={() => onOpen(finished ? 0 : next)}>
            {finished
              ? "Practise from the start"
              : `${count === 0 ? "Start" : "Next"}: ${stopLabel(stops[next])}`}
          </KidButton>

          <div>
            <p className="mb-2 font-heading text-[17px] font-bold text-primary">My colours</p>
            <div className="flex gap-3">
              {(Object.keys(PALETTES) as MatPalette[]).map((name) => (
                <button
                  key={name}
                  type="button"
                  onClick={() => onPalette(name)}
                  aria-label={`${name} colours`}
                  aria-pressed={name === palette}
                  className={cn(
                    "grid h-[52px] w-[52px] grid-cols-2 overflow-hidden rounded-full border-4 border-card ring-2 transition-transform hover:-translate-y-0.5",
                    name === palette ? "ring-primary" : "ring-border",
                  )}
                >
                  {PALETTES[name].slice(0, 4).map((c) => (
                    <span key={c} style={{ background: c }} />
                  ))}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      <h2 className="mb-3 mt-9 font-heading text-[22px] font-bold text-primary">Every part</h2>
      <ol className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-4">
        {stops.map((stop, i) => (
          <li key={stopKey(stop)}>
            <button
              type="button"
              onClick={() => onOpen(i)}
              className="flex h-full min-h-[60px] w-full items-center gap-2.5 rounded-[18px] border-[1.5px] border-border bg-card px-3 py-2 text-left font-heading text-[16px] font-bold leading-tight text-foreground shadow-soft transition-transform hover:-translate-y-0.5 active:scale-[0.99]"
            >
              <span
                className={cn(
                  "grid h-8 w-8 shrink-0 place-items-center rounded-full text-[15px]",
                  isWoven(stop)
                    ? "bg-primary text-primary-foreground"
                    : "bg-[hsl(var(--kid-rose)/0.25)]",
                )}
              >
                {isWoven(stop) ? <Check className="h-4 w-4" aria-label="Woven" /> : i + 1}
              </span>
              <span className="min-w-0 break-words">{stopLabel(stop)}</span>
            </button>
          </li>
        ))}
      </ol>
    </div>
  )
}
