"use client"

import { Search } from "lucide-react"
import Link from "next/link"
import { usePathname, useRouter, useSearchParams } from "next/navigation"
import { useEffect, useMemo, useRef, useState } from "react"

import { HadithLesson, HadithMark, HadithReader } from "@/components/hadith-reader"
import {
  HADITH_SCENES,
  HadithArabic,
  HadithScene,
  SCENE_KEYS,
  sceneFor,
  type SceneKey,
  sceneUrl,
} from "@/components/hadith-scene"
import { KidButton, KidEmpty } from "@/components/kid-ui"
import {
  calculateHadithStats,
  getHadithNextMilestone,
  pickTodaysHadith,
} from "@/lib/hadiths/hadith-engine"
import type { HadithWithProgress } from "@/lib/hadiths/types"
import { cn } from "@/lib/utils"

/**
 * The kids' hadiths page: the teacher's hadith (or one to explore) up top, topic tiles,
 * then a picture card per hadith. A tapped card opens at `?hadith=<number>`, so the
 * browser's Back returns to the cards. `assignedIds` is newest first.
 */
export function HadithBook({
  hadiths,
  assignedIds,
}: {
  hadiths: HadithWithProgress[]
  assignedIds: string[]
}) {
  const router = useRouter()
  const base = usePathname()
  const openNumber = Number(useSearchParams().get("hadith")) || null
  const [scene, setScene] = useState<SceneKey | "all">("all")
  const [query, setQuery] = useState("")
  const [startGame, setStartGame] = useState(false)
  const lastOpened = useRef<number | null>(null)
  const openedHere = useRef(false)

  const shown = useMemo(() => {
    const q = query.trim().toLowerCase()
    return hadiths.filter(
      (h) =>
        (scene === "all" || sceneFor(h.topic) === scene) &&
        (/^\d+$/.test(q)
          ? String(h.hadith_number) === q
          : [h.english_text, h.urdu_text, h.kids_lesson, h.arabic_text, h.reference].some((t) =>
              (t || "").toLowerCase().includes(q),
            )),
    )
  }, [hadiths, scene, query])

  const open = openNumber ? hadiths.find((h) => h.hadith_number === openNumber) : undefined

  // Coming back from a hadith: land on the card that was tapped, not at the top.
  const isOpen = !!open
  useEffect(() => {
    if (isOpen || lastOpened.current === null) return
    document.getElementById(`hadith-${lastOpened.current}`)?.scrollIntoView({ block: "center" })
    lastOpened.current = null
  }, [isOpen])

  const href = (h: HadithWithProgress) => `${base}?hadith=${h.hadith_number}`
  const openHadith = (h: HadithWithProgress, game = false, fromCard = false) => {
    setStartGame(game)
    lastOpened.current = fromCard ? h.hadith_number : null
    openedHere.current = true
    router.push(href(h), { scroll: false })
  }

  if (open) {
    // Back / Next walk the cards the child was looking at.
    const list = shown.includes(open) ? shown : hadiths
    const i = list.indexOf(open)
    const go = (h?: HadithWithProgress) =>
      h &&
      (() => {
        setStartGame(false)
        if (lastOpened.current !== null) lastOpened.current = h.hadith_number
        router.replace(href(h), { scroll: false })
      })
    return (
      <HadithReader
        key={open.id}
        hadith={open}
        position={`${i + 1} of ${list.length}`}
        startGame={startGame}
        onBack={() => {
          if (openedHere.current) {
            openedHere.current = false
            router.back()
          } else router.replace(base, { scroll: false })
        }}
        onPrev={go(list[i - 1])}
        onNext={go(list[i + 1])}
      />
    )
  }

  const { memorized } = calculateHadithStats(hadiths)
  const milestone = getHadithNextMilestone(memorized)
  const assigned = assignedIds.flatMap((id) => hadiths.find((h) => h.id === id) ?? [])
  const top = assigned[0] ?? pickTodaysHadith(hadiths, new Date())

  return (
    <div className="mx-auto max-w-5xl animate-fade-in-up pb-6">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-4 sm:mb-6">
        <div>
          <h1 className="font-heading text-[30px] font-bold leading-none tracking-tight text-primary sm:text-[36px]">
            Hadiths
          </h1>
          <p className="mt-1.5 text-[15px] font-semibold text-muted-foreground">
            Sayings of the Prophet ﷺ, to learn by heart
          </p>
        </div>
        <Link
          href="/student/achievements"
          className="flex w-full items-center gap-3 rounded-full border-[1.5px] border-border bg-card py-2 pl-2 pr-5 shadow-soft transition-transform hover:-translate-y-0.5 active:scale-[0.99] sm:w-auto"
        >
          <span
            aria-hidden
            className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-[hsl(var(--kid-saffron)/0.35)] text-[21px]"
          >
            {milestone.isComplete ? "👑" : "🏅"}
          </span>
          <span className="min-w-0 flex-1 sm:w-56">
            <span className="flex justify-between gap-3 text-[13px] font-extrabold text-foreground">
              <span className="truncate">
                {milestone.isComplete ? "All badges won!" : "Next: "}
                {!milestone.isComplete && milestone.badgeTitle.replace(/ \(.*\)$/, "")}
              </span>
              <span className="shrink-0 text-muted-foreground">
                {memorized} of {milestone.target}
              </span>
            </span>
            <span className="mt-1.5 block h-2 overflow-hidden rounded-full bg-[hsl(var(--kid-caramel)/0.3)]">
              <span
                className="block h-full rounded-full bg-[hsl(var(--kid-coral))]"
                style={{ width: `${milestone.percentage}%` }}
              />
            </span>
          </span>
        </Link>
      </div>

      {top && (
        <section
          aria-label={assigned.length ? "From my teacher" : "Hadith for today"}
          className="mb-7 grid overflow-hidden rounded-[28px] border-[1.5px] border-border bg-card shadow-soft-md md:grid-cols-[1.15fr_1fr]"
        >
          <div className="relative flex">
            <HadithScene scene={sceneFor(top.topic)} className="w-full">
              <HadithArabic text={top.arabic_text} big />
            </HadithScene>
            <span className="absolute right-3.5 top-3.5">
              {assigned.length ? (
                <HadithMark hadith={top} />
              ) : (
                <span className="inline-flex h-8 items-center rounded-full bg-white/85 px-3 text-[13px] font-extrabold text-[#2E3A2F]">
                  Hadith for today
                </span>
              )}
            </span>
          </div>
          <div className="flex flex-col justify-center gap-4 p-5 sm:p-7">
            <h2 className="text-balance font-heading text-[22px] font-bold leading-tight text-primary sm:text-[25px]">
              {top.english_text}
            </h2>
            {top.kids_lesson && <HadithLesson text={top.kids_lesson} />}
            <div className="flex flex-wrap gap-2.5">
              <KidButton
                onClick={() => openHadith(top)}
                className="h-[52px] grow whitespace-nowrap px-5 text-[17px]"
              >
                Learn this hadith
              </KidButton>
              <KidButton
                variant="soft"
                onClick={() => openHadith(top, true)}
                className="h-[52px] grow whitespace-nowrap px-5 text-[17px]"
              >
                Memory game
              </KidButton>
            </div>
          </div>
        </section>
      )}

      {assigned.length > 1 && (
        <section className="mb-7">
          <h2 className="mb-3 font-heading text-[21px] font-bold text-primary">
            More from my teacher
          </h2>
          <CardGrid hadiths={assigned.slice(1)} onOpen={(h) => openHadith(h)} />
        </section>
      )}

      <h2 className="mb-3 font-heading text-[21px] font-bold text-primary">Pick a topic</h2>
      <div className="-mx-1 mb-5 flex gap-3 overflow-x-auto px-1 pb-2 scrollbar-none">
        {(["all", ...SCENE_KEYS] as const).map((key) => {
          const count =
            key === "all" ? hadiths.length : hadiths.filter((h) => sceneFor(h.topic) === key).length
          if (!count) return null
          const active = scene === key
          return (
            <button
              key={key}
              type="button"
              aria-pressed={active}
              onClick={() => setScene(key)}
              className="w-[104px] shrink-0 rounded-[20px] text-center lg:w-auto lg:min-w-0 lg:flex-1"
            >
              <span
                aria-hidden
                className={cn(
                  "grid h-[76px] place-items-center rounded-[20px] border-[3px] bg-[length:auto_155%] bg-bottom bg-no-repeat bg-origin-border font-heading text-[24px] font-bold transition-colors dark:brightness-[0.88]",
                  active ? "border-[hsl(var(--accent))]" : "border-transparent",
                  key === "all" && "bg-[#F6E3C8] text-[#8A5A2B]",
                )}
                style={key === "all" ? undefined : { backgroundImage: sceneUrl(key) }}
              >
                {key === "all" && "All"}
              </span>
              <span
                className={cn(
                  "mt-1.5 block font-heading text-[14.5px] font-bold leading-tight",
                  active ? "text-primary" : "text-foreground/80",
                )}
              >
                {key === "all" ? "Everything" : HADITH_SCENES[key].label}
              </span>
              <span className="block text-[12.5px] font-bold text-muted-foreground">{count}</span>
            </button>
          )
        })}
      </div>

      <div className="relative mb-5">
        <Search
          aria-hidden
          className="pointer-events-none absolute left-4 top-1/2 h-[18px] w-[18px] -translate-y-1/2 text-muted-foreground"
        />
        <input
          type="search"
          aria-label="Search hadiths"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search a word or a number"
          className="h-[50px] w-full rounded-full border-[1.5px] border-border bg-card pl-11 pr-4 text-[16px] font-semibold text-foreground shadow-soft outline-none placeholder:font-normal placeholder:text-muted-foreground focus-visible:border-[hsl(var(--kid-caramel))] focus-visible:ring-4 focus-visible:ring-[hsl(var(--kid-caramel)/0.25)]"
        />
      </div>

      {shown.length === 0 ? (
        <KidEmpty title="No hadith found" text="Try another word, or pick a different topic." />
      ) : (
        <CardGrid hadiths={shown} onOpen={(h) => openHadith(h, false, true)} anchors />
      )}
    </div>
  )
}

function CardGrid({
  hadiths,
  onOpen,
  anchors = false,
}: {
  hadiths: HadithWithProgress[]
  onOpen: (h: HadithWithProgress) => void
  /** Give cards their scroll-back id (one grid only, so ids stay unique). */
  anchors?: boolean
}) {
  return (
    <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
      {hadiths.map((h) => {
        const key = sceneFor(h.topic)
        return (
          <button
            key={h.id}
            id={anchors ? `hadith-${h.hadith_number}` : undefined}
            type="button"
            onClick={() => onOpen(h)}
            className="relative flex flex-col overflow-hidden rounded-[26px] border-[1.5px] border-border bg-card text-left shadow-soft transition-transform hover:-translate-y-0.5 active:scale-[0.99]"
          >
            <HadithScene scene={key} className="w-full grow">
              <HadithArabic text={h.arabic_text} />
            </HadithScene>
            <span
              className="absolute left-3 top-3 grid h-8 min-w-8 place-items-center rounded-full bg-white/85 px-2 font-heading text-[15px] font-bold"
              style={{ color: HADITH_SCENES[key].ink }}
            >
              {h.hadith_number}
            </span>
            <span className="absolute right-3 top-3">
              <HadithMark hadith={h} />
            </span>
            <span className="block w-full px-4 pb-4 pt-3.5">
              <span className="block text-[12px] font-extrabold uppercase tracking-[0.1em] text-muted-foreground">
                {HADITH_SCENES[key].label}
              </span>
              <span className="mt-0.5 line-clamp-3 block min-h-[2.75em] text-[15.5px] font-bold leading-snug text-foreground">
                {h.english_text}
              </span>
            </span>
          </button>
        )
      })}
    </div>
  )
}
