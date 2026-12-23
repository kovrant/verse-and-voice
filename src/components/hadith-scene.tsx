import type { ReactNode } from "react"

import type { HadithTopic } from "@/lib/hadiths/types"
import { cn } from "@/lib/utils"

export type SceneKey =
  "manners" | "kindness" | "knowledge" | "family" | "truthfulness" | "prayer" | "purity"

/**
 * One drawn scene per topic (`public/hadith-scenes/<key>.svg`, no people, plain sky so
 * nothing small can read as a dot on the Arabic). `sky` is the drawing's top colour, so
 * a card taller than the drawing continues it; `art` is how far the drawing's main
 * object reaches up, in % of the card's width, kept clear of text.
 */
export const HADITH_SCENES: Record<
  SceneKey,
  { label: string; ink: string; sky: string; art: number }
> = {
  manners: { label: "Good manners", ink: "#5B3A12", sky: "#FFF4D8", art: 41 },
  kindness: { label: "Kindness", ink: "#7A3049", sky: "#FFE9E2", art: 29 },
  knowledge: { label: "Knowledge", ink: "#1C3563", sky: "#E9F1FE", art: 32 },
  family: { label: "Family", ink: "#6A2A52", sky: "#FBE4F0", art: 35 },
  truthfulness: { label: "Truthfulness", ink: "#1F4540", sky: "#EAF6EC", art: 39 },
  prayer: { label: "Prayer", ink: "#33306B", sky: "#D9D8F7", art: 38 },
  purity: { label: "Cleanliness", ink: "#0F4A5C", sky: "#E9FAF9", art: 31 },
}

export const SCENE_KEYS = Object.keys(HADITH_SCENES) as SceneKey[]

const TOPIC_SCENE: Record<HadithTopic, SceneKey> = {
  manners: "manners",
  kindness: "kindness",
  mercy: "kindness",
  good_deeds: "kindness",
  knowledge: "knowledge",
  general: "knowledge",
  family: "family",
  truthfulness: "truthfulness",
  prayer: "prayer",
  purity: "purity",
  cleanliness: "purity",
}

/** The scene a topic is drawn with; topics that mean the same to a child share one. */
export function sceneFor(topic: string | null | undefined): SceneKey {
  return TOPIC_SCENE[topic as HadithTopic] ?? "knowledge"
}

/** Hadith number on its topic's colour: the same colours the children see. */
export function HadithNumber({
  hadith,
  className,
}: {
  hadith: { hadith_number: number; topic: string }
  className?: string
}) {
  const { ink, sky, label } = HADITH_SCENES[sceneFor(hadith.topic)]
  return (
    <span
      title={label}
      className={cn(
        "inline-grid h-7 min-w-7 shrink-0 place-items-center rounded-lg px-1.5 text-xs font-semibold tabular-nums",
        className,
      )}
      style={{ backgroundColor: sky, color: ink }}
    >
      {hadith.hadith_number}
    </span>
  )
}

export const sceneUrl = (key: SceneKey) => `url(/hadith-scenes/${key}.svg)`

/**
 * Arabic (or the memory game) in the open sky above the topic's drawing. The
 * `before` spacer sets the usual 5:4 shape; a long hadith makes the box taller instead of
 * running over the drawing (`aspect-ratio` would hold the height).
 */
export function HadithScene({
  scene,
  children,
  className,
}: {
  scene: SceneKey
  children: ReactNode
  className?: string
}) {
  const { ink, sky, art } = HADITH_SCENES[scene]
  return (
    <div
      className={cn(
        "relative isolate grid before:pb-[80%] before:content-[''] before:[grid-area:1/1]",
        className,
      )}
      style={{ color: ink }}
    >
      <div
        aria-hidden
        className="absolute inset-0 -z-10 rounded-[inherit] bg-[length:100%_auto] bg-bottom bg-no-repeat dark:brightness-[0.88]"
        style={{ backgroundColor: sky, backgroundImage: sceneUrl(scene) }}
      />
      <div
        className="flex flex-col items-center justify-center px-5 pt-14 [grid-area:1/1]"
        style={{ paddingBottom: `${art}%` }}
      >
        {children}
      </div>
    </div>
  )
}

/** Long hadiths step down in size so they stay a few lines, not a wall. */
export function HadithArabic({ text, big = false }: { text: string; big?: boolean }) {
  const long = text.length > 70 ? 2 : text.length > 45 ? 1 : 0
  return (
    <p
      dir="rtl"
      lang="ar"
      className={cn(
        "select-text text-balance text-center font-hadith font-bold",
        big
          ? [
              "text-[38px] sm:text-[46px]",
              "text-[32px] sm:text-[40px]",
              "text-[27px] sm:text-[34px]",
            ][long]
          : ["text-[33px]", "text-[29px]", "text-[24px]"][long],
      )}
      style={{ lineHeight: 1.75 }}
    >
      {text}
    </p>
  )
}
