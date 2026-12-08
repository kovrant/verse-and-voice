import { describe, expect, it } from "vitest"

import {
  DEFAULT_QAIDA_CARD,
  normalizeQaidaCard,
  QAIDA_CARDS,
  QAIDA_ORDER,
  QAIDA_PARTS,
  qaidaCardAt,
} from "./qaida-cards"

describe("QAIDA_CARDS", () => {
  it("has the 29 Qaida letters in book order, each with every part", () => {
    expect(QAIDA_ORDER).toHaveLength(29)
    expect(new Set(QAIDA_ORDER).size).toBe(29)
    expect(QAIDA_ORDER[0]).toBe("alif")
    expect(QAIDA_ORDER[28]).toBe("ya")
    QAIDA_ORDER.forEach((key, i) => {
      const c = QAIDA_CARDS[key]
      expect(c.number).toBe(i + 1)
      for (const p of QAIDA_PARTS) expect(c.parts[p].text).toBeTruthy()
    })
  })
})

describe("qaidaCardAt", () => {
  const on = { ...DEFAULT_QAIDA_CARD, on: true, color: "coral" as const }

  it("slides to a fresh front, keeping the colour", () => {
    const back = { ...on, side: "back" as const, shown: ["name" as const], big: true }
    expect(qaidaCardAt(back, 1)).toEqual({ ...on, card: "ba" })
  })

  it("is null past either end or on the same card", () => {
    expect(qaidaCardAt(on, -1)).toBeNull()
    expect(qaidaCardAt(on, 29)).toBeNull()
    expect(qaidaCardAt(on, 0)).toBeNull()
  })
})

describe("normalizeQaidaCard", () => {
  it("returns defaults for junk", () => {
    expect(normalizeQaidaCard(null)).toEqual(DEFAULT_QAIDA_CARD)
    expect(normalizeQaidaCard("x")).toEqual(DEFAULT_QAIDA_CARD)
    expect(normalizeQaidaCard({})).toEqual(DEFAULT_QAIDA_CARD)
  })

  it("keeps a valid state", () => {
    const s = {
      on: true,
      card: "alif",
      color: "coral",
      side: "back",
      shown: ["name", "special"],
      big: true,
      effect: { kind: "confetti", id: 3 },
    }
    expect(normalizeQaidaCard(s)).toEqual(s)
  })

  it("drops unknown card, colour, parts and effect", () => {
    const s = normalizeQaidaCard({
      on: true,
      card: "zzz",
      color: "neon",
      side: "sideways",
      shown: ["name", "bogus"],
      effect: { kind: "explode", id: 1 },
    })
    expect(s.card).toBe("alif")
    expect(s.color).toBe(DEFAULT_QAIDA_CARD.color)
    expect(s.side).toBe("front")
    expect(s.shown).toEqual(["name"])
    expect(s.effect).toBeNull()
  })

  it("orders revealed parts the card way", () => {
    expect(normalizeQaidaCard({ shown: ["special", "name"] }).shown).toEqual(["name", "special"])
  })

  it("needs a numeric effect id", () => {
    expect(normalizeQaidaCard({ effect: { kind: "stars" } }).effect).toBeNull()
  })
})
