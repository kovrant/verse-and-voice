import type { Metadata } from "next"
import Link from "next/link"

import { WhatsAppButton } from "@/components/welcome/whatsapp-button"
import { jsonLd, pageMetadata, SITE, TEACHER } from "@/lib/site"

import { SitePage } from "../prose"

const PATH = "/how-long-to-finish-quran"
const TITLE = "How long does it take a child to finish the Quran?"
const DESCRIPTION =
  "A Quran teacher's timeline for kids: 6 to 9 months for the Noorani Qaida, then 2 to 3 years for the first full reading. What makes it faster or slower."

export const metadata: Metadata = pageMetadata(
  "How Long Does It Take a Child to Finish the Quran?",
  DESCRIPTION,
  PATH,
)

/** The owner's own numbers, for 5 classes a week. [step, what the child does, usual time] */
const TIMELINE: [string, string, string][] = [
  [
    "1. Noorani Qaida",
    "Learns the letters, then joins them and reads words",
    "About 6 to 9 months",
  ],
  ["2. First full reading", "Reads all 30 paras, with each ayah corrected", "About 2 to 3 years"],
  ["3. Second reading", "Reads it all again, with better tajweed", "About 2 to 2½ years"],
]

const FAQS = [
  {
    q: "At what age do children finish the Quran?",
    a: "A child who starts at 5 often finishes the first reading at about 8 or 9. Children who start later finish later, and that is fine.",
  },
  {
    q: "Can my child finish the Quran faster?",
    a: "Yes, some do, with 5 classes a week and practice every day. Clear reading matters more than speed.",
  },
  {
    q: "What happens after the first full reading?",
    a: "Many of our students start again. The second reading usually takes about 2 to 2½ years. The words are familiar by then, so we can give more care to tajweed.",
  },
]

const STRUCTURED_DATA = [
  {
    "@context": "https://schema.org",
    "@type": "Article",
    headline: TITLE,
    description: DESCRIPTION,
    url: `${SITE.url}${PATH}`,
    image: `${SITE.url}/opengraph-image`,
    datePublished: "2026-12-31",
    dateModified: "2026-12-31",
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

export default function HowLongToFinishQuranPage() {
  return (
    <SitePage title={TITLE} updated="December 31, 2026">
      <script type="application/ld+json" dangerouslySetInnerHTML={jsonLd(STRUCTURED_DATA)} />
      <p className="text-lg">
        <strong>
          Most children need about 2½ to 4 years, starting from the first Arabic letter.
        </strong>{" "}
        That is about 6 to 9 months for the Noorani Qaida, then 2 to 3 years to read the whole Quran
        for the first time. This is for a child of 5 to 7 with a 30-minute class 5 days a week.
        Every child is different, so use it as a guide, not a deadline.
      </p>
      <p>
        This is about reading the whole Quran from the page with a teacher. Memorizing it (hifz) is
        different and takes its own time.
      </p>
      <p>Written by Hafiz Yasir Amjad, who has taught the Quran since 2016.</p>

      <h2>The timeline, step by step</h2>
      <div className="!my-6 overflow-x-auto rounded-2xl border border-[#E8DCC4] bg-white/70">
        <table className="w-full text-left text-[15px]">
          <caption className="px-4 pt-3 text-left text-sm text-[#5F6B58]">
            Usual times with 5 classes a week, 30 minutes each
          </caption>
          <thead>
            <tr className="border-b border-[#E8DCC4]">
              {["Step", "What your child does", "Usual time"].map((h) => (
                <th key={h} scope="col" className="px-4 py-2 font-bold text-[#2E3A2F]">
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {TIMELINE.map(([step, what, time]) => (
              <tr key={step} className="border-b border-[#F0E8D6] align-top last:border-0">
                <th scope="row" className="px-4 py-2 font-semibold text-[#2E3A2F]">
                  {step}
                </th>
                <td className="px-4 py-2 text-[#3C4A3D]">{what}</td>
                <td className="px-4 py-2 text-[#3C4A3D]">{time}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p>
        With 3 classes a week, the <Link href="/noorani-qaida">Noorani Qaida</Link> takes closer to
        a year. The Quran takes longer too.
      </p>

      <h2>How much does a child read in one class?</h2>
      <p>
        Over the whole first reading, it works out at about one page in a 30-minute class. It is
        less at the start, when every line is new, and it grows with time. One of my students now
        easily reads 2 to 3 pages in 25 minutes.
      </p>

      <h2>Why do some children take longer?</h2>
      <ul>
        <li>
          <strong>The Qaida was rushed.</strong> A child who can&apos;t join letters easily stops at
          every word of the Quran
        </li>
        <li>
          <strong>Fewer classes.</strong> Three a week is a good start, but five keeps the lesson
          fresh
        </li>
        <li>
          <strong>No practice between classes.</strong> Even 5 to 10 minutes helps. Our{" "}
          <Link href="/quran-practice-at-home">practice plan maker</Link> makes a weekly plan
        </li>
        <li>
          <strong>Too much class time on old lessons.</strong> Revision matters, but there should be
          time for new lines too
        </li>
        <li>
          <strong>The child&apos;s own speed.</strong> Some children read quickly, and others need
          more time. Both can finish
        </li>
      </ul>

      <h2>My child is learning the Quran very slowly. What should I do?</h2>
      <p>First, ask the teacher three things:</p>
      <ul>
        <li>Which page was my child on three months ago, and which page today?</li>
        <li>What is holding my child back: the letters, the joining or the tajweed?</li>
        <li>What should we practice at home this week?</li>
      </ul>
      <p>
        Slow reading doesn&apos;t always mean starting the Qaida again. I don&apos;t send a child
        back to repeat the whole book. We stay on the Quran, and when a child gets stuck on a word,
        we stop and recall the Qaida rule for it, right there in the ayah. The child keeps moving
        forward and learns the rule where it is used.
      </p>

      <h2>How we teach it</h2>
      <p>
        We work hard on the Noorani Qaida first. Once your child can join and read the words, they
        read the Quran at their own speed, and the teacher corrects each ayah as they go. A one-page
        report each month shows which para your child has reached.
      </p>
      <p>
        So far, 15 students have finished the whole Quran with me, and others are still reading.
      </p>

      <h2>Questions parents ask</h2>
      {FAQS.map(({ q, a }) => (
        <div key={q}>
          <h3 className="pt-2 text-lg font-bold text-[#2E3A2F]">{q}</h3>
          <p>{a}</p>
        </div>
      ))}

      <div className="mt-10 rounded-3xl bg-[#2E3A2F] p-6 text-center text-[#F0ECDE] sm:p-8">
        <h2 className="!text-2xl !text-[#F0ECDE]">Find out where your child is today</h2>
        <p className="mt-2 text-[#D8D3C2]">
          In a free trial class, the teacher listens to your child read and tells you where to
          start. One-to-one, by voice, at a time that suits you.
        </p>
        <WhatsAppButton
          href={`https://wa.me/${SITE.phone.replace("+", "")}?text=${encodeURIComponent("Assalamu Alaikum! I read your guide on how long it takes to finish the Quran and I'd like to book a free trial class for my child.")}`}
          className="mt-5"
        />
        <p className="mt-4 text-sm text-[#D8D3C2]">
          See what each{" "}
          <Link href="/noorani-qaida-lessons" className="!text-[#E3B04B]">
            Noorani Qaida lesson
          </Link>{" "}
          teaches, read about{" "}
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
