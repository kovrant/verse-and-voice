/**
 * Live Qaida letter cards: the content of each card and the state the teacher
 * broadcasts (`qaida_card` event) to drive the student's copy of it.
 *
 * ponytail: content lives in code and nothing is persisted — each class starts
 * from DEFAULT_QAIDA_CARD. Add letters as more QAIDA_CARDS entries; move to a
 * table only if the teacher needs to edit card text without a deploy.
 */

export const KID_COLORS = [
  "sage",
  "sky",
  "lavender",
  "caramel",
  "coral",
  "saffron",
  "teal",
  "rose",
] as const
export type KidColor = (typeof KID_COLORS)[number]

/**
 * CSS colours for a crayon that follow light/dark mode: `tint` the crayon (glow,
 * border), `soft` a faint wash, `ink` mixed with the foreground so text stays readable.
 */
export function crayonColors(color: KidColor) {
  const v = `var(--kid-${color})`
  return {
    tint: `hsl(${v})`,
    soft: `hsl(${v} / 0.18)`,
    ink: `color-mix(in oklab, hsl(${v}) 60%, hsl(var(--foreground)))`,
  }
}

/** Back-of-card sections the teacher reveals one at a time. */
export const QAIDA_PARTS = ["name", "shape", "sound", "special"] as const
export type QaidaPart = (typeof QAIDA_PARTS)[number]

export const QAIDA_EFFECTS = [
  "stars",
  "confetti",
  "sparkle",
  "mashallah",
  "wiggle",
  "spotlight",
] as const
export type QaidaEffect = (typeof QAIDA_EFFECTS)[number]

export interface QaidaCardPart {
  label: string
  text: string
  /** Optional Arabic shown large beside the text. */
  ar?: string
}

export interface QaidaCard {
  key: string
  ch: string
  name: string
  nameAr: string
  /** Position in the Qaida alphabet (1-based). */
  number: number
  parts: Record<QaidaPart, QaidaCardPart>
}

/**
 * Lesson 1 of the Noorani Qaida: the 29 single letters in book order.
 * [key, letter, name, Arabic name, looks like, sound, special text, special Arabic]
 * Sound lines are kid-sized makhraj hints, not full tajweed definitions.
 */
// prettier-ignore
const LETTERS: [string, string, string, string, string, string, string, string?][] = [
  // Alif is a madd (stretch) letter with no sound of its own — not "a as in apple".
  ["alif", "ا", "Alif", "أَلِف", "Stands tall and straight, like the number 1. Write it from top to bottom.", "Alif doesn't make a sound of its own. It helps other letters stretch.", "The name Allah begins with Alif.", "ٱللَّه"],
  ["ba", "ب", "Baa", "بَا", "A little boat with one dot below.", "Press your lips together, then open: b.", "Bismillah begins with Baa.", "بِسْمِ"],
  ["ta", "ت", "Taa", "تَا", "A little boat with two dots on top.", "Tip of the tongue touches behind the top teeth: t.", "Tuffaah (apple) begins with Taa.", "تُفَّاح"],
  ["tha", "ث", "Thaa", "ثَا", "A little boat with three dots on top.", "Let the tongue tip peek out between your teeth: th, as in think.", "Thalaatha means three, and Thaa has three dots!", "ثَلَاثَة"],
  ["jeem", "ج", "Jeem", "جِيم", "A curve like an open cup, with one dot inside.", "The middle of the tongue presses the roof of the mouth: j.", "Jannah begins with Jeem.", "جَنَّة"],
  ["hha", "ح", "Haa", "حَا", "The same shape as Jeem, but with no dot.", "A breathy h from the middle of the throat, like after a spicy bite.", "Alhamdulillah has Haa in it.", "ٱلْحَمْدُ"],
  ["kha", "خ", "Khaa", "خَا", "The same shape as Jeem, with one dot on top.", "A scratchy kh from the top of the throat.", "Khayr means good.", "خَيْر"],
  ["dal", "د", "Daal", "دَال", "A small bent corner, like an elbow.", "Tongue tip touches behind the top teeth: d.", "Du'aa begins with Daal.", "دُعَاء"],
  ["dhal", "ذ", "Dhaal", "ذَال", "Daal with one dot on top.", "Let the tongue tip peek out between your teeth: th, as in this.", "Dhikr begins with Dhaal.", "ذِكْر"],
  ["ra", "ر", "Raa", "رَا", "A small slide going down.", "Tongue tip taps the roof of the mouth: r.", "Rabb begins with Raa.", "رَبّ"],
  ["zay", "ز", "Zaa", "زَا", "Raa with one dot on top.", "Buzz like a bee: zzz.", "Zaytoon (olive) begins with Zaa.", "زَيْتُون"],
  ["seen", "س", "Seen", "سِين", "Three little teeth in a row, then a bowl.", "Hiss like a snake: sss.", "Salaam begins with Seen.", "سَلَام"],
  ["sheen", "ش", "Sheen", "شِين", "Seen with three dots on top.", "Shh, like asking for quiet.", "Shams means sun.", "شَمْس"],
  ["sad", "ص", "Saad", "صَاد", "A long loop with a little tooth, then a bowl.", "A heavy s with a full mouth. Lift the back of the tongue.", "Salaah begins with Saad.", "صَلَاة"],
  ["dad", "ض", "Daad", "ضَاد", "Saad with one dot on top.", "A heavy d from the side of the tongue, against the back teeth.", "Arabic is called the language of Daad, because this sound is so special.", "ضَاد"],
  ["tta", "ط", "Taa", "طَا", "A loop with a tall straight line.", "A heavy t with a full mouth.", "Tayyib means good and pure.", "طَيِّب"],
  ["dha", "ظ", "Dhaa", "ظَا", "Heavy Taa with one dot on top.", "Tongue tip peeks out between the teeth, with a heavy, full mouth.", "Dhill means shade.", "ظِلّ"],
  ["ayn", "ع", "Ayn", "عَيْن", "An open mouth on top and a tail below.", "A squeeze from the middle of the throat.", "'Ilm means knowledge.", "عِلْم"],
  ["ghayn", "غ", "Ghayn", "غَيْن", "Ayn with one dot on top.", "A soft gargle from the top of the throat.", "Ghaym means cloud.", "غَيْم"],
  ["fa", "ف", "Faa", "فَا", "A small loop with one dot on top.", "Top teeth touch the bottom lip: f.", "Fajr begins with Faa.", "فَجْر"],
  ["qaf", "ق", "Qaaf", "قَاف", "A round loop with two dots on top, and a deep tail.", "A deep q from the very back of the tongue.", "Qur'an begins with Qaaf.", "قُرْآن"],
  ["kaf", "ك", "Kaaf", "كَاف", "A tall corner with a little mark inside.", "The back of the tongue, a light k.", "Kitaab means book.", "كِتَاب"],
  ["lam", "ل", "Laam", "لَام", "A tall hook, like a walking stick.", "Tongue tip touches behind the top teeth: l.", "Layl means night.", "لَيْل"],
  ["meem", "م", "Meem", "مِيم", "A little round head with a tail.", "Close your lips and hum: mmm.", "Masjid begins with Meem.", "مَسْجِد"],
  ["noon", "ن", "Noon", "نُون", "A bowl with one dot on top.", "Hum through your nose: nnn.", "Noor means light.", "نُور"],
  ["waw", "و", "Waaw", "وَاو", "A small loop with a tail.", "Round your lips: w.", "Wudoo begins with Waaw.", "وُضُوء"],
  ["ha", "ه", "Haa", "هَا", "Round, like a little circle.", "A soft h from deep in the chest, like fogging a mirror.", "Hudaa means guidance.", "هُدًى"],
  ["hamza", "ء", "Hamzah", "هَمْزَة", "A small curl. It often sits on top of other letters.", "A tiny stop in the throat, like the catch in uh-oh.", "Hamzah often rides on top of Alif.", "أ"],
  ["ya", "ي", "Yaa", "يَا", "A curvy line with two dots below.", "The middle of the tongue rises: y.", "Yawm means day.", "يَوْم"],
]

/** Card keys in Qaida order — the teacher's Prev / Next walks this list. */
export const QAIDA_ORDER = LETTERS.map((l) => l[0])

export const QAIDA_CARDS: Record<string, QaidaCard> = Object.fromEntries(
  LETTERS.map(([key, ch, name, nameAr, shape, sound, special, specialAr], i) => [
    key,
    {
      key,
      ch,
      name,
      nameAr,
      number: i + 1,
      parts: {
        name: { label: "My name", text: `Say it with me: ${name}`, ar: nameAr },
        shape: { label: "Looks like", text: shape },
        sound: { label: key === "alif" ? "Quiet letter" : "How to say it", text: sound },
        special: { label: "Special", text: special, ar: specialAr },
      },
    },
  ]),
)

export interface QaidaCardState {
  /** Cards mode on (false = the Qaida PDF). */
  on: boolean
  card: string
  color: KidColor
  side: "front" | "back"
  shown: QaidaPart[]
  big: boolean
  /** One-shot effect; a new `id` replays it. */
  effect: { kind: QaidaEffect; id: number } | null
}

export const DEFAULT_QAIDA_CARD: QaidaCardState = {
  on: false,
  card: "alif",
  color: "sky",
  side: "front",
  shown: [],
  big: false,
  effect: null,
}

/** Position of the current card in QAIDA_ORDER (0 if unknown). */
export const qaidaIndex = (state: QaidaCardState) => Math.max(0, QAIDA_ORDER.indexOf(state.card))

/**
 * The state after sliding to the card at `i`: a new letter always starts on its plain
 * front, like turning to a fresh card. Null when `i` is out of range or already showing.
 */
export function qaidaCardAt(state: QaidaCardState, i: number): QaidaCardState | null {
  const key = QAIDA_ORDER[i]
  if (!key || key === state.card) return null
  return { ...state, card: key, side: "front", shown: [], big: false, effect: null }
}

const oneOf = <T extends string>(list: readonly T[], v: unknown, fallback: T): T =>
  list.includes(v as T) ? (v as T) : fallback

/** Validate an incoming broadcast payload; anything unknown falls back to defaults. */
export function normalizeQaidaCard(raw: unknown): QaidaCardState {
  const r = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>
  const d = DEFAULT_QAIDA_CARD
  const e = r.effect as { kind?: unknown; id?: unknown } | null | undefined
  return {
    on: r.on === true,
    card: typeof r.card === "string" && r.card in QAIDA_CARDS ? r.card : d.card,
    color: oneOf(KID_COLORS, r.color, d.color),
    side: r.side === "back" ? "back" : "front",
    shown: Array.isArray(r.shown)
      ? QAIDA_PARTS.filter((p) => (r.shown as unknown[]).includes(p))
      : [],
    big: r.big === true,
    effect:
      e && QAIDA_EFFECTS.includes(e.kind as QaidaEffect) && typeof e.id === "number"
        ? { kind: e.kind as QaidaEffect, id: e.id }
        : null,
  }
}
