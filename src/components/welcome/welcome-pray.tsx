"use client"

import Image from "next/image"
import { useMemo, useState } from "react"

import { BODY, f, HEAD, mix, SHADOW } from "@/components/welcome/welcome-styles"
import { matMarkup } from "@/lib/namaz-mat"

const ROSE = "#C98A8A"
const INK = "#2E3A2F"
const GREEN = "#2F5D50"

/** The steps, names and pictures of the kids' Namaz page (`namaz_steps`), in prayer order. */
const STEPS = [
  { name: "Takbir", img: "takbir", text: "Hands up, and say Allahu Akbar." },
  { name: "Qiyam", img: "qiyam", text: "Stand still and recite Surah Al-Fatiha." },
  { name: "Ruku", img: "ruku", text: "Bow down, with hands on the knees." },
  { name: "Qawmah", img: "qawmah", text: "Stand up straight again." },
  { name: "Sujood", img: "sujood", text: "Forehead and nose down on the mat." },
  { name: "Jalsa", img: "jalsa", text: "Sit up for a moment." },
  { name: "Second Sujood", img: "sujood", text: "Down on the mat once more." },
  { name: "Tashahhud", img: "tashahhud", text: "Sit and recite At-Tahiyyat." },
  { name: "Salam", img: "salam", text: "Turn the face to each side with salam." },
]
const LAST = STEPS.length - 1

/**
 * Chapter 6: the child's prayer mat. Each step of salah shows its picture and
 * weaves its patterns, the same drawing as the kids' Namaz page.
 */
export function PrayMat() {
  const [at, setAt] = useState(0)
  /** Only a tap weaves a pattern in; the first one is there when the page opens. */
  const [fresh, setFresh] = useState(-1)
  const step = STEPS[at]
  const markup = useMemo(
    () => matMarkup("forest", STEPS.length, (i) => i <= at, at + 1, fresh),
    [at, fresh],
  )

  const next = () => {
    const to = at === LAST ? 0 : at + 1
    setAt(to)
    setFresh(to)
  }

  return (
    <div
      className="pray-card"
      style={{
        background: "#FFFFFF",
        border: `1.5px solid ${mix(ROSE, 45)}`,
        boxShadow: SHADOW,
      }}
    >
      <svg
        viewBox="10 10 280 440"
        role="img"
        aria-label={`Prayer mat: ${at + 1} of ${STEPS.length} steps woven`}
        className="pray-mat"
        // Fixed artwork from lib/namaz-mat.ts, never user or database text.
        dangerouslySetInnerHTML={{ __html: markup }}
      />
      <Image
        src={`/namaz/${step.img}.jpg`}
        alt={`A child on a prayer mat: ${step.name}`}
        width={1200}
        height={900}
        sizes="(max-width: 760px) 90vw, 520px"
        className="pray-pic"
      />
      <div aria-live="polite" className="pray-text">
        <span style={{ ...f(700, "15px", "1.2", BODY), color: "#864848" }}>
          Step {at + 1} of {STEPS.length}
        </span>
        <h3 style={{ margin: 0, ...f(700, "28px", "1.1", HEAD), color: INK }}>{step.name}</h3>
        <p style={{ margin: 0, ...f(400, "17px", "1.5", BODY), color: "#4F3F3F" }}>{step.text}</p>
      </div>
      <button
        type="button"
        onClick={next}
        className="press pray-next"
        style={{
          minHeight: 52,
          padding: "12px 24px",
          borderRadius: 999,
          border: "none",
          background: GREEN,
          color: "#FFFFFF",
          cursor: "pointer",
          ...f(700, "18px", "1.2", HEAD),
        }}
      >
        {at === LAST ? "Start again" : `Next: ${STEPS[at + 1].name}`}
      </button>
    </div>
  )
}
