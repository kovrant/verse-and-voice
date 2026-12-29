"use client"

import { Printer } from "lucide-react"
import { useMemo, useRef, useState } from "react"

import { PRACTICE_TAPS } from "@/lib/chart-counts"
import {
  AGES,
  MINUTES,
  type Minutes,
  practicePlan,
  READING,
  type Reading,
  STEP_COLORS,
} from "@/lib/practice-plan"

import { PracticeRing } from "./practice-ring"
import { PracticeTimer } from "./practice-timer"
import { WeekSheet } from "./week-sheet"

const LEGEND = "mb-2.5 block p-0 text-xl font-bold leading-tight [font-family:var(--font-heading)]"

function Choice<T extends string | number>({
  legend,
  options,
  value,
  onChange,
  show = String,
}: {
  legend: string
  options: readonly T[]
  value: T
  onChange: (v: T) => void
  show?: (v: T) => string
}) {
  return (
    <fieldset className="min-w-0">
      <legend className={LEGEND}>{legend}</legend>
      <div className="grid grid-cols-3 gap-2 sm:flex sm:flex-wrap">
        {options.map((o) => (
          <label
            key={o}
            className={`relative flex min-h-12 cursor-pointer items-center justify-center whitespace-nowrap rounded-full border-2 px-1 text-base font-bold sm:px-5 sm:text-[17px] has-[:focus-visible]:outline has-[:focus-visible]:outline-[3px] has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-[#A9552B] ${value === o ? "border-[#2F6558] bg-[#2F6558] text-white" : "border-[#C9BD9F] bg-white text-[#2E3A2F]"}`}
          >
            <input
              type="radio"
              name={legend}
              className="absolute opacity-0"
              checked={value === o}
              onChange={() => onChange(o)}
            />
            {show(o)}
          </label>
        ))}
      </div>
    </fieldset>
  )
}

/** Age, reading and minutes in; a four-step plan with a timer and a week to print out. */
export function PracticePlanner() {
  const [name, setName] = useState("")
  const [age, setAge] = useState<(typeof AGES)[number]["label"]>("7 to 10")
  const [reading, setReading] = useState<Reading>("Qaida")
  const [minutes, setMinutes] = useState<Minutes>(10)
  const [open, setOpen] = useState(false)
  const steps = useMemo(() => practicePlan(reading, minutes), [reading, minutes])
  const counted = useRef(new Set<string>())

  /** Adds 1 to the teacher's daily number, once per button. Never the name or the choices. */
  function count({ action, design }: (typeof PRACTICE_TAPS)[keyof typeof PRACTICE_TAPS]) {
    if (counted.current.has(design)) return
    counted.current.add(design)
    fetch("/api/chart-count", {
      method: "POST",
      body: JSON.stringify({ action, design }),
      keepalive: true,
    }).catch(() => {})
  }

  const tip = AGES.find((a) => a.label === age)!.tip

  return (
    <div>
      <div className="grid gap-9 rounded-3xl bg-[#E1F0EC] p-5 sm:p-8 lg:grid-cols-2 lg:gap-12 lg:p-10 print:hidden">
        <div className="flex flex-col gap-6">
          <div>
            <label htmlFor="practice-name" className={LEGEND}>
              Child&apos;s name
            </label>
            <input
              id="practice-name"
              type="text"
              maxLength={18}
              autoComplete="off"
              placeholder="For example, Maryam"
              className="w-full rounded-xl border-2 border-[#C9BD9F] bg-white px-4 py-3 text-lg font-semibold placeholder:font-normal placeholder:text-[#756F5E]"
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
          </div>
          <Choice
            legend="Age"
            options={AGES.map((a) => a.label)}
            value={age}
            onChange={(v) => {
              setAge(v)
              setMinutes(AGES.find((a) => a.label === v)!.minutes)
            }}
          />
          <Choice
            legend="What are they reading?"
            options={Object.keys(READING) as Reading[]}
            value={reading}
            onChange={setReading}
          />
          <Choice
            legend="How long today?"
            options={MINUTES}
            value={minutes}
            onChange={setMinutes}
            show={(m) => `${m} min`}
          />
          <p className="rounded-2xl bg-white/70 px-5 py-4 text-[#3C4A3D] lg:mt-auto">
            <b className="block text-lg text-[#2E3A2F]">Your part as a parent</b>
            {tip}
          </p>
        </div>
        <div className="flex flex-col items-center gap-5">
          <div className="relative w-44 sm:w-52">
            <svg viewBox="-106 -106 212 212" aria-hidden="true" className="block h-auto w-full">
              <circle r="105" fill="#fff" />
              <PracticeRing steps={steps} done={[1, 1, 1, 1]} />
            </svg>
            <p className="absolute inset-0 grid place-content-center text-center font-bold leading-none [font-family:var(--font-heading)]">
              <span className="text-4xl sm:text-5xl">{minutes}</span>
              <span className="mt-1">minutes</span>
            </p>
          </div>
          <ol className="w-full space-y-3">
            {steps.map((s, i) => (
              <li key={s.title} className="!ml-0 flex !list-none items-start gap-3 !pl-0">
                <span
                  className="grid h-9 w-9 flex-none place-items-center rounded-full font-bold"
                  style={{ background: STEP_COLORS[i].mid }}
                >
                  {i + 1}
                </span>
                <span className="flex-1 leading-snug">
                  <b className="text-lg">{s.title}</b>
                  <span className="block text-[#3C4A3D]">{s.text}</span>
                </span>
                <span className="whitespace-nowrap pt-0.5 font-semibold text-[#3C4A3D]">
                  {s.minutes} min
                </span>
              </li>
            ))}
          </ol>
          <button
            type="button"
            onClick={() => {
              count(PRACTICE_TAPS.timer)
              setOpen(true)
            }}
            className="h-14 w-full rounded-full bg-[#2E3A2F] px-7 text-lg font-bold text-white"
          >
            Start practice
          </button>
        </div>
      </div>
      <div className="mt-8 grid items-center gap-8 sm:grid-cols-2 sm:gap-10 lg:px-10 print:!m-0 print:!block print:!p-0">
        <div className="print:hidden">
          <h2 className="!pt-0">Put the week on the fridge</h2>
          <p className="mt-2">
            One ring for each day. Your child colors in a part for every step they finish, so by
            Sunday the page is full of color.
          </p>
          <button
            type="button"
            onClick={() => {
              count(PRACTICE_TAPS.week)
              window.print()
            }}
            className="mt-6 flex h-16 w-full items-center justify-center gap-3 rounded-full bg-[#B4552F] px-9 text-xl font-bold text-white shadow-[0_5px_0_#7F3A1E,0_14px_24px_-8px_rgba(127,58,30,0.55)] transition hover:bg-[#A44A27] focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-4 focus-visible:outline-[#2E3A2F] active:translate-y-[5px] active:shadow-none motion-reduce:transition-none sm:w-auto"
          >
            <Printer aria-hidden="true" className="h-6 w-6" />
            Print the week
          </button>
          <p className="mt-5 text-[#55634F]">
            Fits one A4 or US Letter page. The name stays on your device.
          </p>
        </div>
        <WeekSheet steps={steps} name={name} />
      </div>
      {open && <PracticeTimer steps={steps} name={name} onClose={() => setOpen(false)} />}
    </div>
  )
}
