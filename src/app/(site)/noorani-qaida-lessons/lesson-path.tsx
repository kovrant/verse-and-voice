import { ar } from "@/components/welcome/welcome-styles"

interface Lesson {
  name: string
  arabicName?: string
  example: string
  learns: string
  stuck: string
  home: string
}

/**
 * Lessons in the order of the common Indo-Pak printed Noorani Qaida, in four stages. Editions
 * number the later lessons slightly differently; the page says so.
 */
const STAGES: { title: string; bg: string; edge: string; lessons: Lesson[] }[] = [
  {
    title: "The letters",
    bg: "#F9D9C6",
    edge: "#DE9A72",
    lessons: [
      {
        name: "Single letters",
        arabicName: "Huroof Mufradat",
        example: "ا ب ت ث",
        learns: "The 29 letters, their names and their correct sounds.",
        stuck:
          "Letters that differ only by dots, and sounds English doesn't have, such as ع and ح.",
        home: "Point to any letter in the Qaida and ask its name.",
      },
      {
        name: "Joined letters",
        arabicName: "Huroof Murakkabat",
        example: "لا بب تت",
        learns: "How letters change shape when they join, and spotting each letter inside a group.",
        stuck: "The same letter looks different at the start, middle and end of a word.",
        home: "Point to a group and ask, “Which letters are hiding here?”",
      },
      {
        name: "Disjointed letters",
        arabicName: "Huroof Muqatta'at",
        example: "الٓمٓ",
        learns: "The letters at the start of some surahs, read by their names.",
        stuck: "Trying to read them as a word instead of saying each letter's name.",
        home: "Read الٓمٓ together: Alif, Laam, Meem.",
      },
    ],
  },
  {
    title: "Short sounds",
    bg: "#CFE7DF",
    edge: "#7DB3A3",
    lessons: [
      {
        name: "Short vowels",
        arabicName: "Harakat",
        example: "بَ بِ بُ",
        learns: "Fatha, kasra and damma: a, i and u on every letter.",
        stuck: "Stretching the sound. A short vowel is one quick beat.",
        home: "Pick one letter and read all three: ba, bi, bu.",
      },
      {
        name: "Tanween",
        example: "بًا بٍ بٌ",
        learns: "The double vowel marks, read as an, in and un.",
        stuck: "Stretching the Alif after tanween. It is written but not stretched.",
        home: "Read them in pairs: ba, ban. Bi, bin. Bu, bun.",
      },
      {
        name: "Practice",
        arabicName: "Harakat and tanween",
        example: "كَتَبَ",
        learns: "Reading short and doubled vowels together in words.",
        stuck: "Reading letter by letter and not joining them into a word.",
        home: "Read each word slowly once, then smoothly once.",
      },
    ],
  },
  {
    title: "Long and soft sounds",
    bg: "#F6E4AE",
    edge: "#D2AE4C",
    lessons: [
      {
        name: "Standing vowels",
        arabicName: "Khari harakat",
        example: "هٰذَا",
        learns: "The standing fatha, standing kasra and reversed damma, held for two counts.",
        stuck: "Reading them short, like an ordinary fatha or kasra.",
        home: "Count one, two on your fingers while they hold the sound.",
      },
      {
        name: "Stretch letters",
        arabicName: "Huroof Maddah",
        example: "بَا بِي بُو",
        learns: "Alif, waw and yaa that stretch the sound before them.",
        stuck: "Mixing up the short sound and the long one.",
        home: "Read the short one, then the long one: ba, baa.",
      },
      {
        name: "Soft letters",
        arabicName: "Huroof Leen",
        example: "خَوْف بَيْت",
        learns: "Waw and yaa with sukoon after a fatha, read softly.",
        stuck: "Pulling the sound long. It is read gently, without stretching.",
        home: "Read خَوْف and بَيْت softly, one after the other.",
      },
    ],
  },
  {
    title: "Stops and doubles",
    bg: "#DDD3F0",
    edge: "#A08DCB",
    lessons: [
      {
        name: "Sukoon",
        arabicName: "Jazm",
        example: "الْفَلَقْ",
        learns: "A letter with no vowel that closes the sound, and the bounce of qalqala.",
        stuck: "Adding a small extra vowel after the stopped letter.",
        home: "Say the first verse of Surah Al-Falaq and listen for the bounce at the end.",
      },
      {
        name: "Shaddah",
        arabicName: "Tashdeed",
        example: "رَبِّ",
        learns: "A doubled letter, pressed and then read again.",
        stuck: "Reading the doubled letter only once.",
        home: "Say it in two parts: rab, bi. Then join them.",
      },
      {
        name: "Shaddah with sukoon and shaddah",
        example: "اِنَّ اللّٰهَ",
        learns: "Words with several doubled and stopped letters, as in the Quran.",
        stuck: "Rushing a long word and skipping one of its marks.",
        home: "Read the word in small parts first, then all together.",
      },
    ],
  },
]

/** The 12 lessons as four short paths. A lesson opens in place, without JavaScript. */
export function LessonPath() {
  let number = 0
  return (
    <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-2 lg:gap-6">
      {STAGES.map((stage) => (
        <section
          key={stage.title}
          className="rounded-3xl bg-white p-5 shadow-[0_6px_22px_rgba(46,58,47,0.09)] sm:p-6"
        >
          <h3 className="mb-3 text-2xl font-bold text-[#2E3A2F] [font-family:var(--font-heading)]">
            {stage.title}
          </h3>
          <ol className="relative !space-y-0">
            <span
              aria-hidden="true"
              className="absolute bottom-10 left-[21px] top-6 w-1.5 rounded-full"
              style={{ background: stage.bg }}
            />
            {stage.lessons.map((l) => (
              <li key={l.name} className="relative !ml-0 !list-none !pl-0">
                <details name="qaida-lesson" className="group">
                  <summary className="flex min-h-16 cursor-pointer list-none items-center gap-2.5 rounded-xl py-2 sm:gap-4 focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-[#A9552B] [&::-webkit-details-marker]:hidden">
                    <span
                      className="grid h-12 w-12 flex-none place-items-center rounded-full text-xl font-bold [font-family:var(--font-heading)]"
                      style={{ background: stage.bg, boxShadow: `0 4px 0 ${stage.edge}` }}
                    >
                      {++number}
                    </span>
                    <span className="flex-1 leading-tight">
                      <b className="text-lg">{l.name}</b>
                      {l.arabicName && (
                        <span className="block text-[15px] text-[#55634F]">{l.arabicName}</span>
                      )}
                    </span>
                    <span
                      lang="ar"
                      dir="rtl"
                      className="whitespace-nowrap"
                      style={ar(400, "25px", "1.6")}
                    >
                      {l.example}
                    </span>
                    <svg
                      viewBox="0 0 24 24"
                      aria-hidden="true"
                      className="h-5 w-5 flex-none transition-transform group-open:rotate-180 motion-reduce:transition-none"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2.6"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    >
                      <path d="M5 9l7 7 7-7" />
                    </svg>
                  </summary>
                  <dl className="mb-4 ml-[58px] sm:ml-16 space-y-2.5 leading-snug [&_dt]:font-bold">
                    <div>
                      <dt>What they learn</dt>
                      <dd>{l.learns}</dd>
                    </div>
                    <div>
                      <dt>Where children get stuck</dt>
                      <dd>{l.stuck}</dd>
                    </div>
                    <div className="rounded-xl px-4 py-3" style={{ background: `${stage.bg}88` }}>
                      <dt>Do this at home</dt>
                      <dd>{l.home}</dd>
                    </div>
                  </dl>
                </details>
              </li>
            ))}
          </ol>
        </section>
      ))}
    </div>
  )
}
