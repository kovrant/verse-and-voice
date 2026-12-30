"use client"

import { useRef, useState } from "react"

import { ar } from "@/components/welcome/welcome-styles"
import { LETTERS_GAME } from "@/lib/chart-counts"
import { QAIDA_CARDS } from "@/lib/qaida-cards"
import { GAME_ROUNDS, newGame, type Round } from "@/lib/qaida-families"
import { playTajweedChime } from "@/lib/tajweed/audio-chime"

const START = "h-14 rounded-full bg-[#2E3A2F] px-8 text-lg font-bold text-white"

/** Find the letter from its description, among the ones it's easy to mix up with. Nothing is lost by a wrong tap. */
export function LookAlikeGame() {
  const [rounds, setRounds] = useState<Round[] | null>(null)
  const [at, setAt] = useState(0)
  const [tapped, setTapped] = useState<string | null>(null)
  const round = rounds?.[at]
  const answer = round && QAIDA_CARDS[round.answer]
  const counted = useRef(false)
  const right = !!round && tapped === round.answer

  function start() {
    setRounds(newGame())
    setAt(0)
    setTapped(null)
    if (counted.current) return
    // Adds 1 to the teacher's daily number, once per visit. Nothing about the child.
    counted.current = true
    const { action, design } = LETTERS_GAME
    fetch("/api/chart-count", {
      method: "POST",
      body: JSON.stringify({ action, design }),
      keepalive: true,
    }).catch(() => {})
  }

  function tap(key: string) {
    if (right) return
    setTapped(key)
    if (key === round?.answer) playTajweedChime()
  }

  return (
    <section className="mt-8 rounded-3xl bg-white/80 p-5 text-center sm:p-8 lg:mt-10">
      {!rounds && (
        <>
          <h2 className="!pt-0 !text-3xl">Which one is it?</h2>
          <p className="mx-auto mt-1 max-w-md">
            Three letters look almost the same. Can your child find the right one, five times?
          </p>
          <button type="button" onClick={start} className={`mt-5 ${START}`}>
            Play
          </button>
        </>
      )}
      {round && answer && (
        <>
          <div
            className="flex justify-center gap-2"
            role="img"
            aria-label={`Letter ${at + 1} of ${GAME_ROUNDS}`}
          >
            {rounds.map((_, i) => (
              <span
                key={i}
                className={`h-3 w-3 rounded-full ${i < at || (i === at && right) ? "bg-[#7DB3A3]" : i === at ? "bg-[#2E3A2F]" : "bg-[#C3CFDA]"}`}
              />
            ))}
          </div>
          <h2 className="!pt-3 !text-3xl">Find {answer.name}</h2>
          <p className="mx-auto mt-1 min-h-[3.25rem] max-w-md text-lg">{answer.parts.shape.text}</p>
          <div dir="rtl" className="mt-3 flex justify-center gap-4 sm:gap-6">
            {round.choices.map((key) => {
              const wrong = tapped === key && !right
              const win = right && key === round.answer
              return (
                <button
                  key={key}
                  type="button"
                  // The name would give the answer away, so describe the block instead.
                  aria-label={QAIDA_CARDS[key].parts.shape.text}
                  onClick={() => tap(key)}
                  className={`grid h-24 w-24 place-items-center rounded-3xl bg-[#FEF7EC] text-[#2E3A2F] transition-[transform,opacity] active:translate-y-1 motion-reduce:transition-none sm:h-32 sm:w-32 ${right && !win ? "opacity-35" : ""}`}
                  style={{
                    boxShadow: win
                      ? "0 6px 0 #7DB3A3, 0 0 0 4px #7DB3A3"
                      : wrong
                        ? "0 6px 0 #DE9A72, 0 0 0 3px #DE9A72"
                        : "0 6px 0 #D9C9B2",
                  }}
                >
                  <span lang="ar" aria-hidden="true" style={ar(700, "56px", "1.6")}>
                    {QAIDA_CARDS[key].ch}
                  </span>
                </button>
              )
            })}
          </div>
          <div className="mt-6 flex min-h-[7.25rem] flex-col items-center gap-3" aria-live="polite">
            {right ? (
              <>
                <p className="text-xl font-bold">Yes, that&apos;s {answer.name}!</p>
                <button
                  type="button"
                  onClick={() => {
                    setAt(at + 1)
                    setTapped(null)
                  }}
                  className={START}
                >
                  {at + 1 < GAME_ROUNDS ? "Next letter" : "Finish"}
                </button>
              </>
            ) : tapped ? (
              <p className="max-w-md text-xl font-bold">
                That one is {QAIDA_CARDS[tapped].name}. Look again.
              </p>
            ) : null}
          </div>
        </>
      )}
      {rounds && !round && (
        <div aria-live="polite">
          <h2 className="!pt-0 !text-3xl">MashaAllah, you found all five!</h2>
          <p
            dir="rtl"
            lang="ar"
            className="mt-2 flex justify-center gap-5"
            style={ar(700, "44px", "1.7")}
          >
            {rounds.map((r) => (
              <span key={r.answer}>{QAIDA_CARDS[r.answer].ch}</span>
            ))}
          </p>
          <button type="button" onClick={start} className={`mt-4 ${START}`}>
            Play again
          </button>
        </div>
      )}
    </section>
  )
}
