import { masjid, moon } from "@/lib/ramadan-chart"

/** The month's moons, new to full and back, rising and setting in one arc. */
const PHASES = [2, 5, 7, 10, 15, 20, 23, 25, 28]
const MOONS =
  `<defs><radialGradient id="hero-lit" cx=".36" cy=".3" r=".8"><stop stop-color="#fff"/><stop offset=".5" stop-color="#FFF6DC"/><stop offset="1" stop-color="#EFD9A4"/></radialGradient><radialGradient id="hero-dim" cx=".36" cy=".3" r=".8"><stop stop-color="#E9E2F4"/><stop offset="1" stop-color="#B9A9D6"/></radialGradient><radialGradient id="hero-glow"><stop offset=".3" stop-color="#FFF3CF"/><stop offset="1" stop-color="#FFF3CF" stop-opacity="0"/></radialGradient><radialGradient id="hero-shade"><stop stop-color="#5E4E86" stop-opacity=".38"/><stop offset="1" stop-color="#5E4E86" stop-opacity="0"/></radialGradient></defs>` +
  PHASES.map((day, i) => {
    const t = (i - 4) / 4
    const x = 450 + t * 400
    const y = 50 + 70 * t * t
    const r = Math.round(38 - 17 * Math.abs(t))
    const behind = t
      ? `<ellipse cx="${x + 3}" cy="${y + r * 0.45}" rx="${r * 1.2}" ry="${r}" fill="url(#hero-shade)"/>`
      : `<circle cx="${x}" cy="${y}" r="86" fill="url(#hero-glow)"/>`
    return behind + moon(day, x, y, r, "url(#hero-dim)", "#C9BCE0", "url(#hero-lit)")
  }).join("")

/** Each dome, wall and minaret takes the gradient on its own, so each one looks round. */
const MASJID =
  `<defs><linearGradient id="hero-wall"><stop stop-color="#B3A2D0"/><stop offset=".36" stop-color="#E4DBF0"/><stop offset="1" stop-color="#A08DC3"/></linearGradient><linearGradient id="hero-door" x2="0" y2="1"><stop stop-color="#FFE9B4"/><stop offset="1" stop-color="#F3C676"/></linearGradient></defs>` +
  masjid(0, 0, 1, "url(#hero-wall)") +
  [
    [0, 20, 44],
    [-45, 11, 24],
    [45, 11, 24],
  ]
    .map(
      ([x, w, h]) =>
        `<path transform="translate(${x} 30)" d="M${-w / 2} 0V${-h * 0.62}Q${-w / 2} ${-h * 0.86} 0 ${-h}Q${w / 2} ${-h * 0.86} ${w / 2} ${-h * 0.62}V0Z" fill="url(#hero-door)"/>`,
    )
    .join("")

/** A small hanging lantern; `id` keeps the two apart. */
function Lantern({ id, className }: { id: string; className: string }) {
  const url = (name: string) => `url(#${id}-${name})`
  return (
    <svg viewBox="0 0 160 420" aria-hidden="true" className={`absolute top-0 ${className}`}>
      <defs>
        <linearGradient id={`${id}-gold`}>
          <stop stopColor="#BE9250" />
          <stop offset=".38" stopColor="#F9E7BC" />
          <stop offset="1" stopColor="#B88A46" />
        </linearGradient>
        <linearGradient id={`${id}-glass`}>
          <stop stopColor="#E9B565" />
          <stop offset=".45" stopColor="#FFF3CE" />
          <stop offset="1" stopColor="#E3AA58" />
        </linearGradient>
        <radialGradient id={`${id}-glow`}>
          <stop stopColor="#FFE7AE" stopOpacity=".95" />
          <stop offset="1" stopColor="#FFE7AE" stopOpacity="0" />
        </radialGradient>
      </defs>
      <circle cx="80" cy="306" r="80" fill={url("glow")} />
      <path d="M80 0V212" stroke="#CDA763" strokeWidth="2" />
      <circle cx="80" cy="220" r="7" fill="none" stroke={url("gold")} strokeWidth="4" />
      <path d="M74 227H86C88 246 116 246 122 262H38C44 246 72 246 74 227Z" fill={url("gold")} />
      <path d="M44 266H116Q134 306 108 350H52Q26 306 44 266Z" fill={url("glass")} />
      <path
        d="M80 266V350M62 266Q50 306 67 350M98 266Q110 306 93 350M37 306H123"
        fill="none"
        stroke="#B98B48"
        strokeWidth="3"
      />
      <rect x="34" y="259" width="92" height="9" rx="4.5" fill={url("gold")} />
      <rect x="42" y="347" width="76" height="9" rx="4.5" fill={url("gold")} />
      <path d="M58 356H102L92 368H68Z" fill={url("gold")} />
      <circle cx="80" cy="374" r="5" fill={url("gold")} />
    </svg>
  )
}

/** A hill lit along its crest, shading whatever stands behind it. */
function Hill({ id, crest, top, base }: { id: string; crest: string; top: string; base: string }) {
  return (
    <>
      <defs>
        <linearGradient id={id} x2="0" y2="1">
          <stop stopColor={top} />
          <stop offset=".6" stopColor={base} />
        </linearGradient>
      </defs>
      {[18, 13, 8, 4].map((w) => (
        <path key={w} d={crest} fill="none" stroke="#5E4E86" strokeOpacity=".03" strokeWidth={w} />
      ))}
      <path d={`${crest}V200H0Z`} fill={`url(#${id})`} />
    </>
  )
}

/** Full-width dusk scene behind the page title; its front hill is the page's own cream. */
export function RamadanHero({ title, intro }: { title: string; intro: string }) {
  return (
    <header className="relative left-1/2 -mt-10 w-screen -translate-x-1/2 overflow-hidden bg-[linear-gradient(#DDD5EB,#EFE8F1_55%,#FBEFE6)] px-4 pb-36 pt-9 text-center sm:pb-48 sm:pt-12">
      <Lantern id="hero-l1" className="left-[5%] hidden h-[400px] xl:block" />
      <Lantern id="hero-l2" className="right-[4%] -mt-[110px] hidden h-[340px] xl:block" />
      <svg
        viewBox="0 0 900 150"
        aria-hidden="true"
        className="mx-auto block h-auto w-full max-w-[760px] overflow-visible"
        dangerouslySetInnerHTML={{ __html: MOONS }}
      />
      <h1 className="relative mx-auto mt-1 max-w-[17ch] text-balance text-[40px] font-bold leading-[1.05] !text-[#3F3658] [font-family:var(--font-heading)] sm:-mt-3 sm:text-6xl">
        {title}
      </h1>
      <p className="relative mx-auto mt-4 max-w-[44ch] text-balance text-lg text-[#554A70] sm:text-xl">
        {intro}
      </p>
      <svg
        viewBox="0 0 1440 200"
        preserveAspectRatio="none"
        aria-hidden="true"
        className="absolute inset-x-0 bottom-0 h-32 w-full sm:h-44"
      >
        <Hill
          id="hero-h1"
          crest="M0 96C240 20 470 40 720 92S1210 118 1440 44"
          top="#EDE6F5"
          base="#CFC2E2"
        />
      </svg>
      <svg
        viewBox="-100 -92 200 124"
        aria-hidden="true"
        className="absolute bottom-[44px] right-[7%] w-28 sm:bottom-[62px] sm:right-[13%] sm:w-48"
        dangerouslySetInnerHTML={{ __html: MASJID }}
      />
      <svg
        viewBox="0 0 1440 200"
        preserveAspectRatio="none"
        aria-hidden="true"
        className="absolute inset-x-0 -bottom-px h-32 w-full sm:h-44"
      >
        <Hill
          id="hero-h2"
          crest="M0 132C260 176 520 74 800 96S1250 150 1440 98"
          top="#F8EFF4"
          base="#E0D0E2"
        />
        <Hill
          id="hero-h3"
          crest="M0 158C300 118 560 190 860 170S1290 136 1440 168"
          top="#FEF7EC"
          base="#FEF7EC"
        />
      </svg>
    </header>
  )
}
