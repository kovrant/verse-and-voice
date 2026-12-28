"use client"

/* eslint-disable @next/next/no-img-element -- images are remote Supabase URLs */

import { ArrowLeft, Check, Volume2 } from "lucide-react"
import { useEffect, useMemo, useRef, useState } from "react"

import { KidButton, KidCard } from "@/components/kid-ui"
import { NamazMat } from "@/components/namaz-mat"
import {
  arabicSize,
  ArabicWord,
  AudioButton,
  NamazPartPanel,
  usePartAudio,
} from "@/components/namaz-part-panel"
import {
  arabicWords,
  type NamazPiece,
  namazPieces,
  type NamazQuestion,
  type NamazStop,
  nextQuestion,
  sayQuestion,
  stopKey,
  stopLabel,
  wordChips,
} from "@/lib/namaz"
import { type MatPalette, partOfPattern, PATTERN_NAMES } from "@/lib/namaz-mat"
import { type NamazSpot, type NamazStage, stageNames } from "@/lib/namaz-place"
import { cn } from "@/lib/utils"

const PEEK_MS = 1800
const PRAISE_MS = 1100
const noop = () => {}

/**
 * One part of the prayer: see the position, listen, say it with fewer and fewer
 * words showing, play three quick questions, weave its pattern into the mat.
 * The parent holds the spot (slide and line), so it can be saved, and moved by
 * the teacher. Without `onExit` it is the teacher's copy inside the student page.
 */
export function NamazLesson({
  stops,
  index,
  palette,
  woven,
  spot,
  onSpot,
  known = [],
  onWoven,
  onOpen,
  onExit,
}: {
  stops: NamazStop[]
  index: number
  palette: MatPalette
  woven: Set<string>
  spot: NamazSpot
  onSpot: (spot: NamazSpot) => void
  /** Lines the teacher marked as known. */
  known?: number[]
  onWoven: (key: string) => void
  onOpen: (index: number) => void
  onExit?: () => void
}) {
  const stop = stops[index]
  // Until the teacher records a part there is nothing to hear, only words to read.
  const recorded = !!stop.part?.audio_url
  const stages = stageNames(stop)
  const words = useMemo(
    () => (stop.part?.arabic_text ? arabicWords(stop.part.arabic_text) : []),
    [stop],
  )
  // A part whose words were taken away has nothing to say.
  const stage = spot.stage === 2 && !words.length ? 3 : spot.stage
  const setStage = (next: NamazStage) => onSpot({ stage: next, line: spot.line })
  const top = useRef<HTMLDivElement>(null)

  // New screen: back to its top (the portal scrolls inside <main>).
  const embedded = !onExit
  useEffect(() => {
    if (!embedded) top.current?.closest("main")?.scrollTo({ top: 0 })
  }, [stage, embedded])

  const weave = () => {
    onWoven(stopKey(stop))
    setStage(4)
  }

  return (
    <div ref={top} className="mx-auto flex w-full max-w-2xl flex-col gap-4 pb-6">
      <div className="flex items-center gap-3">
        {onExit && (
          <button
            type="button"
            onClick={onExit}
            className="inline-flex h-12 shrink-0 items-center gap-2 rounded-full border-[1.5px] border-border bg-card/90 px-4 text-[15px] font-bold text-foreground shadow-soft transition-transform hover:-translate-y-0.5 active:scale-[0.99]"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden />
            My mat
          </button>
        )}
        {/* Any stage can be opened, so a teacher can say "go to Listen". Weave is earned by playing. */}
        <nav aria-label="Lesson stages" className="flex min-w-0 flex-1 gap-1.5">
          {stages.map((name, i) => (
            <button
              key={name}
              type="button"
              disabled={i === 4}
              onClick={() => setStage(i as NamazStage)}
              aria-current={i === stage ? "step" : undefined}
              className="flex h-12 min-w-0 flex-1 flex-col items-center justify-center gap-1"
            >
              <span
                className={cn(
                  "h-2.5 w-full rounded-full",
                  i === stage
                    ? "bg-accent"
                    : i < stage
                      ? "bg-[hsl(var(--sage))]"
                      : "bg-muted-foreground/25",
                )}
              />
              <span
                className={cn(
                  "text-[12px] font-bold leading-none",
                  i === stage ? "text-foreground" : "text-muted-foreground",
                )}
              >
                {name}
              </span>
            </button>
          ))}
        </nav>
      </div>

      <KidCard color="rose" className="overflow-hidden sm:p-7">
        <div
          key={stage}
          className="flex flex-col items-center gap-5 text-center motion-safe:animate-fade-in-up"
        >
          {stage === 0 && (
            <See stop={stop} next={recorded ? "listen" : "read it"} onNext={() => setStage(1)} />
          )}
          {stage === 1 && (
            <>
              <NamazPartPanel
                step={stop.step}
                // The instruction was the whole of the screen before.
                part={stop.part && { ...stop.part, action_text: null }}
                onListened={noop}
              />
              <KidButton onClick={() => setStage(words.length ? 2 : 3)} className="w-full max-w-sm">
                Next: say it
              </KidButton>
            </>
          )}
          {stage === 2 && (
            <Say
              stop={stop}
              words={words}
              line={spot.line}
              known={known}
              onLine={(line) => onSpot({ stage: 2, line })}
              onDone={() => onSpot({ stage: 3, line: 0 })}
            />
          )}
          {stage === 3 && <Play stops={stops} index={index} words={words} onDone={weave} />}
          {stage === 4 && (
            <Weave
              stops={stops}
              index={index}
              palette={palette}
              woven={woven}
              onOpen={onOpen}
              onExit={onExit}
            />
          )}
        </div>
      </KidCard>
    </div>
  )
}

function Title({ children }: { children: React.ReactNode }) {
  return (
    <h2 className="text-balance font-heading text-[27px] font-bold leading-tight text-primary sm:text-[31px]">
      {children}
    </h2>
  )
}

/** The position, and the teacher's instruction as things to tick off. */
function See({ stop, next, onNext }: { stop: NamazStop; next: string; onNext: () => void }) {
  const [ticked, setTicked] = useState<Set<number>>(new Set())
  const image = stop.part?.image_url || stop.step.image_url
  const todo = (stop.part?.action_text ?? "").split(/(?<=[.!?])\s+/).filter(Boolean)
  return (
    <>
      {image && (
        <img
          src={image}
          alt={`${stop.step.title} position`}
          className="max-h-[36vh] w-auto max-w-full rounded-[20px] object-contain"
        />
      )}
      <Title>{stopLabel(stop)}: can you do it?</Title>
      <div className="flex w-full flex-col gap-2.5">
        {todo.map((line, i) => (
          <button
            key={i}
            type="button"
            aria-pressed={ticked.has(i)}
            onClick={() =>
              setTicked((prev) => {
                const next = new Set(prev)
                if (!next.delete(i)) next.add(i)
                return next
              })
            }
            className="flex min-h-[58px] items-center gap-3.5 rounded-[18px] bg-card/80 px-4 py-2 text-left text-[17px] font-bold leading-snug text-foreground"
          >
            <span
              className={cn(
                "grid h-8 w-8 shrink-0 place-items-center rounded-full border-[2.5px]",
                ticked.has(i)
                  ? "border-primary bg-primary text-primary-foreground"
                  : "border-muted-foreground/50 text-transparent",
              )}
            >
              <Check className="h-4 w-4" aria-hidden />
            </span>
            {line}
          </button>
        ))}
      </div>
      <KidButton onClick={onNext} className="w-full max-w-sm">
        Next: {next}
      </KidButton>
    </>
  )
}

/** Word positions to hide on each go: none, then every other word, then all. */
function hiddenWords(piece: NamazPiece, go: number, goes: number): Set<number> {
  const all = Array.from({ length: piece.end - piece.start }, (_, i) => piece.start + i)
  if (go === 0) return new Set()
  return new Set(go === goes - 1 ? all : all.filter((_, i) => i % 2 === 1))
}

/**
 * Say it from memory. A short part is said three times with fewer words each
 * time; a long one goes line by line, twice each, and any line can be picked.
 */
function Say({
  stop,
  words,
  line,
  known,
  onLine,
  onDone,
}: {
  stop: NamazStop
  words: string[]
  line: number
  known: number[]
  onLine: (line: number) => void
  onDone: () => void
}) {
  const part = stop.part
  const chips = wordChips(part?.arabic_text ?? null, part?.word_tr ?? null)
  const pieces = useMemo(() => namazPieces(words), [words])
  const goes = pieces.length > 1 ? 2 : 3
  // Only the line is remembered: coming back to it shows every word again.
  const at = Math.min(Math.max(line, 0), pieces.length - 1)
  const [go, setGo] = useState(0)
  const [peek, setPeek] = useState(false)
  const piece = pieces[at]
  const hidden = hiddenWords(piece, go, goes)

  const timings = part?.word_timings?.length === words.length ? part.word_timings : null
  const audio = usePartAudio(part?.audio_url ?? null, timings, words.length, noop)

  useEffect(() => {
    if (!peek) return
    const t = window.setTimeout(() => setPeek(false), PEEK_MS)
    return () => window.clearTimeout(t)
  }, [peek])

  const startGo = (next: number) => {
    audio.stop()
    setPeek(false)
    setGo(next)
  }
  // A new line starts with all its words showing, whoever moved it.
  const stopAudio = audio.stop
  useEffect(() => {
    stopAudio()
    setPeek(false)
    setGo(0)
  }, [at, stopAudio])
  const said = () => {
    if (go < goes - 1) startGo(go + 1)
    else if (at < pieces.length - 1) onLine(at + 1)
    else onDone()
  }

  return (
    <>
      <Title>
        {go === 0
          ? "Say it out loud"
          : go === goes - 1
            ? "Now all by yourself!"
            : "Some words are hiding. Say it all"}
      </Title>

      {pieces.length > 1 && (
        <div className="flex flex-wrap justify-center gap-2">
          {pieces.map((_, i) => (
            <button
              key={i}
              type="button"
              onClick={() => (i === at ? startGo(0) : onLine(i))}
              aria-label={`Line ${i + 1} of ${pieces.length}${known.includes(i) ? ", you know this one" : ""}`}
              aria-current={i === at ? "step" : undefined}
              className={cn(
                "relative h-11 w-11 rounded-full font-heading text-[17px] font-bold",
                i === at
                  ? "bg-primary text-primary-foreground"
                  : i < at
                    ? "bg-[hsl(var(--sage)/0.35)] text-foreground"
                    : "bg-card text-foreground",
              )}
            >
              {i + 1}
              {known.includes(i) && (
                <span className="absolute -right-1 -top-1 grid h-5 w-5 place-items-center rounded-full bg-[hsl(var(--sage))] text-white ring-2 ring-card">
                  <Check className="h-3 w-3" strokeWidth={3.5} aria-hidden />
                </span>
              )}
            </button>
          ))}
        </div>
      )}

      <div dir="rtl" lang="ar" className="flex w-full flex-wrap justify-center gap-x-1.5 gap-y-3">
        {words.slice(piece.start, piece.end).map((word, k) => {
          const i = piece.start + k
          const hide = hidden.has(i) && !peek
          return (
            <span
              key={i}
              className={cn(
                "flex flex-col items-center rounded-[16px] px-2.5 pb-2",
                hide && "bg-muted-foreground/15",
                audio.activeWord === i && "bg-accent/15 text-accent",
              )}
            >
              <span
                className={cn(
                  "font-hadith font-bold leading-[1.6]",
                  arabicSize(words.slice(piece.start, piece.end).join(" ")),
                  hide && "invisible",
                )}
              >
                <ArabicWord text={word} />
              </span>
              {chips && (
                <span
                  dir="ltr"
                  lang="en"
                  className={cn(
                    "font-[family-name:var(--font-body)] text-[14px] font-bold leading-tight",
                    hide && "invisible",
                  )}
                >
                  {chips[i].tr}
                </span>
              )}
            </span>
          )
        })}
      </div>

      {(part?.repeat_count ?? 1) > 1 && (
        <p className="text-[16px] font-bold text-foreground/80">
          In {stop.step.title} we say it {part?.repeat_count} times. This is time {go + 1}.
        </p>
      )}

      <div className="flex w-full flex-wrap items-center justify-center gap-3">
        {timings && part?.audio_url && (
          <AudioButton
            onClick={() => audio.run({ from: timings[piece.start], until: timings[piece.end] })}
            label="Listen"
            icon={<Volume2 className="h-5 w-5" />}
          />
        )}
        {hidden.size > 0 && (
          <KidButton variant="soft" onClick={() => setPeek(true)}>
            Peek
          </KidButton>
        )}
        <KidButton onClick={said} className="min-w-[190px]">
          I said it
        </KidButton>
      </div>
    </>
  )
}

/** Up to three quick questions. A wrong tap costs nothing. */
function Play({
  stops,
  index,
  words,
  onDone,
}: {
  stops: NamazStop[]
  index: number
  words: string[]
  onDone: () => void
}) {
  // A different line to build each time the child plays.
  const [line] = useState(() => {
    const lines = namazPieces(words).map((p) => words.slice(p.start, p.end))
    const good = lines.filter((l) => l.length >= 2 && l.length <= 6)
    const from = good.length ? good : lines.map((l) => l.slice(0, 6)).filter((l) => l.length >= 2)
    return from[Math.floor(Math.random() * from.length)] ?? null
  })
  const games = useMemo(() => {
    const say = sayQuestion(stops, index)
    const after = nextQuestion(stops, index)
    return [
      say && { kind: "ask" as const, question: say },
      line && { kind: "order" as const, line },
      after && { kind: "ask" as const, question: after },
    ].filter((g) => g !== null)
  }, [stops, index, line])
  const [at, setAt] = useState(0)
  const game = games[at]
  const next = () => (at + 1 < games.length ? setAt(at + 1) : onDone())

  // Nothing to ask (a part with no Arabic and no neighbours): straight to weaving.
  if (!game) return <KidButton onClick={onDone}>Weave my pattern</KidButton>
  return game.kind === "ask" ? (
    <Ask key={at} question={game.question} onDone={next} />
  ) : (
    <Order key={at} line={game.line} onDone={next} />
  )
}

/** Runs `onDone` shortly after `won`, so the child sees the praise first. */
function usePraise(won: boolean, onDone: () => void) {
  const done = useRef(onDone)
  done.current = onDone
  useEffect(() => {
    if (!won) return
    const t = window.setTimeout(() => done.current(), PRAISE_MS)
    return () => window.clearTimeout(t)
  }, [won])
}

function Feedback({ text }: { text: string }) {
  return (
    <p role="status" className="min-h-[28px] text-[18px] font-extrabold text-foreground">
      {text}
    </p>
  )
}

function Ask({ question, onDone }: { question: NamazQuestion; onDone: () => void }) {
  const [wrong, setWrong] = useState<Set<string>>(new Set())
  const [won, setWon] = useState(false)
  usePraise(won, onDone)
  return (
    <>
      <Title>{question.text}</Title>
      <div className="flex w-full flex-col gap-3">
        {question.options.map((option) => (
          <button
            key={option}
            type="button"
            disabled={won || wrong.has(option)}
            onClick={() =>
              option === question.answer ? setWon(true) : setWrong(new Set(wrong).add(option))
            }
            className={cn(
              "min-h-[68px] rounded-[20px] border-2 bg-card px-4 py-2 font-heading text-[20px] font-bold text-foreground transition-colors",
              won && option === question.answer
                ? "border-primary bg-[hsl(var(--kid-sage)/0.4)]"
                : "border-border",
              wrong.has(option) && "opacity-45",
            )}
          >
            {question.arabic ? (
              <span dir="rtl" lang="ar" className="font-hadith text-[28px] leading-[1.7]">
                {option}
              </span>
            ) : (
              option
            )}
          </button>
        ))}
      </div>
      <Feedback text={won ? "Yes, well done!" : wrong.size ? "Not that one. Try again." : ""} />
    </>
  )
}

/** Same words, never already in order. */
function shuffled(line: string[]): string[] {
  const cut = Math.max(1, Math.floor(line.length / 2))
  const turned = [...line.slice(cut), ...line.slice(0, cut)]
  // Swap the first two so a long line isn't just two halves changing places.
  if (turned.length > 3) [turned[0], turned[1]] = [turned[1], turned[0]]
  return turned
}

function Order({ line, onDone }: { line: string[]; onDone: () => void }) {
  const [tiles] = useState(() => shuffled(line))
  /** Tile positions used so far, in the order tapped. */
  const [used, setUsed] = useState<number[]>([])
  const [hint, setHint] = useState("")
  const won = used.length === line.length
  usePraise(won, onDone)

  const tap = (i: number) => {
    // Compare the words, not the tiles: the same word can appear twice in a line.
    if (tiles[i] === line[used.length]) {
      setUsed([...used, i])
      setHint("")
    } else setHint(used.length ? "Which word comes next?" : "Which word comes first?")
  }
  const box =
    "grid min-h-[68px] min-w-[88px] place-items-center rounded-[18px] px-3 font-hadith text-[28px] font-bold leading-[1.7]"
  return (
    <>
      <Title>Put the words in order</Title>
      <p className="text-[16px] font-bold text-foreground/80">Start from the right.</p>
      <div dir="rtl" lang="ar" className="flex w-full flex-wrap justify-center gap-2">
        {line.map((word, i) => (
          <span
            key={i}
            className={cn(
              box,
              i < used.length
                ? "border-2 border-primary bg-[hsl(var(--kid-sage)/0.4)]"
                : "border-2 border-dashed border-muted-foreground/50",
            )}
          >
            {i < used.length && <ArabicWord text={word} />}
          </span>
        ))}
      </div>
      <div dir="rtl" lang="ar" className="flex w-full flex-wrap justify-center gap-2">
        {tiles.map((word, i) => (
          <button
            key={i}
            type="button"
            disabled={used.includes(i)}
            onClick={() => tap(i)}
            className={cn(box, "bg-card shadow-soft", used.includes(i) && "invisible")}
          >
            <ArabicWord text={word} />
          </button>
        ))}
      </div>
      <Feedback text={won ? "Yes, well done!" : hint} />
    </>
  )
}

function Weave({
  stops,
  index,
  palette,
  woven,
  onOpen,
  onExit,
}: {
  stops: NamazStop[]
  index: number
  palette: MatPalette
  woven: Set<string>
  onOpen: (index: number) => void
  onExit?: () => void
}) {
  const pattern = PATTERN_NAMES.find((_, k) => partOfPattern(k, stops.length) === index)
  const finished = stops.every((s) => woven.has(stopKey(s)))
  const next = stops[index + 1]
  return (
    <>
      <Title>
        {finished
          ? "MashaAllah! Your whole mat is woven!"
          : `You learned ${stopLabel(stops[index])}, MashaAllah!`}
      </Title>
      <NamazMat
        palette={palette}
        stops={stops}
        woven={woven}
        fresh={index}
        className="max-w-[180px] sm:max-w-[250px]"
      />
      {pattern && (
        <p className="text-[17px] font-bold text-foreground/80">Look for {pattern} on your mat.</p>
      )}
      <div className="flex w-full max-w-sm flex-col gap-2.5">
        {onExit && <KidButton onClick={onExit}>See my mat</KidButton>}
        {next && !finished && (
          <KidButton variant="soft" onClick={() => onOpen(index + 1)}>
            Next: {stopLabel(next)}
          </KidButton>
        )}
      </div>
    </>
  )
}
