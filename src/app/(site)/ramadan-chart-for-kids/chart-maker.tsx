"use client"

import { useEffect, useMemo, useRef, useState } from "react"

import { type ChartAction } from "@/lib/chart-counts"
import {
  chartSvg,
  chartTitle,
  type DesignName,
  DESIGNS,
  GOALS,
  MAX_GOALS,
  type Measure,
  OWN_GOAL_COLOR,
  roughMeasure,
  type ThemeName,
  THEMES,
} from "@/lib/ramadan-chart"

const LEGEND = "mb-2.5 block p-0 text-2xl font-bold leading-tight [font-family:var(--font-heading)]"
const FIELD =
  "w-full rounded-xl border-2 border-[#C9BD9F] bg-white px-4 py-3.5 text-lg font-semibold text-[#2E3A2F] placeholder:font-normal placeholder:text-[#756F5E]"
const FOCUS =
  "has-[:focus-visible]:outline has-[:focus-visible]:outline-[3px] has-[:focus-visible]:outline-offset-4 has-[:focus-visible]:outline-[#A9552B]"

const toDataUrl = (blob: Blob) =>
  new Promise<string>((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(String(reader.result))
    reader.onerror = () => reject(reader.error)
    reader.readAsDataURL(blob)
  })

function download(file: File) {
  const link = document.createElement("a")
  link.href = URL.createObjectURL(file)
  link.download = file.name
  link.click()
  setTimeout(() => URL.revokeObjectURL(link.href), 10_000)
}

/** The body font file as a data URL: an SVG drawn as a picture can't use the page's fonts. */
async function bodyFontFace(family: string) {
  const first = family.split(",")[0].replace(/["']/g, "").trim()
  for (const sheet of Array.from(document.styleSheets)) {
    let rules: CSSRule[] = []
    try {
      rules = Array.from(sheet.cssRules)
    } catch {
      continue // a browser extension's stylesheet
    }
    for (const rule of rules) {
      if (!(rule instanceof CSSFontFaceRule)) continue
      const url = rule.style.getPropertyValue("src").match(/url\(["']?([^"')]+)/)?.[1]
      const name = rule.style.getPropertyValue("font-family").replace(/["']/g, "").trim()
      if (!url || name !== first) continue
      const blob = await (await fetch(new URL(url, sheet.href ?? location.href))).blob()
      const data = await toDataUrl(blob)
      return `@font-face{font-family:Chart;src:url(${data});font-weight:400 700}`
    }
  }
  return ""
}

async function chartPng(inner: string, family: string) {
  const css = await bodyFontFace(family)
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="800" height="1080" viewBox="0 0 800 1080" font-family="Chart, sans-serif"><style>${css}</style>${inner}</svg>`
  const img = new Image()
  img.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`
  await img.decode()
  // Safari reports the image ready before its embedded font is.
  await new Promise((r) => setTimeout(r, 200))
  const canvas = document.createElement("canvas")
  canvas.width = 2000
  canvas.height = 2700
  canvas.getContext("2d")?.drawImage(img, 0, 0, 2000, 2700)
  return new Promise<Blob>((resolve, reject) =>
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("no picture"))), "image/png"),
  )
}

/** Name, goals, design and color in; a chart to print or save out. Only the tapped button and design are counted. */
export function ChartMaker() {
  const [design, setDesign] = useState<DesignName>("Lantern")
  const [theme, setTheme] = useState<ThemeName>("Lilac")
  const [name, setName] = useState("")
  const [picked, setPicked] = useState([0, 1, 2, 3])
  const [own, setOwn] = useState("")
  const [measure, setMeasure] = useState<Measure>(() => roughMeasure)
  const [message, setMessage] = useState("")
  const [saving, setSaving] = useState(false)
  const [shot, setShot] = useState<{ file: File; url: string; canShare: boolean } | null>(null)
  const sheet = useRef<HTMLDialogElement>(null)
  const chart = useRef<HTMLDivElement>(null)
  const look = useRef<HTMLDivElement>(null)

  // Real text widths once the font has loaded; the server render uses rough ones.
  useEffect(() => {
    const family = chart.current && getComputedStyle(chart.current).fontFamily
    const ctx = document.createElement("canvas").getContext("2d")
    if (!family || !ctx) return
    let live = true
    document.fonts
      .load(`500 58px ${family}`)
      .catch(() => {})
      .then(() => {
        if (!live) return
        setMeasure(() => (s: string, size: number) => {
          ctx.font = `500 ${size}px ${family}`
          return ctx.measureText(s).width
        })
      })
    return () => {
      live = false
    }
  }, [])

  const total = picked.length + (own.trim() ? 1 : 0)
  const full = total >= MAX_GOALS
  const goals = useMemo(() => {
    const list = picked.map((i) => GOALS[i])
    if (own.trim()) list.push({ label: own.trim(), color: OWN_GOAL_COLOR })
    return list
  }, [picked, own])
  const thumbs = useMemo(
    () => DESIGNS.map((d) => chartSvg(d, theme, name, goals, measure, `t-${d}`)),
    [theme, name, goals, measure],
  )
  // Its own ids: the thumbnails are hidden in print, and hidden gradients don't draw.
  const svg = useMemo(
    () => chartSvg(design, theme, name, goals, measure, "chart"),
    [design, theme, name, goals, measure],
  )
  const at = DESIGNS.indexOf(design)
  const touch = useRef(0)
  const counted = useRef(new Set<string>())

  /** Adds 1 to the teacher's daily number, once per button and design. Never the name or goals. */
  function count(action: ChartAction) {
    const key = `${action} ${design}`
    if (counted.current.has(key)) return
    counted.current.add(key)
    fetch("/api/chart-count", {
      method: "POST",
      body: JSON.stringify({ action, design }),
      keepalive: true,
    }).catch(() => {})
  }

  /** After a design or color tap: if most of the chart is off screen, bring it up under the pickers. */
  function showChart() {
    const box = chart.current?.getBoundingClientRect()
    if (!box || window.innerHeight - box.top > box.height * 0.6) return
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches
    look.current?.scrollIntoView({ behavior: still ? "auto" : "smooth", block: "start" })
  }

  function choose(i: number) {
    setDesign(DESIGNS[(i + DESIGNS.length) % DESIGNS.length])
    showChart()
  }

  async function save() {
    if (!chart.current || saving) return
    setSaving(true)
    setMessage("")
    try {
      const blob = await chartPng(svg, getComputedStyle(chart.current).fontFamily)
      const file = new File([blob], "ramadan-chart.png", { type: "image/png" })
      if (matchMedia("(pointer: coarse)").matches) {
        // Phones: a file download is easy to lose, and sharing needs a fresh tap. So show the
        // real picture to press and hold, which works in every browser, in-app ones included.
        setShot({
          file,
          url: await toDataUrl(blob),
          canShare: !!navigator.canShare?.({ files: [file] }),
        })
        sheet.current?.showModal()
      } else {
        download(file)
        setMessage("Saved as ramadan-chart.png. Look in your downloads.")
      }
      count("saved")
    } catch {
      setMessage(
        "The picture couldn't be made here. Open this page in Chrome or Safari and try again.",
      )
    } finally {
      setSaving(false)
    }
  }

  return (
    // Phones: the chart comes right after the design and color, so a tap shows what it changed.
    <div className="chart-maker flex flex-col gap-7 lg:grid lg:grid-cols-[minmax(0,1fr)_minmax(0,1.12fr)] lg:grid-rows-[auto_auto_auto_1fr] lg:gap-x-14 lg:gap-y-8">
      <div className="print:hidden lg:col-start-1">
        <label htmlFor="chart-name" className={LEGEND}>
          Child&apos;s name
        </label>
        <input
          id="chart-name"
          type="text"
          maxLength={18}
          autoComplete="off"
          placeholder="For example, Maryam"
          className={FIELD}
          value={name}
          onChange={(e) => setName(e.target.value)}
        />
      </div>
      <div ref={look} className="scroll-mt-24 space-y-5 print:hidden lg:col-start-1 lg:space-y-8">
        <fieldset className="min-w-0">
          <legend className={LEGEND}>Design</legend>
          {/* The charts stand in a ring: the chosen one faces you, the others turn away. */}
          <div
            className="relative h-[196px] touch-pan-y overflow-x-clip [perspective:900px] sm:h-[250px]"
            onTouchStart={(e) => (touch.current = e.touches[0].clientX)}
            onTouchEnd={(e) => {
              const moved = e.changedTouches[0].clientX - touch.current
              if (Math.abs(moved) > 40) choose(at + (moved < 0 ? 1 : -1))
            }}
          >
            {DESIGNS.map((d, i) => {
              const n = DESIGNS.length
              const half = Math.floor(n / 2)
              const away = ((i - at + half + n) % n) - half
              const far = Math.abs(away)
              return (
                <label
                  key={d}
                  className={`absolute left-1/2 top-2 -ml-[66px] w-[132px] cursor-pointer rounded-md transition-[transform,filter] duration-500 ease-out motion-reduce:transition-none sm:-ml-[86px] sm:w-[172px] ${FOCUS}`}
                  style={{
                    transform: `translateX(${Math.sign(away) * (far ? 28 + far * 44 : 0)}%) translateZ(${far * -110}px) rotateY(${Math.sign(away) * -38}deg)`,
                    zIndex: 10 - far,
                    filter: far ? `brightness(${1 - far * 0.05})` : undefined,
                  }}
                >
                  <input
                    type="radio"
                    name="design"
                    className="absolute opacity-0"
                    aria-label={d}
                    checked={design === d}
                    onChange={() => choose(i)}
                  />
                  <svg
                    viewBox="0 0 800 1080"
                    aria-hidden="true"
                    className={`block h-auto w-full rounded-md ${far ? "shadow-[0_6px_14px_rgba(46,58,47,0.22)]" : "shadow-[0_2px_4px_rgba(46,58,47,0.18),0_16px_26px_-6px_rgba(46,58,47,0.42)]"}`}
                    dangerouslySetInnerHTML={{ __html: thumbs[i] }}
                  />
                </label>
              )
            })}
          </div>
          <div className="mt-1 flex items-center justify-center gap-3">
            {([-1, 1] as const).map((step) => (
              <button
                key={step}
                type="button"
                aria-label={step < 0 ? "Previous design" : "Next design"}
                onClick={() => choose(at + step)}
                className={`grid h-11 w-11 place-items-center rounded-full bg-white text-[#2E3A2F] shadow-[0_1px_2px_rgba(46,58,47,0.2),0_5px_12px_-3px_rgba(46,58,47,0.3)] ${step > 0 ? "order-2" : ""}`}
              >
                <svg
                  viewBox="0 0 24 24"
                  aria-hidden="true"
                  className="h-5 w-5"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.4"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d={step < 0 ? "M15 5l-7 7 7 7" : "M9 5l7 7-7 7"} />
                </svg>
              </button>
            ))}
            <span className="order-1 w-32 text-center text-lg font-bold" aria-live="polite">
              {design}
            </span>
          </div>
        </fieldset>
        <fieldset className="flex min-w-0 items-center gap-5 lg:block">
          <legend className={`${LEGEND} float-left !mb-0 lg:float-none lg:!mb-3`}>Color</legend>
          <div className="flex flex-wrap gap-5">
            {(Object.keys(THEMES) as ThemeName[]).map((t) => (
              <label
                key={t}
                className={`relative cursor-pointer rounded-lg text-center font-semibold ${FOCUS}`}
              >
                <input
                  type="radio"
                  name="color"
                  className="absolute opacity-0"
                  checked={theme === t}
                  onChange={() => {
                    setTheme(t)
                    showChart()
                  }}
                />
                <span
                  className={`mx-auto block h-11 w-11 lg:mb-1.5 lg:h-14 lg:w-14 rounded-full border-4 border-[#FEF7EC] ${theme === t ? "ring-[3px] ring-[#2E3A2F]" : ""}`}
                  style={{
                    background: `radial-gradient(circle at 34% 28%, #fff, ${THEMES[t].soft} 34%, ${THEMES[t].mid} 100%)`,
                  }}
                />
                <span className="sr-only lg:not-sr-only">{t}</span>
              </label>
            ))}
          </div>
        </fieldset>
      </div>
      <div ref={chart} className="lg:col-start-2 lg:row-span-4 lg:row-start-1">
        <svg
          viewBox="0 0 800 1080"
          role="img"
          aria-label={`Preview: ${chartTitle(name)}, ${design} design, 30 days with ${total} daily goals`}
          className="chart-sheet block h-auto w-full lg:sticky lg:top-24 rounded-lg shadow-[0_1px_3px_rgba(46,58,47,0.16),0_12px_24px_-8px_rgba(46,58,47,0.24),0_40px_60px_-24px_rgba(46,58,47,0.38)]"
          dangerouslySetInnerHTML={{ __html: svg }}
        />
      </div>
      <div className="print:hidden lg:col-start-1">
        <fieldset className="min-w-0">
          <legend className={LEGEND}>Daily goals</legend>
          <p className="mb-3 text-[#55634F]" aria-live="polite">
            {full
              ? "5 chosen. Uncheck one to swap it."
              : `Choose up to ${MAX_GOALS}. You have ${total}.`}
          </p>
          <div className="grid grid-cols-2 gap-x-3 gap-y-1">
            {GOALS.map((g, i) => {
              const on = picked.includes(i)
              const off = !on && full
              return (
                <label
                  key={g.label}
                  className={`relative flex min-h-12 items-center gap-2.5 rounded-lg text-[17px] font-semibold leading-tight ${off ? "opacity-50" : "cursor-pointer"} ${FOCUS}`}
                >
                  <input
                    type="checkbox"
                    className="absolute opacity-0"
                    checked={on}
                    disabled={off}
                    onChange={() =>
                      setPicked((p) =>
                        on ? p.filter((x) => x !== i) : [...p, i].sort((a, b) => a - b),
                      )
                    }
                  />
                  <svg
                    viewBox="0 0 24 24"
                    aria-hidden="true"
                    className="h-10 w-10 flex-none rounded-full border-2 p-[5px]"
                    style={
                      on
                        ? { background: g.color, borderColor: g.color, color: "#26302A" }
                        : { background: "#fff", borderColor: "#C9BD9F", color: "#756F5E" }
                    }
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.9"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    dangerouslySetInnerHTML={{ __html: g.icon ?? "" }}
                  />
                  {g.label}
                </label>
              )
            })}
          </div>
          <label htmlFor="chart-own" className="mb-2 mt-3 block text-[#55634F]">
            Or write your own goal
          </label>
          <input
            id="chart-own"
            type="text"
            maxLength={22}
            autoComplete="off"
            placeholder="For example, Call Grandma"
            className={`${FIELD} disabled:opacity-50`}
            disabled={!own.trim() && full}
            value={own}
            onChange={(e) => setOwn(e.target.value)}
          />
        </fieldset>
      </div>
      <div className="print:hidden lg:col-start-1 lg:row-start-4">
        <div className="flex flex-wrap gap-3">
          <button
            type="button"
            onClick={() => {
              count("printed")
              window.print()
            }}
            className="h-14 flex-auto rounded-full border-2 border-[#2E3A2F] bg-[#2E3A2F] px-7 text-lg font-bold text-white"
          >
            Print the chart
          </button>
          <button
            type="button"
            onClick={save}
            disabled={saving}
            className="h-14 flex-auto rounded-full border-2 border-[#2E3A2F] px-7 text-lg font-bold text-[#2E3A2F]"
          >
            {saving ? "Saving…" : "Save as a picture"}
          </button>
        </div>
        <p className="mt-3 text-[#55634F]" aria-live="polite">
          {message || "Fits one A4 or US Letter page. The name stays on your device."}
        </p>
      </div>
      <dialog
        ref={sheet}
        aria-labelledby="chart-ready"
        onClose={() => setShot(null)}
        className="m-auto !outline-none max-h-[100dvh] w-[min(440px,calc(100vw-24px))] overflow-y-auto rounded-3xl bg-[#FEF7EC] p-5 text-center text-[#2E3A2F] backdrop:bg-[#2E3A2F]/60 print:hidden"
      >
        {shot && (
          <>
            <h2 id="chart-ready" className="!pt-0">
              Your chart is ready
            </h2>
            <p className="mt-1 text-[#55634F]">
              Press and hold the picture, then choose to save it to your photos.
            </p>
            {/* eslint-disable-next-line @next/next/no-img-element -- made in the browser */}
            <img
              src={shot.url}
              alt={`${chartTitle(name)} chart`}
              className="mx-auto my-4 block h-auto max-h-[56dvh] w-auto max-w-full select-auto shadow-[0_6px_22px_rgba(46,58,47,0.18)] [-webkit-touch-callout:default]"
            />
            <div className="flex flex-wrap gap-2.5">
              {shot.canShare && (
                <button
                  type="button"
                  // Closing the share menu rejects; the picture is still here to save.
                  onClick={() =>
                    navigator
                      .share({ files: [shot.file] })
                      .then(() => count("shared"))
                      .catch(() => {})
                  }
                  className="h-12 flex-1 rounded-full bg-[#2E3A2F] px-5 font-bold text-white"
                >
                  Share
                </button>
              )}
              <button
                type="button"
                onClick={() => download(shot.file)}
                className="h-12 flex-1 rounded-full border-2 border-[#2E3A2F] px-5 font-bold"
              >
                Download
              </button>
            </div>
            <button
              type="button"
              onClick={() => sheet.current?.close()}
              className="mt-2 h-11 px-6 font-bold text-[#55634F]"
            >
              Close
            </button>
          </>
        )}
      </dialog>
    </div>
  )
}
