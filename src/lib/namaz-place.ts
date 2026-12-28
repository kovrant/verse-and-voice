// Where a child is inside the namaz lessons. Pure: no Supabase import.
import { arabicWords, namazPieces, type NamazStop, stopKey, stopLabel } from "@/lib/namaz"

/** See, Listen (Read until there is a recording), Say, Play, Weave. */
export type NamazStage = 0 | 1 | 2 | 3 | 4
/** A slide of one lesson, and the line of it being said (0-based, see `namazPieces`). */
export interface NamazSpot {
  stage: NamazStage
  line: number
}
export interface NamazPlace {
  /** `stopKey` of the part that is open. */
  key: string
  /** Who moved it last. Each screen follows only the other one's moves. */
  by: "child" | "teacher"
  /** When, which also tells one move from the next. */
  at: string
  /** Where each part was left, so looking at another part loses nothing. */
  spots: Record<string, NamazSpot>
}
/** The teacher keeps the child here: Namaz opens at it every time. */
export type NamazHeld = NamazSpot & { key: string }
/**
 * Lines the teacher marked as known, by part.
 * ponytail: line numbers, so changing where a part's Arabic breaks moves the marks.
 */
export type NamazKnown = Record<string, number[]>

export const START: NamazSpot = { stage: 0, line: 0 }

/** Where a part opens: where it was left, or its first slide if it was finished. */
export function spotOf(place: NamazPlace | null, key: string): NamazSpot {
  const spot = place?.spots?.[key]
  return spot && spot.stage < 4 ? spot : START
}

export function moveTo(
  place: NamazPlace | null,
  key: string,
  spot: NamazSpot,
  by: NamazPlace["by"],
): NamazPlace {
  return {
    key,
    by,
    at: new Date().toISOString(),
    spots: { ...place?.spots, [key]: { stage: spot.stage, line: spot.line } },
  }
}

/**
 * The part Namaz opens at, or null for the mat. A part that is already learnt
 * is not reopened, unless it is where the teacher put the child.
 */
export function resumeAt(
  place: NamazPlace | null,
  held: NamazHeld | null,
  woven: string[],
): NamazHeld | null {
  if (held) return held
  if (!place) return null
  const spot = place.spots[place.key]
  if (!spot || spot.stage === 4) return null
  if (place.by === "child" && woven.includes(place.key)) return null
  return { key: place.key, ...spot }
}

export const stageNames = (stop: NamazStop) => [
  "See",
  stop.part?.audio_url ? "Listen" : "Read",
  "Say",
  "Play",
  "Weave",
]

export function lineCount(stop: NamazStop): number {
  return stop.part?.arabic_text ? namazPieces(arabicWords(stop.part.arabic_text)).length : 0
}

/** "Sana · Say · line 1 of 4" */
export function spotLabel(stop: NamazStop, spot: NamazSpot): string {
  if (spot.stage === 4) return `${stopLabel(stop)} · finished`
  const lines = lineCount(stop)
  const line = spot.stage === 2 && lines > 1 ? ` · line ${spot.line + 1} of ${lines}` : ""
  return `${stopLabel(stop)} · ${stageNames(stop)[spot.stage]}${line}`
}

/** The child's place in words, or null if they haven't opened a lesson. */
export function placeLabel(stops: NamazStop[], place: NamazPlace | null): string | null {
  const stop = stops.find((s) => stopKey(s) === place?.key)
  const spot = stop && place?.spots[place.key]
  return spot ? spotLabel(stop, spot) : null
}
