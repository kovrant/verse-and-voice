/**
 * The prayer mat drawing: 14 patterns, one per part of the prayer, as SVG markup.
 * No Arabic and no living things on it: people stand on prayer mats.
 * Everything here is fixed artwork, with no text from the database, so the
 * component can inject it as markup.
 */

/** [main, accent, light accent, cloth, soft] */
export const PALETTES = {
  forest: ["#2F5D50", "#C96F4F", "#E3B04B", "#F6EBD3", "#8FA97A"],
  ocean: ["#2B5573", "#D98363", "#EBC46A", "#F1EFE2", "#7FA3B8"],
  rose: ["#7C3F54", "#6FA3A0", "#E8B867", "#F8EADF", "#C98A8A"],
  plum: ["#4B3F72", "#C9775B", "#E6BC5C", "#F2EADF", "#9D8BB5"],
} as const
export type MatPalette = keyof typeof PALETTES

/** What each pattern is called, in prayer order. */
export const PATTERN_NAMES = [
  "the fringe",
  "the border",
  "the seven stars",
  "the one big star",
  "the bowing triangles",
  "the diamonds",
  "the side vines",
  "the arch",
  "the four corners",
  "the inner arch",
  "the tall plant",
  "the two round flowers",
  "the little stars",
  "a flower on each side",
]
const COUNT = PATTERN_NAMES.length

/** Bottom layer first. */
const DRAW_ORDER = [0, 1, 6, 5, 8, 4, 2, 7, 9, 12, 3, 10, 11, 13]
/** Unwoven patterns: a faint outline of what is to come. */
const FAINT = ["#B9AC92", "#B9AC92", "#B9AC92", "#F3EAD8", "#B9AC92"]

/**
 * Which part of the prayer weaves pattern `k`. One each for the 14 parts we
 * ship; if the teacher adds or removes parts, the patterns spread over them, so
 * the mat is always finished when the last part is.
 */
export function partOfPattern(k: number, partCount: number): number {
  return Math.min(partCount - 1, Math.floor((k * partCount) / COUNT))
}

function star(x: number, y: number, r: number, n: number, k: number, fill: string) {
  let d = ""
  for (let i = 0; i < n * 2; i++) {
    const a = (Math.PI * i) / n - Math.PI / 2
    const q = i % 2 ? r * k : r
    d += `${i ? "L" : "M"}${(x + q * Math.cos(a)).toFixed(1)} ${(y + q * Math.sin(a)).toFixed(1)}`
  }
  return `<path d="${d}Z" fill="${fill}"/>`
}

function flower(x: number, y: number, r: number, n: number, fill: string, centre: string) {
  let s = ""
  for (let i = 0; i < n; i++)
    s += `<ellipse cx="${x}" cy="${y - r * 0.58}" rx="${r * 0.3}" ry="${r * 0.44}" fill="${fill}" transform="rotate(${(360 / n) * i} ${x} ${y})"/>`
  return `${s}<circle cx="${x}" cy="${y}" r="${r * 0.24}" fill="${centre}"/>`
}

const arch = (i: number) =>
  `M${80 + i} 340V${196 + i * 0.3}C${80 + i} ${150 + i * 0.4} ${128 + i * 0.2} ${136 + i} 150 ${92 + i * 1.5}C${172 - i * 0.2} ${136 + i} ${220 - i} ${150 + i * 0.4} ${220 - i} ${196 + i * 0.3}V340Z`

function patterns([a, b, c, d, e]: readonly string[]): string[] {
  const L: string[] = []
  let s = ""
  for (let x = 23; x <= 278; x += 6.06)
    s += `<path d="M${x} 30V15M${x} 430V445" stroke="${c}" stroke-width="2.6" stroke-linecap="round"/>`
  L[0] = s
  L[1] = `<path fill-rule="evenodd" d="M20 30H280V430H20ZM46 56V404H254V56Z" fill="${a}"/><rect x="24" y="34" width="252" height="392" fill="none" stroke="${c}" stroke-width="1.6"/>`
  s = ""
  for (let i = 0; i < 7; i++) s += star(75 + i * 25, 366, 9.5, 8, 0.55, i % 2 ? c : b)
  L[2] = `<rect x="62" y="351" width="176" height="31" rx="3" fill="${a}" opacity=".16"/>` + s
  L[3] =
    star(150, 208, 35, 8, 0.62, b) + star(150, 208, 24, 8, 0.62, c) + star(150, 208, 12, 8, 0.62, d)
  s = ""
  for (let y = 59; y < 398; y += 11.45)
    s += `<path d="M47 ${y}L59 ${y + 5.2}L47 ${y + 10.4}Z M253 ${y}L241 ${y + 5.2}L253 ${y + 10.4}Z"/>`
  for (let x = 61; x < 236; x += 11.1)
    s += `<path d="M${x} 57L${x + 5.3} 68L${x + 10.6} 57Z M${x} 403L${x + 5.3} 392L${x + 10.6} 403Z"/>`
  L[4] = `<g fill="${b}">${s}</g>`
  s = ""
  for (let i = 0; i < 9; i++) {
    const x = 62 + i * 22
    for (const y of [43, 417])
      s += `<path d="M${x} ${y - 7}L${x + 8} ${y}L${x} ${y + 7}L${x - 8} ${y}Z" fill="${c}"/><path d="M${x} ${y - 3}L${x + 3.4} ${y}L${x} ${y + 3}L${x - 3.4} ${y}Z" fill="${b}"/>`
  }
  L[5] = s
  s = ""
  for (const x of [33, 267]) {
    let w = `M${x} 64`
    for (let i = 0; i < 14; i++) w += `q${i % 2 ? -9 : 9} 11.9 0 23.8`
    s += `<path d="${w}" fill="none" stroke="${e}" stroke-width="2.2"/>`
    for (let i = 0; i < 14; i++) {
      const y = 76 + i * 23.8,
        k = i % 2 ? 1 : -1
      s += `<ellipse cx="${x + k * 3.5}" cy="${y}" rx="5.2" ry="2.7" fill="${c}" transform="rotate(${k * 35} ${x + k * 3.5} ${y})"/>`
    }
  }
  L[6] = s
  L[7] = `<path d="${arch(0)}" fill="${e}" fill-opacity=".34" stroke="${a}" stroke-width="5" stroke-linejoin="round"/>`
  L[8] = [
    [33, 43],
    [267, 43],
    [33, 417],
    [267, 417],
  ]
    .map(
      ([x, y]) =>
        `<rect x="${x - 11}" y="${y - 11}" width="22" height="22" rx="3" fill="${b}"/>` +
        flower(x, y, 10.5, 8, d, c),
    )
    .join("")
  L[9] = `<path d="${arch(11)}" fill="none" stroke="${c}" stroke-width="2.6" stroke-dasharray="7 4"/>`
  s = `<path d="M150 336V262" stroke="${a}" stroke-width="3.4" stroke-linecap="round"/>`
  for (let i = 0; i < 4; i++)
    for (const k of [-1, 1]) {
      const y = 324 - i * 16
      s += `<path d="M150 ${y}q${k * (24 - i * 3)} ${-2} ${k * (26 - i * 4)} -18q${-k * (20 - i * 3)} 0 ${-k * (26 - i * 4)} 18Z" fill="${a}"/>`
    }
  L[10] = s + star(150, 258, 8, 6, 0.5, b)
  L[11] = flower(84, 98, 17, 10, b, c) + flower(216, 98, 17, 10, b, c)
  L[12] = [
    [112, 196],
    [188, 196],
    [104, 236],
    [196, 236],
    [122, 166],
    [178, 166],
    [150, 150],
    [118, 262],
    [182, 262],
  ]
    .map(([x, y]) => star(x, y, 5, 4, 0.4, c))
    .join("")
  L[13] = flower(111, 309, 14, 6, b, d) + flower(189, 309, 14, 6, b, d)
  return L
}

/** The whole mat. `next` pulses, `fresh` weaves itself in from the top. */
export function matMarkup(
  palette: MatPalette,
  partCount: number,
  isWoven: (part: number) => boolean,
  next = -1,
  fresh = -1,
): string {
  const colour = patterns(PALETTES[palette])
  const faint = patterns(FAINT)
  const layers = DRAW_ORDER.map((k) => {
    const part = partOfPattern(k, partCount)
    const woven = isWoven(part)
    const cls = !woven ? (part === next ? "namaz-next" : "namaz-todo") : ""
    const clip = woven && part === fresh ? ' clip-path="url(#namaz-wipe)"' : ""
    return `<g data-part="${part}" class="${cls}"${clip}>${woven || part === next ? colour[k] : faint[k]}</g>`
  }).join("")
  return `<defs><pattern id="namaz-weave" width="4" height="4" patternUnits="userSpaceOnUse"><path d="M0 1H4M1 0V4" stroke="#8b7650" stroke-opacity=".13" stroke-width=".8"/></pattern><clipPath id="namaz-wipe"><rect class="namaz-wipe" width="300" height="460"/></clipPath></defs><rect x="20" y="30" width="260" height="400" rx="2" fill="#F6ECD6"/>${layers}<rect x="20" y="30" width="260" height="400" fill="url(#namaz-weave)" pointer-events="none"/>`
}
