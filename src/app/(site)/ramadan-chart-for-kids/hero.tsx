import { masjid, moon } from "@/lib/ramadan-chart"

/** The month's moons, new to full and back, rising and setting in one arc. */
const PHASES = [2, 5, 7, 10, 15, 20, 23, 25, 28]
const MOONS = PHASES.map((day, i) => {
  const t = (i - 4) / 4
  const r = Math.round(38 - 17 * Math.abs(t))
  return moon(day, 450 + t * 400, 44 + 74 * t * t, r, "#D3C8E4", "#BFB3D6")
}).join("")

/** Full-width dusk scene behind the page title; its front hill is the page's own cream. */
export function RamadanHero({ title, intro }: { title: string; intro: string }) {
  return (
    <header className="relative left-1/2 -mt-10 w-screen -translate-x-1/2 overflow-hidden bg-[linear-gradient(#DDD5EB,#EFE8F1_55%,#FBEFE6)] px-4 pb-36 pt-9 text-center sm:pb-48 sm:pt-12">
      <svg
        viewBox="0 0 900 150"
        aria-hidden="true"
        className="mx-auto block h-auto w-full max-w-[760px]"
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
        <path d="M0 96C240 20 470 40 720 92S1210 118 1440 44V200H0Z" fill="#DCD2E8" />
      </svg>
      <svg
        viewBox="-100 -92 200 124"
        aria-hidden="true"
        className="absolute bottom-[44px] right-[7%] w-28 sm:bottom-[62px] sm:right-[13%] sm:w-48"
        dangerouslySetInnerHTML={{ __html: masjid(0, 0, 1, "#C6B9DA") }}
      />
      <svg
        viewBox="0 0 1440 200"
        preserveAspectRatio="none"
        aria-hidden="true"
        className="absolute inset-x-0 -bottom-px h-32 w-full sm:h-44"
      >
        <path d="M0 132C260 176 520 74 800 96S1250 150 1440 98V200H0Z" fill="#EBDFE9" />
        <path d="M0 158C300 118 560 190 860 170S1290 136 1440 168V200H0Z" fill="#FEF7EC" />
      </svg>
    </header>
  )
}
