// Pure Namaz helpers — no Supabase import so they're unit-testable.

export interface NamazStep {
  id: string
  title: string
  order_index: number
  image_url: string | null
  card_color: string
}

export interface NamazStepPart {
  id: string
  step_id: string
  title: string
  order_index: number
  image_url: string | null
  /** The Arabic a child recites for this part (teacher-editable, may be empty). */
  arabic_text: string | null
  /** Its meaning in English, shown under the Arabic (teacher-editable, may be empty). */
  translation: string | null
  /** Short kid instruction: "Bow down. Hands on knees. Back flat." */
  action_text: string | null
  /** Transliteration, one entry per Arabic word (see `wordChips`). */
  word_tr: string[] | null
  /** "Say it 3 times". */
  repeat_count: number | null
  audio_url: string | null
  /** Start second of each word, same length as `word_tr`. */
  word_timings: number[] | null
  /** Generated content the teacher has not approved yet. */
  needs_review: boolean
  review_note: string | null
}

export const NAMAZ_STEP_SELECT = "id, title, order_index, image_url, card_color"
export const NAMAZ_PART_SELECT =
  "id, step_id, title, order_index, image_url, arabic_text, translation, action_text, word_tr, repeat_count, audio_url, word_timings, needs_review, review_note"

/** Preset swatches for the teacher step editor. */
export const NAMAZ_CARD_COLORS = [
  "#0d9488",
  "#2563eb",
  "#7c3aed",
  "#db2777",
  "#ea580c",
  "#ca8a04",
  "#dc2626",
  "#0891b2",
  "#16a34a",
] as const

export function partsForStep(stepId: string, parts: NamazStepPart[]): NamazStepPart[] {
  return parts.filter((p) => p.step_id === stepId).sort((a, b) => a.order_index - b.order_index)
}

/** "Second Sujood" → "second-sujood", for `?step=` deep links. */
export function stepSlug(title: string): string {
  return title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
}

/** One screen of the journey: a step and one of its parts (null when the step has none). */
export interface NamazStop {
  step: NamazStep
  part: NamazStepPart | null
  /** 0-based position of the step among all steps. */
  stepIndex: number
  /** 0-based position of the part inside its step. */
  partIndex: number
  partCount: number
}

/** Every part of every step, in prayer order, so Next can cross from one step to the next. */
export function flattenNamaz(steps: NamazStep[], parts: NamazStepPart[]): NamazStop[] {
  const ordered = [...steps].sort((a, b) => a.order_index - b.order_index)
  return ordered.flatMap((step, stepIndex): NamazStop[] => {
    const own = partsForStep(step.id, parts)
    if (own.length === 0) return [{ step, part: null, stepIndex, partIndex: 0, partCount: 1 }]
    return own.map((part, partIndex) => ({
      step,
      part,
      stepIndex,
      partIndex,
      partCount: own.length,
    }))
  })
}

/** Stable id of a screen: the part's id, or the step's when it has no parts. */
export function stopKey(stop: NamazStop): string {
  return stop.part?.id ?? stop.step.id
}

/** Index of `?step=ruku&part=2` (part is 1-based) in the journey, or -1. */
export function findStop(stops: NamazStop[], slug: string, part = 1): number {
  const first = stops.findIndex((s) => stepSlug(s.step.title) === slug)
  if (first === -1) return -1
  const within = Math.min(Math.max(part, 1), stops[first].partCount) - 1
  return first + within
}

export interface WordChip {
  ar: string
  tr: string
}

const AYAH_MARK = "۝"

/**
 * Pair the Arabic words with their transliteration. The Arabic is split on
 * spaces exactly as stored; an ayah marker (۝) rides on the word before it, so
 * joining every `ar` with a space gives back `arabic` unchanged. Returns null
 * when the counts disagree (e.g. a teacher edited the Arabic), and the caller
 * shows the plain Arabic instead.
 */
export function wordChips(arabic: string | null, tr: string[] | null): WordChip[] | null {
  if (!arabic || !tr?.length) return null
  const words = arabicWords(arabic)
  if (words.length !== tr.length) return null
  return words.map((ar, i) => ({ ar, tr: tr[i] }))
}

/** The stored Arabic split on spaces, with an ayah marker kept on the word before it. */
export function arabicWords(arabic: string): string[] {
  const words: string[] = []
  for (const token of arabic.split(" ")) {
    if (token === AYAH_MARK && words.length > 0) words[words.length - 1] += ` ${token}`
    else words.push(token)
  }
  return words
}

/** A run of words the child learns in one go: `[start, end)` in the part's words. */
export interface NamazPiece {
  start: number
  end: number
}

/** Words that open a new line in Attahiyat, Durood and the last dua, without their vowel marks. */
const LINE_OPENERS = ["كما", "إنك", "وأشهد", "ولا"]
const bare = (word: string) => word.replace(/[\u064B-\u065F\u0670]/g, "")

/**
 * Cut a part into pieces small enough to learn: one ayah each for a surah,
 * otherwise a line each (at a comma, or before a `LINE_OPENERS` word). Only
 * where to stop is decided here; the words themselves are never changed.
 */
export function namazPieces(words: string[]): NamazPiece[] {
  const surah = words.some((w) => w.includes(AYAH_MARK))
  const starts = words.flatMap((word, i) => {
    if (i === 0) return [0]
    const before = words[i - 1]
    if (surah) return before.includes(AYAH_MARK) ? [i] : []
    return before.endsWith("،") || LINE_OPENERS.includes(bare(word)) ? [i] : []
  })
  return starts.map((start, k) => ({ start, end: starts[k + 1] ?? words.length }))
}

/** What a child calls this screen: the part's name in Qiyam ("Sana"), else the step's ("Ruku"). */
export function stopLabel(stop: NamazStop): string {
  return stop.part && stop.partCount > 1 ? stop.part.title : stop.step.title
}

export interface NamazQuestion {
  text: string
  options: string[]
  answer: string
  arabic: boolean
}

/** The part's opening line, enough to recognise it by. */
function openingLine(stop: NamazStop): string | null {
  if (!stop.part?.arabic_text) return null
  const words = arabicWords(stop.part.arabic_text)
  const pieces = namazPieces(words)
  // Bismillah opens every surah, so Al-Fatiha is known by the ayah after it.
  const first = (bare(words[0]) === "بسم" && pieces[1]) || pieces[0]
  return words
    .slice(first.start, first.end)
    .join(" ")
    .replace(/[\s،۝]+$/, "")
}

/** The two values closest to `index` in prayer order, skipping what `skip` refuses. */
function nearest(values: (string | null)[], index: number, skip: (v: string) => boolean) {
  const picked: string[] = []
  const byDistance = values.map((v, i) => ({ v, d: Math.abs(i - index) })).sort((a, b) => a.d - b.d)
  for (const { v } of byDistance) {
    if (picked.length < 2 && v && !skip(v) && !picked.includes(v)) picked.push(v)
  }
  return picked
}

/** Put the answer at `slot` among the wrong options, so it isn't always in the same place. */
const withAnswer = (wrong: string[], answer: string, slot: number) => {
  const at = slot % (wrong.length + 1)
  return [...wrong.slice(0, at), answer, ...wrong.slice(at)]
}

/** "What do we say in Ruku?" Null when the part has no Arabic or nothing to compare it with. */
export function sayQuestion(stops: NamazStop[], index: number): NamazQuestion | null {
  const stop = stops[index]
  const lines = stops.map(openingLine)
  const answer = lines[index]
  if (!answer) return null
  // "Allahu Akbar" is said going into almost every step, so it is never a wrong answer.
  const wrong = nearest(lines, index, (l) => l === answer || l === lines[0])
  if (wrong.length === 0) return null
  return {
    text:
      stop.partCount > 1
        ? `Which one is ${stopLabel(stop)}?`
        : `What do we say in ${stop.step.title}?`,
    options: withAnswer(wrong, answer, index),
    answer,
    arabic: true,
  }
}

/** "What comes after Ruku?" Null on the last part. */
export function nextQuestion(stops: NamazStop[], index: number): NamazQuestion | null {
  if (index + 1 >= stops.length) return null
  const labels = stops.map(stopLabel)
  const answer = labels[index + 1]
  // "Sujood" would also be a fair answer when the next step is "Second Sujood".
  const wrong = nearest(
    labels,
    index + 1,
    (l) => l === labels[index] || l.includes(answer) || answer.includes(l),
  )
  if (wrong.length === 0) return null
  return {
    text: `What comes after ${labels[index]}?`,
    options: withAnswer(wrong, answer, index + 1),
    answer,
    arabic: false,
  }
}

/** Start second of each word when the teacher hasn't timed them: spread evenly over the audio. */
export function evenWordTimings(count: number, duration: number): number[] {
  if (count <= 0 || !(duration > 0)) return []
  return Array.from({ length: count }, (_, i) => (duration * i) / count)
}

/** Index of the word playing at `time`, or -1 before the first one starts. */
export function activeWordIndex(timings: number[], time: number): number {
  let active = -1
  for (let i = 0; i < timings.length; i++) {
    if (timings[i] <= time) active = i
    else break
  }
  return active
}

export const NAMAZ_AUDIO_BUCKET = "namaz-audio"

/** Audio types the `namaz-audio` bucket accepts (migration_namaz_audio.sql), with the file extension to save. */
const NAMAZ_AUDIO_TYPES: Record<string, string> = {
  "audio/webm": "webm",
  "audio/ogg": "ogg",
  "audio/mpeg": "mp3",
  "audio/mp3": "mp3",
  "audio/mp4": "m4a",
  "audio/x-m4a": "m4a",
  "audio/m4a": "m4a",
  "audio/aac": "aac",
  "audio/wav": "wav",
}

/**
 * Bucket-safe content type and extension for a recording or uploaded file, or
 * null if the bucket would refuse it. Drops `;codecs=…` (MediaRecorder adds
 * it) and falls back to the file extension when the browser gives no type.
 */
export function namazAudioType(mime: string, fileName = ""): { type: string; ext: string } | null {
  let type = mime.split(";")[0].trim().toLowerCase()
  if (!NAMAZ_AUDIO_TYPES[type]) {
    const ext = fileName.split(".").pop()?.toLowerCase()
    type = Object.keys(NAMAZ_AUDIO_TYPES).find((t) => NAMAZ_AUDIO_TYPES[t] === ext) ?? ""
  }
  return NAMAZ_AUDIO_TYPES[type] ? { type, ext: NAMAZ_AUDIO_TYPES[type] } : null
}

/** Object path inside the namaz-audio bucket for a stored public URL, or null for any other URL. */
export function namazAudioPath(url: string | null): string | null {
  const marker = `/${NAMAZ_AUDIO_BUCKET}/`
  const i = url?.indexOf(marker) ?? -1
  return url && i !== -1 ? decodeURIComponent(url.slice(i + marker.length).split("?")[0]) : null
}

/** Word timings a teacher tapped are usable: one per word, never going backwards. */
export function validWordTimings(timings: number[] | null, wordCount: number): boolean {
  if (!timings || wordCount === 0 || timings.length !== wordCount) return false
  return timings.every((t, i) => t >= 0 && (i === 0 || t >= timings[i - 1]))
}
