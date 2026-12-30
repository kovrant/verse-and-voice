import { describe, expect, it } from "vitest"

import { QAIDA_CARDS, QAIDA_ORDER } from "./qaida-cards"
import { GAME_ROUNDS, GAME_SETS, letterColor, lookAlikes, newGame } from "./qaida-families"

describe("qaida families", () => {
  it("only uses real letters, and every game set has three different ones", () => {
    for (const set of GAME_SETS) {
      expect(new Set(set).size).toBe(3)
      for (const key of set) expect(QAIDA_CARDS[key]).toBeDefined()
    }
    for (const key of QAIDA_ORDER)
      for (const other of lookAlikes(key)) expect(letterColor(other)).toBe(letterColor(key))
  })

  it("makes games with no repeated answer, and the answer always among the choices", () => {
    for (let i = 0; i < 300; i++) {
      const game = newGame()
      expect(game).toHaveLength(GAME_ROUNDS)
      expect(new Set(game.map((r) => r.answer)).size).toBe(GAME_ROUNDS)
      for (const r of game) expect(r.choices).toContain(r.answer)
    }
  })
})
