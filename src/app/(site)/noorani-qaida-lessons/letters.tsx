"use client"

import { useRef, useState } from "react"

import { ar } from "@/components/welcome/welcome-styles"
import { QAIDA_CARDS, QAIDA_ORDER } from "@/lib/qaida-cards"
import { letterColor, lookAlikes } from "@/lib/qaida-families"

import { LookAlikeGame } from "./look-alike-game"

/** A letter as a chunky block that presses down. */
export function LetterBlock({
  letter,
  on = false,
  className = "",
  ...button
}: { letter: string; on?: boolean } & Omit<React.ComponentProps<"button">, "style">) {
  const { bg, edge } = letterColor(letter)
  const { ch, name } = QAIDA_CARDS[letter]
  return (
    <button
      type="button"
      aria-label={name}
      {...button}
      className={`grid place-items-center rounded-2xl text-[#2E3A2F] transition-transform duration-100 focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-4 focus-visible:outline-[#A9552B] motion-reduce:transition-none ${on ? "translate-y-1" : "hover:-translate-y-0.5 active:translate-y-1"} ${className}`}
      style={{
        background: bg,
        boxShadow: on
          ? `0 1px 0 ${edge}, 0 0 0 3px #2E3A2F`
          : `0 6px 0 ${edge}, 0 10px 14px -4px rgba(46,58,47,0.25)`,
      }}
    >
      <span lang="ar" dir="rtl" aria-hidden="true">
        {ch}
      </span>
    </button>
  )
}

/** All 29 letters to tap, with the class card for the chosen one, and the look-alike game. */
export function Letters() {
  const [at, setAt] = useState(QAIDA_ORDER[0])
  const card = useRef<HTMLDivElement>(null)
  const { ch, name, nameAr, number, parts } = QAIDA_CARDS[at]
  const color = letterColor(at)
  const like = lookAlikes(at)

  function choose(key: string) {
    setAt(key)
    // Phones: if the card has scrolled away, bring it back so the tap shows something.
    const box = card.current?.getBoundingClientRect()
    if (!box || box.top > 60) return
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches
    card.current?.scrollIntoView({ behavior: still ? "auto" : "smooth", block: "start" })
  }

  /** Walks the alphabet; after Yaa it starts again at Alif. */
  const step = (by: number) =>
    choose(QAIDA_ORDER[(number - 1 + by + QAIDA_ORDER.length) % QAIDA_ORDER.length])

  return (
    <div className="rounded-3xl bg-[#E2ECF5] p-4 sm:p-8 lg:p-10">
      <h2 className="!pt-0 !text-3xl">Tap a letter</h2>
      <p className="mt-1">
        Neighbors in the same color look alike, so check the dots. White letters stand on their own.
      </p>
      <div className="mt-5 grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.35fr)] lg:gap-10">
        <div
          ref={card}
          className="flex min-h-[472px] scroll-mt-24 flex-col rounded-3xl bg-white p-5 shadow-[0_10px_28px_-10px_rgba(46,58,47,0.3)] sm:p-7 lg:min-h-[712px]"
        >
          <div className="flex items-center gap-4 sm:gap-5 lg:flex-col lg:gap-4">
            <div
              lang="ar"
              dir="rtl"
              className="grid h-24 w-24 flex-none sm:h-32 sm:w-32 place-items-center rounded-3xl lg:h-52 lg:w-full"
              style={{ background: like.length ? color.bg : "#F0F4F8" }}
            >
              <span key={at} className="lg:hidden" style={ar(700, "76px", "1.5")}>
                {ch}
              </span>
              <span className="hidden lg:block" style={ar(700, "124px", "1.5")}>
                {ch}
              </span>
            </div>
            <div className="lg:text-center">
              <h3
                className="text-3xl font-bold text-[#2E3A2F] [font-family:var(--font-heading)]"
                aria-live="polite"
              >
                {name}{" "}
                <span lang="ar" dir="rtl" className="font-normal" style={ar(400, "30px", "1.4")}>
                  {nameAr}
                </span>
              </h3>
              <div className="mt-3 flex gap-2 lg:justify-center">
                <button
                  type="button"
                  onClick={() => step(-1)}
                  className="h-12 rounded-full bg-[#E2ECF5] px-3 text-base sm:px-5 sm:text-lg font-bold text-[#2E3A2F]"
                >
                  Back
                </button>
                <button
                  type="button"
                  onClick={() => step(1)}
                  className="h-12 whitespace-nowrap rounded-full bg-[#2E3A2F] px-3 text-base sm:px-5 sm:text-lg font-bold text-white"
                >
                  Next<span className="sr-only sm:not-sr-only"> letter</span>
                </button>
              </div>
            </div>
          </div>
          <dl className="mt-4 space-y-3 leading-snug [&_dt]:font-bold">
            <div>
              <dt>{parts.shape.label}</dt>
              <dd>{parts.shape.text}</dd>
            </div>
            <div>
              <dt>{parts.sound.label}</dt>
              <dd>{parts.sound.text}</dd>
            </div>
            <div className="flex items-center justify-between gap-4">
              <div>
                <dt>In a word</dt>
                <dd>{parts.special.text}</dd>
              </div>
              {parts.special.ar && (
                <span lang="ar" dir="rtl" className="flex-none" style={ar(400, "34px", "1.5")}>
                  {parts.special.ar}
                </span>
              )}
            </div>
          </dl>
          <div className="mt-auto hidden items-center justify-between gap-3 pt-5 sm:flex">
            {like.length > 0 ? (
              <div className="flex items-center gap-3 font-bold">
                Mixed up with
                {like.map((k) => (
                  <LetterBlock
                    key={k}
                    letter={k}
                    onClick={() => choose(k)}
                    className="h-12 w-12 text-[26px]"
                  />
                ))}
              </div>
            ) : (
              <p className="text-[#55634F]">No other letter looks like this one.</p>
            )}
            <p className="whitespace-nowrap text-[#55634F]">{number} of 29</p>
          </div>
        </div>
        {/* Arabic order: Alif starts at the right. */}
        <div
          dir="rtl"
          className="grid grid-cols-5 content-start gap-x-2.5 gap-y-4 sm:grid-cols-6 sm:gap-x-4 sm:gap-y-5 lg:gap-y-[30px]"
          style={ar(700, "34px", "1.6")}
        >
          {QAIDA_ORDER.map((key) => (
            <LetterBlock
              key={key}
              letter={key}
              on={key === at}
              aria-pressed={key === at}
              onClick={() => choose(key)}
              className="h-[62px] sm:h-[76px] lg:h-[118px] lg:text-[48px]"
            />
          ))}
        </div>
      </div>
      <LookAlikeGame />
    </div>
  )
}
