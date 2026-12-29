/** The daily practice plans on /quran-practice-at-home. Always four steps, so one ring fits every plan. */

export const AGES = [
  {
    label: "4 to 6",
    minutes: 5,
    tip: "Sit beside your child and point to each letter as they say it.",
  },
  {
    label: "7 to 10",
    minutes: 10,
    tip: "Sit close and listen. At the end, tell them one thing they did well.",
  },
  {
    label: "11 and up",
    minutes: 15,
    tip: "Let them read alone first. Then ask them to read you their best line.",
  },
] as const

/** Minutes for each of the four steps. */
export const SPLITS = { 5: [1, 2, 1, 1], 10: [1, 4, 3, 2], 15: [2, 5, 5, 3] } as const
export type Minutes = keyof typeof SPLITS
export const MINUTES = [5, 10, 15] as const

export const STEP_COLORS = [
  { mid: "#8DBFB2", soft: "#E1F0EC", ink: "#2F6558" },
  { mid: "#EDB08D", soft: "#FCEADF", ink: "#8F4A22" },
  { mid: "#B5A5D6", soft: "#ECE6F6", ink: "#594590" },
  { mid: "#E5C66F", soft: "#FAF0D3", ink: "#735510" },
] as const

/** [short title for the chart, what the child does]. Only revision: never "read ahead". */
export const READING = {
  Qaida: [
    ["Warm up", "Say five letters you know well."],
    ["Read", "Read the last line you learned. Go slowly."],
    ["Read it again", "Read the same line again, a little smoother."],
    ["A surah or dua", "Say one short surah or dua you know."],
  ],
  Quran: [
    ["Get ready", "Say A'udhu billah and Bismillah, then find your place."],
    ["Read", "Read the lines from your last class. Go slowly."],
    ["The hard line", "Go back to the line that was hard. Read it three times."],
    ["A surah or dua", "Say one short surah or dua you know."],
  ],
  Surahs: [
    ["Listen", "Listen to the surah you are learning."],
    ["Say it", "Say the part you learned last. Look if you need to."],
    ["By heart", "Now say it without looking."],
    ["One you know", "Say another surah you already know well."],
  ],
} as const
export type Reading = keyof typeof READING

export interface Step {
  title: string
  text: string
  minutes: number
}

export function practicePlan(reading: Reading, minutes: Minutes): Step[] {
  return READING[reading].map(([title, text], i) => ({ title, text, minutes: SPLITS[minutes][i] }))
}

export function planTitle(name: string) {
  return name.trim() ? `${name.trim()}’s Quran practice` : "My Quran practice"
}
