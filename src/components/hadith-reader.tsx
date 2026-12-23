"use client"

import { ArrowLeft, ArrowRight, Eye, EyeOff, GalleryVerticalEnd } from "lucide-react"
import { useEffect, useRef, useState } from "react"

import { HadithArabic, HadithScene, sceneFor } from "@/components/hadith-scene"
import { KidButton } from "@/components/kid-ui"
import { splitArabicWords } from "@/lib/hadiths/hadith-engine"
import type { HadithWithProgress } from "@/lib/hadiths/types"
import { cn } from "@/lib/utils"

/** Learnt / from-teacher mark shown on a scene. */
export function HadithMark({ hadith }: { hadith: HadithWithProgress }) {
  const learnt = hadith.progress?.status === "memorized"
  if (!learnt && !hadith.is_assigned) return null
  return (
    <span
      className={cn(
        "inline-flex h-8 items-center rounded-full px-3 text-[13px] font-extrabold",
        learnt ? "bg-[#2E3A2F] text-white" : "bg-[#F2C14E] text-[#3D2C05]",
      )}
    >
      {learnt ? "✓ Learnt" : "★ From my teacher"}
    </span>
  )
}

/** The kid's nudge for the day. */
export function HadithLesson({ text }: { text: string }) {
  return (
    <div className="rounded-[20px] bg-[hsl(var(--kid-sage)/0.2)] px-4 py-3.5">
      <p className="font-heading text-[16px] font-bold text-foreground">What I can do today</p>
      <p className="mt-0.5 text-[15px] font-semibold leading-snug text-foreground/85">{text}</p>
    </div>
  )
}

/**
 * One hadith, large: Arabic in its scene, meaning, Urdu, today's action and the word
 * hiding game. Read-only: only the teacher marks a hadith memorized. The parent keys
 * this by hadith id, so the game starts fresh on every hadith.
 */
export function HadithReader({
  hadith,
  position,
  startGame,
  onBack,
  onPrev,
  onNext,
}: {
  hadith: HadithWithProgress
  position: string
  startGame: boolean
  onBack: () => void
  onPrev?: () => void
  onNext?: () => void
}) {
  const words = splitArabicWords(hadith.arabic_text)
  const everyOther = () => new Set(words.map((_, i) => i).filter((i) => i % 2 === 1))
  const [playing, setPlaying] = useState(startGame)
  const [hidden, setHidden] = useState<Set<number>>(everyOther)

  const root = useRef<HTMLDivElement>(null)

  // The portal scrolls inside the shell's <main>, not the window.
  useEffect(() => {
    root.current?.closest("main")?.scrollTo({ top: 0 })
  }, [])

  const toggleGame = () => {
    setHidden(everyOther())
    setPlaying((p) => !p)
  }
  const toggleWord = (i: number) =>
    setHidden((prev) => {
      const next = new Set(prev)
      if (!next.delete(i)) next.add(i)
      return next
    })

  const roundBtn =
    "flex h-[52px] w-[52px] shrink-0 items-center justify-center rounded-full border-[1.5px] border-border bg-card text-foreground shadow-soft transition-transform hover:-translate-y-0.5 active:scale-[0.99] disabled:pointer-events-none disabled:opacity-35"
  const gameBtn =
    "inline-flex h-10 items-center gap-1.5 rounded-full bg-white/85 px-4 text-[14px] font-bold"

  return (
    <div ref={root} className="mx-auto max-w-5xl animate-fade-in-up pb-6">
      <div className="mb-4 flex items-center justify-between gap-3">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex h-11 items-center gap-2 rounded-full border-[1.5px] border-border bg-card pl-3.5 pr-5 font-heading text-[16px] font-bold text-foreground shadow-soft"
        >
          <ArrowLeft className="h-5 w-5" aria-hidden /> All hadiths
        </button>
        <span className="text-[14px] font-bold text-muted-foreground">{position}</span>
      </div>

      <div className="grid gap-5 lg:grid-cols-[1.15fr_1fr] lg:items-start lg:gap-8">
        <div className="relative">
          <HadithScene
            scene={sceneFor(hadith.topic)}
            className="rounded-[28px] shadow-soft-md before:pb-[80%] sm:before:pb-[60%] lg:before:pb-[80%]"
          >
            {playing ? (
              <>
                <p className="mb-3 text-center text-[14px] font-bold">
                  Say the hidden words, then tap to check
                </p>
                <div className="flex flex-wrap justify-center gap-2" dir="rtl" lang="ar">
                  {words.map((word, i) => (
                    <button
                      key={i}
                      type="button"
                      onClick={() => toggleWord(i)}
                      aria-label={hidden.has(i) ? `Show word ${i + 1}` : `Hide word: ${word}`}
                      className={cn(
                        "relative select-none rounded-[14px] border-[1.5px] px-3 font-hadith text-[25px] font-bold transition-transform active:scale-95 sm:text-[29px]",
                        hidden.has(i)
                          ? "border-dashed border-current bg-white/45"
                          : "border-transparent bg-white/85",
                      )}
                      style={{ lineHeight: 1.75 }}
                    >
                      {/* The word keeps its space while hidden, so nothing jumps. */}
                      <span className={cn(hidden.has(i) && "invisible")}>{word}</span>
                      {hidden.has(i) && (
                        <span
                          aria-hidden
                          className="absolute inset-0 grid place-items-center font-heading"
                        >
                          ?
                        </span>
                      )}
                    </button>
                  ))}
                </div>
                <div className="mb-3 mt-4 flex flex-wrap justify-center gap-2">
                  <button
                    type="button"
                    onClick={() => setHidden(new Set(words.map((_, i) => i)))}
                    className={gameBtn}
                  >
                    <EyeOff className="h-4 w-4" aria-hidden /> Hide all
                  </button>
                  <button type="button" onClick={() => setHidden(new Set())} className={gameBtn}>
                    <Eye className="h-4 w-4" aria-hidden /> Show all
                  </button>
                </div>
              </>
            ) : (
              <HadithArabic text={hadith.arabic_text} big />
            )}
          </HadithScene>
          <span className="absolute right-3.5 top-3.5">
            <HadithMark hadith={hadith} />
          </span>
        </div>

        <div className="space-y-4">
          <div>
            <p className="text-[12px] font-extrabold uppercase tracking-[0.12em] text-muted-foreground">
              What it means
            </p>
            <h1 className="mt-1 text-balance font-heading text-[24px] font-bold leading-tight text-primary sm:text-[28px]">
              {hadith.english_text}
            </h1>
          </div>
          {hadith.urdu_text && (
            <p
              dir="rtl"
              lang="ur"
              className="text-right font-arabic text-[21px] font-semibold text-foreground"
            >
              {hadith.urdu_text}
            </p>
          )}
          {hadith.kids_lesson && <HadithLesson text={hadith.kids_lesson} />}
          {(hadith.narrator || hadith.reference) && (
            <p className="text-[13px] font-semibold text-muted-foreground">
              {[hadith.narrator && `Narrated by ${hadith.narrator}`, hadith.reference]
                .filter(Boolean)
                .join(" · ")}
            </p>
          )}
        </div>
      </div>

      {/* In reach while a long hadith scrolls under it; sits above the phone tab bar. */}
      <div className="sticky bottom-[6.5rem] z-30 mt-6 lg:bottom-4">
        <div className="mx-auto flex w-full max-w-md items-center gap-3 rounded-full bg-card/80 p-1.5 shadow-soft backdrop-blur-md">
          <button
            type="button"
            aria-label="Previous hadith"
            onClick={onPrev}
            disabled={!onPrev}
            className={roundBtn}
          >
            <ArrowLeft className="h-5 w-5" />
          </button>
          <KidButton onClick={toggleGame} className="h-[52px] flex-1 px-4 text-[17px]">
            <span className="inline-flex items-center gap-2">
              <GalleryVerticalEnd className="h-5 w-5" aria-hidden />
              {playing ? "Full hadith" : "Memory game"}
            </span>
          </KidButton>
          <button
            type="button"
            aria-label="Next hadith"
            onClick={onNext}
            disabled={!onNext}
            className={roundBtn}
          >
            <ArrowRight className="h-5 w-5" />
          </button>
        </div>
      </div>
    </div>
  )
}
