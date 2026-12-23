"use client"

import { useEffect, useMemo, useRef, useState } from "react"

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
      const data = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader()
        reader.onload = () => resolve(String(reader.result))
        reader.onerror = () => reject(reader.error)
        reader.readAsDataURL(blob)
      })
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

/** Name, goals, design and color in; a chart to print or save out. Nothing is stored or sent. */
export function ChartMaker() {
  const [design, setDesign] = useState<DesignName>("Moonlight")
  const [theme, setTheme] = useState<ThemeName>("Lilac")
  const [name, setName] = useState("")
  const [picked, setPicked] = useState([0, 1, 2, 3])
  const [own, setOwn] = useState("")
  const [measure, setMeasure] = useState<Measure>(() => roughMeasure)
  const [message, setMessage] = useState("")
  const [saving, setSaving] = useState(false)
  const chart = useRef<HTMLDivElement>(null)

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
  const svgs = useMemo(() => {
    const goals = picked.map((i) => GOALS[i])
    if (own.trim()) goals.push({ label: own.trim(), color: OWN_GOAL_COLOR })
    return Object.fromEntries(
      DESIGNS.map((d) => [d, chartSvg(d, theme, name, goals, measure)]),
    ) as Record<DesignName, string>
  }, [theme, name, picked, own, measure])

  async function save() {
    if (!chart.current || saving) return
    setSaving(true)
    setMessage("")
    try {
      const blob = await chartPng(svgs[design], getComputedStyle(chart.current).fontFamily)
      const file = new File([blob], "ramadan-chart.png", { type: "image/png" })
      // Phones: the share sheet offers Save Image, WhatsApp and Print.
      if (matchMedia("(pointer: coarse)").matches && navigator.canShare?.({ files: [file] })) {
        await navigator.share({ files: [file] })
      } else {
        const link = document.createElement("a")
        link.href = URL.createObjectURL(blob)
        link.download = file.name
        link.click()
        setTimeout(() => URL.revokeObjectURL(link.href), 10_000)
        setMessage("Saved as ramadan-chart.png. Look in your downloads.")
      }
    } catch (e) {
      // Closing the share sheet is not a problem worth reporting.
      if (!(e instanceof DOMException && e.name === "AbortError")) {
        setMessage(
          "The picture couldn't be saved here. Open this page in Chrome or Safari and try again.",
        )
      }
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="chart-maker flex flex-col gap-7 lg:grid lg:grid-cols-[minmax(0,1fr)_minmax(0,1.12fr)] lg:grid-rows-[auto_1fr] lg:gap-x-14">
      <form
        className="space-y-8 print:hidden lg:col-start-1 lg:row-start-1"
        onSubmit={(e) => e.preventDefault()}
      >
        <fieldset className="min-w-0">
          <legend className={LEGEND}>Design</legend>
          <div className="grid grid-cols-4 gap-2.5 sm:gap-3.5">
            {DESIGNS.map((d) => (
              <label
                key={d}
                className={`relative cursor-pointer text-center text-sm font-semibold leading-tight sm:text-base ${FOCUS}`}
              >
                <input
                  type="radio"
                  name="design"
                  className="absolute opacity-0"
                  aria-label={d}
                  checked={design === d}
                  onChange={() => setDesign(d)}
                />
                <svg
                  viewBox="0 0 800 1080"
                  aria-hidden="true"
                  className={`mb-2 block h-auto w-full border border-[#DCD0B4] ${design === d ? "outline outline-[3px] outline-offset-1 outline-[#2E3A2F]" : ""}`}
                  dangerouslySetInnerHTML={{ __html: svgs[d] }}
                />
                {d}
              </label>
            ))}
          </div>
        </fieldset>

        <div>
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

        <fieldset className="min-w-0">
          <legend className={LEGEND}>Color</legend>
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
                  onChange={() => setTheme(t)}
                />
                <span
                  className={`mx-auto mb-1.5 block h-14 w-14 rounded-full border-4 border-[#FEF7EC] ${theme === t ? "ring-[3px] ring-[#2E3A2F]" : ""}`}
                  style={{ background: THEMES[t].mid }}
                />
                {t}
              </label>
            ))}
          </div>
        </fieldset>
      </form>

      <div ref={chart} className="lg:col-start-2 lg:row-span-2 lg:row-start-1">
        <svg
          viewBox="0 0 800 1080"
          role="img"
          aria-label={`Preview: ${chartTitle(name)}, ${design} design, 30 days with ${total} daily goals`}
          className="chart-sheet block h-auto w-full lg:sticky lg:top-24 shadow-[0_10px_34px_rgba(46,58,47,0.16)]"
          dangerouslySetInnerHTML={{ __html: svgs[design] }}
        />
      </div>

      <div className="print:hidden lg:col-start-1 lg:row-start-2">
        <div className="flex flex-wrap gap-3">
          <button
            type="button"
            onClick={() => window.print()}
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
    </div>
  )
}
