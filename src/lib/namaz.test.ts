import { describe, expect, it } from "vitest"

import {
  activeWordIndex,
  arabicWords,
  evenWordTimings,
  findStop,
  flattenNamaz,
  namazAudioPath,
  namazAudioType,
  namazPieces,
  type NamazStep,
  type NamazStepPart,
  nextQuestion,
  partsForStep,
  sayQuestion,
  stepSlug,
  stopKey,
  stopLabel,
  validWordTimings,
  wordChips,
} from "./namaz"

const step = (id: string, title: string, order_index: number): NamazStep => ({
  id,
  title,
  order_index,
  image_url: null,
  card_color: "#000",
})

const part = (id: string, step_id: string, order_index: number): NamazStepPart => ({
  id,
  step_id,
  title: id,
  order_index,
  image_url: null,
  arabic_text: null,
  translation: null,
  action_text: null,
  word_tr: null,
  repeat_count: null,
  audio_url: null,
  word_timings: null,
  needs_review: false,
  review_note: null,
})

const steps = [step("q", "Qiyam", 1), step("t", "Takbir", 0), step("s2", "Second Sujood", 2)]
const parts = [part("fatiha", "q", 1), part("takbir", "t", 0), part("sana", "q", 0)]

describe("partsForStep", () => {
  it("keeps one step's parts, in order", () => {
    expect(partsForStep("q", parts).map((p) => p.id)).toEqual(["sana", "fatiha"])
  })
})

describe("flattenNamaz", () => {
  it("runs every part of every step in prayer order", () => {
    const stops = flattenNamaz(steps, parts)
    expect(stops.map((s) => s.part?.id ?? s.step.id)).toEqual(["takbir", "sana", "fatiha", "s2"])
    expect(stops[2]).toMatchObject({ stepIndex: 1, partIndex: 1, partCount: 2 })
  })

  it("gives a step with no parts one screen", () => {
    expect(flattenNamaz(steps, parts)[3]).toMatchObject({ part: null, partCount: 1, stepIndex: 2 })
  })

  it("keys a screen by its part, or its step when it has none", () => {
    expect(flattenNamaz(steps, parts).map(stopKey)).toEqual(["takbir", "sana", "fatiha", "s2"])
  })
})

describe("stepSlug / findStop", () => {
  const stops = flattenNamaz(steps, parts)

  it("slugs titles", () => {
    expect(stepSlug("Second Sujood")).toBe("second-sujood")
  })

  it("finds a step and a 1-based part, clamping the part", () => {
    expect(findStop(stops, "qiyam")).toBe(1)
    expect(findStop(stops, "qiyam", 2)).toBe(2)
    expect(findStop(stops, "qiyam", 9)).toBe(2)
    expect(findStop(stops, "nope")).toBe(-1)
  })
})

describe("wordChips", () => {
  it("pairs words and keeps the ayah marker on the word before it", () => {
    const arabic = "الرَّحْمَٰنِ الرَّحِيمِ ۝ مَالِكِ"
    const chips = wordChips(arabic, ["Ar-Rahmanir-", "Rahim", "Maliki"])
    expect(chips?.map((c) => c.ar)).toEqual(["الرَّحْمَٰنِ", "الرَّحِيمِ ۝", "مَالِكِ"])
    expect(chips?.map((c) => c.ar).join(" ")).toBe(arabic)
  })

  it("returns null when the counts disagree or data is missing", () => {
    expect(wordChips("سُبْحَانَ رَبِّيَ", ["Subhana"])).toBeNull()
    expect(wordChips(null, ["x"])).toBeNull()
    expect(wordChips("x", null)).toBeNull()
  })
})

describe("word timings", () => {
  it("spreads words evenly over the audio", () => {
    expect(evenWordTimings(4, 2)).toEqual([0, 0.5, 1, 1.5])
    expect(evenWordTimings(3, 0)).toEqual([])
  })

  it("finds the word playing now", () => {
    const t = [0, 0.5, 1]
    expect(activeWordIndex(t, -0.1)).toBe(-1)
    expect(activeWordIndex(t, 0.7)).toBe(1)
    expect(activeWordIndex(t, 5)).toBe(2)
  })
})

describe("namaz audio", () => {
  it("drops codecs and maps types to extensions", () => {
    expect(namazAudioType("audio/webm;codecs=opus")).toEqual({ type: "audio/webm", ext: "webm" })
    expect(namazAudioType("audio/x-m4a")).toEqual({ type: "audio/x-m4a", ext: "m4a" })
    expect(namazAudioType("", "sana.MP3")).toEqual({ type: "audio/mpeg", ext: "mp3" })
    expect(namazAudioType("video/mp4", "clip.mov")).toBeNull()
  })

  it("finds the bucket path in a public URL", () => {
    const url = "https://x.supabase.co/storage/v1/object/public/namaz-audio/abc-1.webm?t=1"
    expect(namazAudioPath(url)).toBe("abc-1.webm")
    expect(namazAudioPath("https://x.supabase.co/storage/v1/object/public/media/a.mp3")).toBeNull()
    expect(namazAudioPath(null)).toBeNull()
  })

  it("accepts only one non-decreasing timing per word", () => {
    expect(validWordTimings([0, 0.4, 0.9], 3)).toBe(true)
    expect(validWordTimings([0, 0.9, 0.4], 3)).toBe(false)
    expect(validWordTimings([0, 0.4], 3)).toBe(false)
    expect(validWordTimings(null, 3)).toBe(false)
  })
})

const lines = (arabic: string) => {
  const words = arabicWords(arabic)
  return namazPieces(words).map((p) => words.slice(p.start, p.end).join(" "))
}

describe("namazPieces", () => {
  it("cuts a surah at each ayah and nowhere else", () => {
    const fatiha =
      "بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ ۝ الْحَمْدُ لِلَّهِ رَبِّ الْعَالَمِينَ ۝ الرَّحْمَٰنِ الرَّحِيمِ ۝ مَالِكِ يَوْمِ الدِّينِ ۝ إِيَّاكَ نَعْبُدُ وَإِيَّاكَ نَسْتَعِينُ ۝ اهْدِنَا الصِّرَاطَ الْمُسْتَقِيمَ ۝ صِرَاطَ الَّذِينَ أَنْعَمْتَ عَلَيْهِمْ غَيْرِ الْمَغْضُوبِ عَلَيْهِمْ وَلَا الضَّالِّينَ"
    expect(lines(fatiha)).toHaveLength(7)
    expect(lines(fatiha)[6]).toContain("وَلَا الضَّالِّينَ")
    expect(lines(fatiha).join(" ")).toBe(fatiha)
  })

  it("cuts Attahiyat into five lines, unchanged", () => {
    const tashahhud =
      "التَّحِيَّاتُ لِلَّهِ وَالصَّلَوَاتُ وَالطَّيِّبَاتُ، السَّلَامُ عَلَيْكَ أَيُّهَا النَّبِيُّ وَرَحْمَةُ اللَّهِ وَبَرَكَاتُهُ، السَّلَامُ عَلَيْنَا وَعَلَى عِبَادِ اللَّهِ الصَّالِحِينَ، أَشْهَدُ أَنْ لَا إِلَهَ إِلَّا اللَّهُ وَأَشْهَدُ أَنَّ مُحَمَّدًا عَبْدُهُ وَرَسُولُهُ"
    expect(lines(tashahhud)).toHaveLength(5)
    expect(lines(tashahhud)[4]).toMatch(/^وَأَشْهَدُ/)
    expect(lines(tashahhud).join(" ")).toBe(tashahhud)
  })

  it("cuts one blessing of Durood into its three lines", () => {
    expect(
      lines(
        "اللَّهُمَّ صَلِّ عَلَى مُحَمَّدٍ وَعَلَى آلِ مُحَمَّدٍ كَمَا صَلَّيْتَ عَلَى إِبْرَاهِيمَ وَعَلَى آلِ إِبْرَاهِيمَ إِنَّكَ حَمِيدٌ مَجِيدٌ",
      ),
    ).toHaveLength(3)
  })

  it("keeps a short part whole", () => {
    expect(lines("سُبْحَانَ رَبِّيَ الْعَظِيمِ")).toHaveLength(1)
  })
})

describe("lesson questions", () => {
  const titles = ["Takbir", "Qiyam", "Ruku", "Sujood", "Jalsa", "Second Sujood", "Salam"]
  const said = ["akbar", "", "azeem", "ala", "ighfir", "ala", "salam"]
  const qSteps = titles.map((t, i) => step(t, t, i))
  const qParts = [
    ...titles
      .map((t, i) => ({ ...part(`${t}-p`, t, 0), arabic_text: said[i] }))
      .filter((p) => p.step_id !== "Qiyam"),
    { ...part("Sana", "Qiyam", 0), arabic_text: "sana" },
    { ...part("Al-Fatiha", "Qiyam", 1), arabic_text: "fatiha" },
  ]
  const stops = flattenNamaz(qSteps, qParts)
  const at = (label: string) => stops.findIndex((s) => stopLabel(s) === label)

  it("always offers the right answer, once, with two wrong ones", () => {
    for (let i = 0; i < stops.length; i++) {
      for (const q of [sayQuestion(stops, i), nextQuestion(stops, i)]) {
        if (!q) continue
        expect(q.options.filter((o) => o === q.answer)).toHaveLength(1)
        expect(new Set(q.options).size).toBe(3)
      }
    }
  })

  it("never offers a wrong option that could be right", () => {
    // Said in both sujood; "Allahu Akbar" is said going into every step.
    expect(sayQuestion(stops, at("Second Sujood"))?.options.filter((o) => o === "ala")).toEqual([
      "ala",
    ])
    expect(sayQuestion(stops, at("Ruku"))?.options).not.toContain("akbar")
    expect(nextQuestion(stops, at("Jalsa"))?.options).not.toContain("Sujood")
  })

  it("knows a surah by its own first ayah, not by Bismillah", () => {
    const surah = "بِسْمِ اللَّهِ ۝ الْحَمْدُ لِلَّهِ ۝ الرَّحِيمِ"
    const withSurah = flattenNamaz(
      qSteps,
      qParts.map((p) => (p.id === "Al-Fatiha" ? { ...p, arabic_text: surah } : p)),
    )
    expect(sayQuestion(withSurah, at("Al-Fatiha"))?.answer).toBe("الْحَمْدُ لِلَّهِ")
    expect(sayQuestion(withSurah, at("Ruku"))?.options.join()).not.toContain("بِسْمِ")
  })

  it("asks about the part inside Qiyam, and nothing comes after Salam", () => {
    expect(sayQuestion(stops, at("Sana"))?.text).toBe("Which one is Sana?")
    expect(nextQuestion(stops, at("Al-Fatiha"))?.answer).toBe("Ruku")
    expect(nextQuestion(stops, at("Salam"))).toBeNull()
  })
})
