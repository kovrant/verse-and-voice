/**
 * Draws the printable Ramadan charts on /ramadan-chart-for-kids as SVG strings, so
 * the preview, the print-out and the saved picture are the same drawing.
 * Owner's brief: soft and calm. Pale tints, thin lines, light type, empty space,
 * and no icons repeated on every day.
 */

export interface Goal {
  label: string
  color: string
  /** Icon paths on a 24 grid; only the goal picker shows them. */
  icon?: string
}

export const GOALS: Goal[] = [
  {
    label: "Fast today",
    color: "#CB9273",
    icon: '<path d="M3 18h18M6.5 14.5a5.5 5.5 0 0 1 11 0M12 3v3M4 8l2 1.6M20 8l-2 1.6"/>',
  },
  {
    label: "Pray 5 times",
    color: "#6FA79B",
    icon: '<path d="M6 4h12v16H6zM9 16.5V11a3 3 0 0 1 6 0v5.5zM8 20v2M12 20v2M16 20v2M8 4V2M12 4V2M16 4V2"/>',
  },
  {
    label: "Read Quran",
    color: "#7FA0C6",
    icon: '<path d="M12 6.5C9.5 4.5 6 4.5 3 5.5v13c3-1 6.5-1 9 1 2.5-2 6-2 9-1v-13c-3-1-6.5-1-9 1zM12 6.5v13"/>',
  },
  {
    label: "Learn a dua",
    color: "#A591C6",
    icon: '<path d="M4 4.5h16v11.5h-9l-4.5 4V16H4zM8 8.5h8M8 12h5"/>',
  },
  {
    label: "Help at home",
    color: "#C9AA62",
    icon: '<path d="M3 11.5 12 4l9 7.5M5.5 10v10h13V10M10 20v-5.5h4V20"/>',
  },
  {
    label: "Give charity",
    color: "#CF8FA3",
    icon: '<path d="M4 11.5h16V20H4zM3 7.5h18v4H3zM12 7.5V20M12 7.5C8 7.5 7 3 9.5 3 11.5 3 12 7.5 12 7.5S12.5 3 14.5 3C17 3 16 7.5 12 7.5"/>',
  },
  {
    label: "Be kind",
    color: "#D4938A",
    icon: '<path d="M12 20C5 15 3 12 3 8.7A4.6 4.6 0 0 1 12 7a4.6 4.6 0 0 1 9 1.7C21 12 19 15 12 20z"/>',
  },
  {
    label: "Remember Allah",
    color: "#97AB74",
    icon: '<circle cx="12" cy="10.5" r="7" stroke-width="3.6" stroke-dasharray="0 5.5"/><path d="M12 18v4"/>',
  },
]
export const OWN_GOAL_COLOR = "#8E9AA8"
export const MAX_GOALS = 5

interface Theme {
  /** Text. */
  ink: string
  mid: string
  soft: string
}
export const THEMES = {
  Lilac: { ink: "#5E5478", mid: "#C9BFDC", soft: "#E9E4F1" },
  Sage: { ink: "#4C6351", mid: "#B9CCB4", soft: "#E5EDE2" },
  Sky: { ink: "#43617A", mid: "#B5CDDC", soft: "#E2ECF2" },
  Sand: { ink: "#765A45", mid: "#E0CAB2", soft: "#F5ECE0" },
} satisfies Record<string, Theme>
export type ThemeName = keyof typeof THEMES

/** Width of `text` in px at `size`, weight 500, in the body font. */
export type Measure = (text: string, size: number) => number
/** Good enough before the font can be measured (server render). */
export const roughMeasure: Measure = (text, size) => text.length * size * 0.54

const WHITE = "#FFFFFF"
const PAPER = "#FFFEFB"
const MOONLIGHT = "#FFFAEA"

export function esc(s: string) {
  return s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`)
}

export function chartTitle(name: string) {
  const n = name.trim()
  if (!n) return "My Ramadan"
  // An English 's reads wrongly after an Arabic or Urdu name.
  return /^[\u0000-\u024f’ ]+$/.test(n) ? `${n}’s Ramadan` : `Ramadan chart: ${n}`
}

/** `p` of color a over color b. */
function mix(a: string, b: string, p: number) {
  const ch = (h: string, i: number) => parseInt(h.slice(i, i + 2), 16)
  return (
    "#" +
    [1, 3, 5]
      .map((i) =>
        Math.round(ch(a, i) * p + ch(b, i) * (1 - p))
          .toString(16)
          .padStart(2, "0"),
      )
      .join("")
  )
}

const n1 = (v: number) => +v.toFixed(1)

const text = (
  x: number,
  y: number,
  size: number,
  fill: string,
  s: string,
  weight = 500,
  anchor = "middle",
) =>
  `<text x="${n1(x)}" y="${n1(y)}" text-anchor="${anchor}" font-weight="${weight}" font-size="${n1(size)}" fill="${fill}">${s}</text>`

const dayNumber = (x: number, y: number, day: number, ink: string) =>
  text(x, y + 7, 20, ink, String(day), 600)

/** One open circle to check off, in the goal's color. */
const dot = (g: Goal, x: number, y: number) =>
  `<circle cx="${n1(x)}" cy="${n1(y)}" r="8.5" fill="#fff" stroke="${g.color}" stroke-width="2"/>`

const dots = (goals: Goal[], x: number, y: number, step = 24) =>
  goals.map((g, j) => dot(g, x + (j - (goals.length - 1) / 2) * step, y)).join("")

const crescent = (x: number, y: number, r: number, fill: string) =>
  `<path transform="translate(${x} ${n1(y)})" d="M${n1(r * 0.5)} ${n1(-r * 0.87)}A${r} ${r} 0 1 0 ${n1(r * 0.5)} ${n1(r * 0.87)}A${n1(r * 0.8)} ${n1(r * 0.8)} 0 1 1 ${n1(r * 0.5)} ${n1(-r * 0.87)}Z" fill="${fill}"/>`

/** A small far-away masjid in one flat pale shape. */
export function masjid(x: number, y: number, scale: number, fill: string) {
  const dome = (cx: number, cy: number, w: number, h: number) =>
    `<path d="M${cx - w / 2} ${cy}C${n1(cx - w * 0.68)} ${n1(cy - h * 0.55)} ${n1(cx - w * 0.16)} ${n1(cy - h * 0.66)} ${cx} ${cy - h}C${n1(cx + w * 0.16)} ${n1(cy - h * 0.66)} ${n1(cx + w * 0.68)} ${n1(cy - h * 0.55)} ${cx + w / 2} ${cy}ZM${cx - 0.8} ${cy - h + 3}v${-h * 0.25}h1.6v${h * 0.25}Z"/>`
  const minaret = (m: number) =>
    `<rect x="${m - 6}" y="-68" width="12" height="98"/>` + dome(m, -68, 14, 18)
  return `<g transform="translate(${x} ${n1(y)}) scale(${scale})" fill="${fill}">${dome(0, -34, 62, 44)}${dome(-48, -24, 28, 20)}${dome(48, -24, 28, 20)}<path d="M-66 30V-25H-30V-35H30V-25H66V30Z"/>${minaret(-86)}${minaret(86)}</g>`
}

/** The moon's lit shape on a night of the month. */
export function moon(day: number, x: number, y: number, r: number, shade: string, line: string) {
  const phase = (2 * Math.PI * day) / 29.53
  // Thinnest crescents widened: at true size nights 1-3 and 27-30 show nothing to color.
  const widened: Record<number, number> = {
    1: 0.88,
    2: 0.8,
    3: 0.7,
    27: 0.76,
    28: 0.82,
    29: 0.87,
    30: 0.91,
  }
  const k = widened[day] ?? Math.cos(phase)
  const waxing = phase < Math.PI ? 1 : -1
  return `<g transform="translate(${n1(x)} ${n1(y)})"><circle r="${r}" fill="${shade}"/><path transform="scale(${waxing} 1)" d="M0 ${-r}A${r} ${r} 0 0 1 0 ${r}A${n1(Math.abs(k) * r)} ${r} 0 0 ${k > 0 ? 0 : 1} 0 ${-r}Z" fill="${MOONLIGHT}"/><circle r="${r}" fill="none" stroke="${line}" stroke-width="1.2"/></g>`
}

/** Goal names with their circles, wrapped to `max`. */
function goalKey(goals: Goal[], y: number, ink: string, measure: Measure, max = 700) {
  const GAP = 30
  const rows: { g: Goal; w: number }[][] = []
  const width = (row: { w: number }[]) => row.reduce((t, i) => t + i.w + GAP, -GAP)
  for (const g of goals) {
    const item = { g, w: 26 + measure(g.label, 19) }
    const row = rows[rows.length - 1]
    if (row && width([...row, item]) <= max) row.push(item)
    else rows.push([item])
  }
  // 4 + 1 looks like a mistake; 3 + 2 doesn't.
  const last = rows[rows.length - 1]
  const prev = rows[rows.length - 2]
  if (last && prev && prev.length - last.length > 1) last.unshift(...prev.splice(-1))
  const svg = rows
    .map((row, r) => {
      let x = 400 - width(row) / 2
      return row
        .map(({ g, w }) => {
          const out =
            dot(g, x + 9, y + r * 32) +
            text(x + 26, y + r * 32 + 6.5, 19, ink, esc(g.label), 500, "start")
          x += w + GAP
          return out
        })
        .join("")
    })
    .join("")
  return { svg, h: rows.length * 32 }
}

interface Draw extends Theme {
  goals: Goal[]
  title: string
  measure: Measure
}

function heading({ title, ink, measure }: Draw, y: number, sub: string, max = 640) {
  const size = Math.min(58, (58 * max) / measure(title, 58))
  return text(400, y, size, ink, esc(title)) + text(400, y + 40, 19, ink, sub)
}

const month = (fn: (day: number, x: number, row: number) => string, x0 = 112, dx = 144) =>
  Array.from({ length: 30 }, (_, i) => fn(i + 1, x0 + (i % 5) * dx, Math.floor(i / 5))).join("")

const page = (fill: string) => `<rect width="800" height="1080" fill="${fill}"/>`

function moonlight(d: Draw) {
  const { goals, ink, mid, soft } = d
  const key = goalKey(goals, 168, ink, d.measure)
  const y0 = 190 + key.h
  const H = (905 - y0) / 6
  const r = 30
  return (
    page(mix(soft, WHITE, 0.7)) +
    `<path d="M0 975Q180 905 400 955T800 930V1080H0Z" fill="${mix(mid, WHITE, 0.4)}"/>` +
    masjid(640, 985, 0.62, mix(mid, WHITE, 0.62)) +
    `<path d="M0 1010Q240 950 460 990T800 965V1080H0Z" fill="${mix(mid, WHITE, 0.62)}"/>` +
    heading(
      d,
      88,
      goals.length
        ? "Check a circle for each goal, then color in the moon."
        : "Color in one moon every day.",
    ) +
    key.svg +
    month((day, x, row) => {
      const y = y0 + row * H + r
      return (
        moon(day, x, y, r, mix(mid, WHITE, 0.75), mid) +
        dayNumber(x, y, day, ink) +
        dots(goals, x, y + r + 17)
      )
    })
  )
}

function branch(d: Draw) {
  const { goals, ink, mid, soft } = d
  const key = goalKey(goals, 168, ink, d.measure)
  const y0 = 214 + key.h
  const step = (968 - y0) / 14
  const stem = (y: number) => 400 + 14 * Math.sin((y - y0) / 130)
  let line = ""
  for (let y = y0 - 26; y <= 1012; y += 8) line += `${line ? "L" : "M"}${n1(stem(y))} ${n1(y)}`
  let leaves = ""
  for (let i = 0; i < 30; i++) {
    const side = i % 2 ? 1 : -1
    const y = y0 + Math.floor(i / 2) * step
    const x = stem(y + 12)
    const fill = i % 4 < 2 ? mix(soft, WHITE, 0.8) : mix(mid, WHITE, 0.45)
    leaves +=
      `<g transform="translate(${n1(x)} ${n1(y + 12)}) scale(${side} 1) rotate(-9)"><path d="M0 0C30 -26 84 -28 124 -4C88 20 34 20 0 0Z" fill="${fill}" stroke="${mid}" stroke-width="1.4"/></g>` +
      dayNumber(x + side * 62, y + 1, i + 1, ink)
    // Same left-to-right goal order on both sides of the branch.
    goals.forEach((g, j) => {
      leaves += dot(g, x + side * 154 + (side > 0 ? j : j - goals.length + 1) * 25, y - 6)
    })
  }
  return (
    page(PAPER) +
    heading(
      d,
      88,
      goals.length
        ? "Check a circle for each goal, then color that day’s leaf."
        : "Color one leaf every day and watch the branch fill.",
    ) +
    key.svg +
    `<path d="${line}" fill="none" stroke="${mid}" stroke-width="3" stroke-linecap="round"/>` +
    leaves
  )
}

function arch(d: Draw) {
  const { goals, ink, mid, soft } = d
  const key = goalKey(goals, 318, ink, d.measure, 560)
  const y0 = 332 + key.h
  const H = (996 - y0) / 6
  const r = Math.min(27, (H - (goals.length ? 36 : 16)) / 2)
  const layer = (i: number, fill: string) => {
    const shoulder = n1(210 + i * 0.3)
    return `<path d="M${50 + i} 1012V372C${50 + i} ${shoulder} ${n1(270 + i * 0.4)} ${150 + i} 400 ${34 + i * 1.5}C${n1(530 - i * 0.4)} ${150 + i} ${750 - i} ${shoulder} ${750 - i} 372V1012Z" fill="${fill}"/>`
  }
  return (
    page(mix(soft, WHITE, 0.75)) +
    layer(0, mix(mid, WHITE, 0.5)) +
    layer(16, mix(soft, WHITE, 0.85)) +
    layer(32, WHITE) +
    crescent(402, 150, 15, mid) +
    heading(
      d,
      242,
      goals.length
        ? "Check a circle for each goal, then color the day."
        : "Color in one circle every day.",
      350,
    ) +
    key.svg +
    month(
      (day, x, row) => {
        const y = y0 + row * H + r
        return (
          `<circle cx="${x}" cy="${n1(y)}" r="${n1(r)}" fill="${mix(soft, WHITE, 0.55)}" stroke="${mid}" stroke-width="1.4"/>` +
          dayNumber(x, y, day, ink) +
          dots(goals, x, y + r + 16, goals.length > 4 ? 20.5 : 24)
        )
      },
      158,
      121,
    )
  )
}

function dunes(d: Draw) {
  const { goals, ink, mid, soft } = d
  const key = goalKey(goals, 168, ink, d.measure)
  const y0 = 286 + key.h
  const H = (1018 - y0) / 6
  const r = Math.min(27, (H - 46) / 2)
  let layers = ""
  for (let i = 0; i < 6; i++) {
    const y = y0 + i * H - 6
    layers += `<path d="M0 ${n1(y)}C130 ${n1(y + 23.4)} 270 ${n1(y + 23.4)} 400 ${n1(y)}S670 ${n1(y - 23.4)} 800 ${n1(y)}V1080H0Z" fill="${mix(mix(mid, soft, i / 9), WHITE, 0.42 + i * 0.09)}"/>`
  }
  return (
    page(PAPER) +
    heading(
      d,
      88,
      goals.length
        ? "Check a circle for each goal, then color the day."
        : "Color in one circle every day.",
    ) +
    key.svg +
    crescent(150, y0 - 46, 20, mix(mid, WHITE, 0.8)) +
    masjid(590, y0 - 24, 1, mix(mid, WHITE, 0.45)) +
    layers +
    month((day, x, row) => {
      const y = y0 + row * H + r + 16 + 9 * Math.sin((x / 800) * 2 * Math.PI)
      return (
        `<circle cx="${x}" cy="${n1(y)}" r="${n1(r)}" fill="#fff" fill-opacity=".85" stroke="${mid}" stroke-width="1.2"/>` +
        dayNumber(x, y, day, ink) +
        dots(goals, x, y + r + 14)
      )
    })
  )
}

const DRAW = { Moonlight: moonlight, Branch: branch, Arch: arch, Dunes: dunes }
export type DesignName = keyof typeof DRAW
export const DESIGNS = Object.keys(DRAW) as DesignName[]

/** The Verse & Voice logo (site-chrome's Logo, without its animation) at 30px. */
const LOGO = `<g transform="translate(34 1034) scale(.625)"><rect width="48" height="48" rx="13" fill="#E6E6D3"/>${[
  [13.6, "#6FA3A0"],
  [18.1, "#9D8BB5"],
  [22.7, "#C96F4F"],
  [27.3, "#E3B04B"],
  [31.8, "#8FA97A"],
]
  .map(([x, c]) => `<rect x="${x}" y="13" width="2.6" height="12" rx="1.3" fill="${c}"/>`)
  .join(
    "",
  )}<path d="M9 29Q16.5 26 24 29L24 39Q16.5 36 9 39ZM24 29Q31.5 26 39 29L39 39Q31.5 36 24 39Z" fill="#fff" stroke="#2E3A2F" stroke-width="1.6" stroke-linejoin="round"/><circle cx="40" cy="8.5" r="3.4" fill="#E3B04B"/></g>`

/** The inside of one chart's <svg viewBox="0 0 800 1080">. */
export function chartSvg(
  design: DesignName,
  theme: ThemeName,
  name: string,
  goals: Goal[],
  measure: Measure = roughMeasure,
) {
  const colors = THEMES[theme]
  return (
    DRAW[design]({ ...colors, goals, title: chartTitle(name), measure }) +
    LOGO +
    text(74, 1055, 17, colors.ink, "Verse &amp; Voice", 600, "start") +
    text(766, 1055, 16, colors.ink, "Free Quran trial class: versenvoice.com", 500, "end")
  )
}
