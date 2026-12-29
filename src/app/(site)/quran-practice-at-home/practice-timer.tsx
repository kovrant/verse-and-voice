"use client"

import { useEffect, useRef, useState } from "react"

import { type Step, STEP_COLORS } from "@/lib/practice-plan"
import { playTajweedChime } from "@/lib/tajweed/audio-chime"

import { PracticeRing } from "./practice-ring"

const clock = (ms: number) => {
  const s = Math.ceil(ms / 1000)
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`
}

/** The steps one at a time over the whole screen. A step never ends by itself: the child taps Next. */
export function PracticeTimer({
  steps,
  name,
  onClose,
}: {
  steps: Step[]
  name: string
  onClose: () => void
}) {
  const box = useRef<HTMLDialogElement>(null)
  const [at, setAt] = useState(0)
  const [left, setLeft] = useState(steps[0].minutes * 60_000)
  const [running, setRunning] = useState(true)
  const finished = at >= steps.length
  const step = steps[Math.min(at, steps.length - 1)]
  const color = STEP_COLORS[Math.min(at, steps.length - 1)]
  const leftNow = useRef(left)
  leftNow.current = left

  useEffect(() => {
    box.current?.showModal()
  }, [])

  // Counts against the clock, so a slow or hidden tab still shows the right time.
  useEffect(() => {
    if (!running || finished) return
    const end = Date.now() + leftNow.current
    const id = setInterval(() => {
      const next = Math.max(0, end - Date.now())
      setLeft(next)
      if (next === 0) {
        setRunning(false)
        playTajweedChime()
      }
    }, 200)
    return () => clearInterval(id)
  }, [running, finished, at])

  // Keep the phone's screen on while the child reads from a book.
  useEffect(() => {
    if (!running || finished) return
    let lock: WakeLockSentinel | undefined
    let over = false
    navigator.wakeLock
      ?.request("screen")
      .then((l) => {
        lock = l
        if (over) return l.release()
      })
      .catch(() => {})
    return () => {
      over = true
      lock?.release().catch(() => {})
    }
  }, [running, finished])

  function next() {
    const n = at + 1
    setAt(n)
    if (n < steps.length) {
      setLeft(steps[n].minutes * 60_000)
      setRunning(true)
    } else playTajweedChime()
  }

  const done = steps.map((s, i) => (i < at ? 1 : i === at ? 1 - left / (s.minutes * 60_000) : 0))
  const total = steps.reduce((sum, s) => sum + s.minutes, 0)
  const child = name.trim()
  const button = "h-14 rounded-full border-2 border-[#2E3A2F] px-8 text-lg font-bold"

  return (
    <dialog
      ref={box}
      aria-label="Practice timer"
      onClose={onClose}
      className="m-0 h-[100dvh] max-h-none w-screen max-w-none overflow-y-auto border-0 text-[#2E3A2F] !outline-none transition-colors duration-700 print:hidden"
      style={{ background: finished ? "#FEF7EC" : color.soft }}
    >
      <div className="mx-auto flex min-h-full max-w-xl flex-col items-center px-5 py-5 text-center">
        <button
          type="button"
          onClick={() => box.current?.close()}
          className="min-h-11 self-end px-3 text-lg font-bold underline underline-offset-4"
        >
          {finished ? "Close" : "Stop"}
        </button>
        <div className="flex flex-1 flex-col items-center justify-center gap-6">
          <div className="relative w-[min(72vw,42dvh,340px)]">
            <svg viewBox="-106 -106 212 212" aria-hidden="true" className="block h-auto w-full">
              <circle r="105" fill="#fff" />
              <PracticeRing steps={steps} done={done} />
            </svg>
            <div className="absolute inset-0 grid place-items-center text-5xl font-bold tabular-nums [font-family:var(--font-heading)] sm:text-6xl">
              {finished ? (
                <svg viewBox="0 0 24 24" aria-hidden="true" className="h-24 w-24" fill="none">
                  <path
                    d="M5 12.5l4.5 4.5L19 7.5"
                    stroke="#2F6558"
                    strokeWidth="2.6"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              ) : (
                <span role="timer">{clock(left)}</span>
              )}
            </div>
          </div>
          <div aria-live="polite">
            <h2 className="!pt-0 !text-4xl">
              {finished ? `Well done${child ? `, ${child}` : ""}!` : step.title}
            </h2>
            <p className="mx-auto mt-2 max-w-md text-balance text-2xl leading-snug">
              {finished
                ? `MashaAllah, you finished your ${total} minutes. Now color in today's ring.`
                : left === 0
                  ? "That's the time. Finish your line, then tap Next."
                  : step.text}
            </p>
          </div>
          <div className="flex flex-wrap justify-center gap-3">
            {finished ? (
              <button
                type="button"
                onClick={() => box.current?.close()}
                className={`${button} bg-[#2E3A2F] text-white`}
              >
                Back to the plan
              </button>
            ) : (
              <>
                {left > 0 && (
                  <button type="button" onClick={() => setRunning((r) => !r)} className={button}>
                    {running ? "Pause" : "Go on"}
                  </button>
                )}
                <button
                  type="button"
                  onClick={next}
                  className={`${button} bg-[#2E3A2F] text-white`}
                >
                  {at === steps.length - 1 ? "Finish" : "Next"}
                </button>
              </>
            )}
          </div>
        </div>
        {!finished && (
          <p className="pt-4 text-lg font-semibold">
            Step {at + 1} of {steps.length}
          </p>
        )}
      </div>
    </dialog>
  )
}
