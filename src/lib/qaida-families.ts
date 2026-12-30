/** Look-alike families for the public letters page. Keys are from QAIDA_CARDS. */

const PLAIN = { bg: "#FFFFFF", edge: "#C3CFDA" }
/** Neighbours in the alphabet never share a color. Letters with no look-alike stay white. */
const FAMILIES: { keys: string[]; bg: string; edge: string }[] = [
  { keys: ["ba", "ta", "tha"], bg: "#F9D9C6", edge: "#DE9A72" },
  { keys: ["jeem", "hha", "kha"], bg: "#CFE7DF", edge: "#7DB3A3" },
  { keys: ["dal", "dhal"], bg: "#F6E4AE", edge: "#D2AE4C" },
  { keys: ["ra", "zay"], bg: "#DDD3F0", edge: "#A08DCB" },
  { keys: ["seen", "sheen"], bg: "#F9D9C6", edge: "#DE9A72" },
  { keys: ["sad", "dad"], bg: "#CFE7DF", edge: "#7DB3A3" },
  { keys: ["tta", "dha"], bg: "#F6E4AE", edge: "#D2AE4C" },
  { keys: ["ayn", "ghayn"], bg: "#DDD3F0", edge: "#A08DCB" },
  { keys: ["fa", "qaf"], bg: "#F9D9C6", edge: "#DE9A72" },
]

export const letterColor = (key: string) => FAMILIES.find((f) => f.keys.includes(key)) ?? PLAIN

/** The other letters that differ from this one mostly by their dots. */
export const lookAlikes = (key: string) =>
  FAMILIES.find((f) => f.keys.includes(key))?.keys.filter((k) => k !== key) ?? []

/** Three letters that are easy to mix up: one round of the game. */
export const GAME_SETS = [
  ["ba", "ta", "tha"],
  ["jeem", "hha", "kha"],
  ["dal", "dhal", "ra"],
  ["ra", "zay", "waw"],
  ["seen", "sheen", "sad"],
  ["sad", "dad", "tta"],
  ["tta", "dha", "sad"],
  ["ayn", "ghayn", "hha"],
  ["fa", "qaf", "waw"],
  ["noon", "ba", "ta"],
]
export const GAME_ROUNDS = 5

const shuffle = <T>(list: T[], random: () => number) => {
  const a = [...list]
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1))
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}

export interface Round {
  answer: string
  choices: string[]
}

/** Five rounds, each from a different set and never the same answer twice. */
export function newGame(random: () => number = Math.random): Round[] {
  const used = new Set<string>()
  return shuffle(GAME_SETS, random)
    .slice(0, GAME_ROUNDS)
    .map((set) => {
      const choices = shuffle(set, random)
      const answer = choices.find((k) => !used.has(k)) ?? choices[0]
      used.add(answer)
      return { answer, choices: shuffle(set, random) }
    })
}
