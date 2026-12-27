import type { Metadata } from "next"
import Link from "next/link"

import { WhatsAppButton } from "@/components/welcome/whatsapp-button"
import { jsonLd, pageMetadata, SITE, TEACHER } from "@/lib/site"

import { SiteFigure, SitePage } from "../prose"

const PATH = "/noorani-qaida-lessons"
const TITLE = "Noorani Qaida lessons explained, one by one"
const DESCRIPTION =
  "What each Noorani Qaida lesson teaches, from the single letters to tashdeed, with an example of each and the mistakes children make. For parents."

export const metadata: Metadata = pageMetadata(
  "Noorani Qaida Lessons Explained: A Guide for Parents",
  DESCRIPTION,
  PATH,
  {
    url: "/images/og-qaida-letter-card-baa.jpg",
    alt: "A Verse & Voice Noorani Qaida letter card for Baa, front and back",
  },
)

/**
 * Lessons in the order of the common Indo-Pak printed Noorani Qaida. Editions number
 * the later lessons slightly differently; the intro says so.
 * [title, what it teaches, Arabic example]
 */
const LESSONS: [string, string, string][] = [
  [
    "Single letters\nHuroof Mufradat",
    "The 29 letters, their names and their correct sounds",
    "ا ب ت ث",
  ],
  [
    "Joined letters\nHuroof Murakkabat",
    "How letters change shape when they join, and spotting each letter inside a group",
    "لا بب تت",
  ],
  [
    "Disjointed letters\nHuroof Muqatta'at",
    "The letters at the start of some surahs, read by their names",
    "الٓمٓ",
  ],
  ["Short vowels\nHarakat", "Fatha, kasra and damma: a, i and u on every letter", "بَ بِ بُ"],
  ["Tanween", "The double vowel marks, read as an, in and un", "بًا بٍ بٌ"],
  ["Practice\nHarakat and tanween", "Reading short and doubled vowels together in words", "كَتَبَ"],
  [
    "Standing vowels\nKhari harakat",
    "The standing fatha, standing kasra and reversed damma, held for two counts",
    "هٰذَا",
  ],
  [
    "Stretch letters\nHuroof Maddah",
    "Alif, waw and yaa that stretch the sound before them",
    "بَا بِي بُو",
  ],
  [
    "Soft letters\nHuroof Leen",
    "Waw and yaa with sukoon after a fatha, read softly",
    "خَوْف بَيْت",
  ],
  [
    "Sukoon\nJazm",
    "A letter with no vowel that closes the sound, and the bounce of qalqala",
    "الْفَلَقْ",
  ],
  ["Shaddah\nTashdeed", "A doubled letter, pressed and then read again", "رَبِّ"],
  [
    "Shaddah with sukoon and shaddah",
    "Words with several doubled and stopped letters, as in the Quran",
    "اِنَّ اللّٰهَ",
  ],
]

const FAQS = [
  {
    q: "How many lessons are in Noorani Qaida?",
    a: "It depends on the edition: printed Qaidas split the same material into a different number of lessons, usually between 12 and 17. Every edition goes from the single letters to joining, short vowels, tanween, stretch letters, sukoon and shaddah, with practice lessons in between.",
  },
  {
    q: "Which Noorani Qaida lesson is the hardest?",
    a: "For most children it is joined letters, because the same letter looks different at the start, middle and end of a word. Sukoon and shaddah are the next big step. In one-to-one classes the teacher spends extra time on whichever lesson your child finds hard.",
  },
  {
    q: "Can my child skip lessons?",
    a: "It is not a good idea. Each lesson uses everything before it, so a skipped lesson usually shows up later as a mistake in Quran reading. A child who already knows some lessons moves through them quickly instead.",
  },
  {
    q: "What comes after Noorani Qaida?",
    a: "Reading the Quran itself, starting from the first para, with tajweed corrected as your child reads.",
  },
]

const STRUCTURED_DATA = [
  {
    "@context": "https://schema.org",
    "@type": "Article",
    headline: TITLE,
    description: DESCRIPTION,
    url: `${SITE.url}${PATH}`,
    image: `${SITE.url}/images/qaida-letter-card-baa.webp`,
    dateModified: "2026-12-27",
    author: TEACHER,
    publisher: { "@type": "Organization", name: SITE.name, url: SITE.url },
  },
  {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: FAQS.map(({ q, a }) => ({
      "@type": "Question",
      name: q,
      acceptedAnswer: { "@type": "Answer", text: a },
    })),
  },
]

export default function NooraniQaidaLessonsPage() {
  return (
    <SitePage
      title={TITLE}
      updated="December 27, 2026"
      intro="A guide for parents: what your child learns in each lesson of the Noorani Qaida, what it looks like on the page, and where children usually get stuck."
    >
      <script type="application/ld+json" dangerouslySetInnerHTML={jsonLd(STRUCTURED_DATA)} />
      <p>
        Written by Hafiz Yasir Amjad, who has taught the Quran since 2016. The lessons below follow
        the order of the usual printed Noorani Qaida. Some editions split and number the lessons a
        little differently, but every edition teaches them in this order.
      </p>

      <h2>The lessons at a glance</h2>
      <div className="!my-6 overflow-x-auto rounded-2xl border border-[#E8DCC4] bg-white/70">
        <table className="w-full text-left text-[15px]">
          <caption className="px-4 pt-3 text-left text-sm text-[#6B7F5B]">
            Noorani Qaida lessons in book order
          </caption>
          <thead>
            <tr className="border-b border-[#E8DCC4]">
              <th scope="col" className="px-4 py-2 font-bold text-[#2E3A2F]">
                Lesson
              </th>
              <th scope="col" className="px-4 py-2 font-bold text-[#2E3A2F]">
                What your child learns
              </th>
              <th scope="col" className="px-4 py-2 font-bold text-[#2E3A2F]">
                Example
              </th>
            </tr>
          </thead>
          <tbody>
            {LESSONS.map(([name, what, ex]) => (
              <tr key={name} className="border-b border-[#F0E8D6] align-top last:border-0">
                <th scope="row" className="px-4 py-2 font-semibold text-[#2E3A2F]">
                  {name.split("\n")[0]}
                  <span className="block text-sm font-normal text-[#6B7F5B]">
                    {name.split("\n")[1]}
                  </span>
                </th>
                <td className="px-4 py-2 text-[#3C4A3D]">{what}</td>
                <td
                  lang="ar"
                  dir="rtl"
                  className="whitespace-nowrap px-4 py-2 text-xl text-[#2E3A2F]"
                >
                  {ex}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <h2>The single letters</h2>
      <p>
        Everything starts here. Your child learns the 29 letters, their names and, most importantly,
        the correct sound of each one. Letters that look alike and differ only by their dots, such
        as ب ت ث, are learned side by side. Letters with no English sound, such as ع, ح, خ and ق,
        need the most care: a sound learned wrongly now is hard to fix later.
      </p>
      <SiteFigure
        src="/images/qaida-letter-card-baa.webp"
        alt="A Verse & Voice letter card for Baa: the letter ب on the front; on the back its name, a little boat with one dot below, how to say it, and Bismillah begins with Baa"
        caption="In our classes each new letter comes up as a big card on your child's screen, and the teacher reveals its name, shape and sound one at a time."
        width={1200}
        height={727}
      />

      <h2>Joined and disjointed letters</h2>
      <p>
        In the Quran letters are joined, and most of them change shape when they join. Your child
        learns to find each letter inside a group, for example the ب hiding at the start of بب. This
        is where most children slow down, and it is worth the time. The next lesson shows the
        disjointed letters that open some surahs, such as الٓمٓ, which are read by their names.
      </p>

      <h2>Short vowels and tanween</h2>
      <p>
        Now the letters start to speak. Fatha, kasra and damma turn ب into بَ بِ بُ (ba, bi, bu).
        Tanween doubles the mark and adds a hidden n sound: بًا بٍ بٌ (ban, bin, bun). A common
        mistake is to stretch the Alif after tanween; it is written but not stretched.
      </p>

      <h2>Long and soft sounds</h2>
      <p>
        These lessons teach the difference between short and long. The standing marks and the
        stretch letters (ا و ي) hold a sound for two counts, as in بَا بِي بُو. The soft letters
        (leen) are read gently, as in خَوْف and بَيْت. Children who rush usually cut these sounds
        short, and the teacher listens for exactly that.
      </p>

      <h2>Sukoon and shaddah</h2>
      <p>
        Sukoon (jazm) closes a sound with no vowel. Some letters also bounce a little: when your
        child stops at the end of the first verse of Surah Al-Falaq, the ق in الْفَلَقْ bounces.
        This is called qalqala. Shaddah doubles a letter: your child presses it once and reads it
        again, as in رَبِّ. The last lessons combine them in real Quranic words, so by the end your
        child is reading the way the Quran is written.
      </p>

      <h2>How long each part takes</h2>
      <p>
        Every child is different, so treat this as a rough guide rather than a timetable. The single
        and joined letters take the longest, because they are the foundation. Vowels and tanween
        usually go quickly once the letters are solid. Sukoon and shaddah take a little longer
        again, as words grow. Children with more classes a week, and those who practise for a few
        minutes between classes, move faster.
      </p>

      <h2>How you can help at home</h2>
      <ul>
        <li>Five minutes of reading every day helps more than one long session a week</li>
        <li>
          Ask your child to read you the last line they learned, and praise the effort, not just the
          result
        </li>
        <li>
          If you are not sure of a sound yourself, don&apos;t correct it: the teacher will, so the
          child hears one correct version
        </li>
      </ul>
      <p>
        More in our guide to{" "}
        <Link href="/quran-practice-at-home">helping your child practice the Quran at home</Link>.
      </p>

      <h2>Questions parents ask about the lessons</h2>
      {FAQS.map(({ q, a }) => (
        <div key={q}>
          <h3 className="pt-2 text-lg font-bold text-[#2E3A2F]">{q}</h3>
          <p>{a}</p>
        </div>
      ))}

      <div className="mt-10 rounded-3xl bg-[#2E3A2F] p-6 text-center text-[#F0ECDE] sm:p-8">
        <h2 className="!text-2xl !text-[#F0ECDE]">Learn the Qaida one-to-one</h2>
        <p className="mt-2 text-[#D8D3C2]">
          Your child reads every lesson to the same teacher, by voice, at a time that suits you. The
          first class is a free trial.
        </p>
        <WhatsAppButton
          href={`https://wa.me/${SITE.phone.replace("+", "")}?text=${encodeURIComponent("Assalamu Alaikum! I read about the Noorani Qaida lessons and I'd like to book a free trial class for my child.")}`}
          className="mt-5"
        />
        <p className="mt-4 text-sm text-[#D8D3C2]">
          Read about our{" "}
          <Link href="/noorani-qaida" className="!text-[#E3B04B]">
            Noorani Qaida classes
          </Link>
          , what comes next in{" "}
          <Link href="/tajweed-for-kids" className="!text-[#E3B04B]">
            tajweed for kids
          </Link>
          , or the{" "}
          <Link href="/faq" className="!text-[#E3B04B]">
            parent FAQ
          </Link>
          .
        </p>
      </div>
    </SitePage>
  )
}
