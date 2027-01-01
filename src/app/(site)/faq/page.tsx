import type { Metadata } from "next"
import Link from "next/link"

import { CONTACT } from "@/components/welcome/welcome-data"
import { FEES } from "@/lib/fees"
import { jsonLd, pageMetadata } from "@/lib/site"

import { SiteFigure, SitePage } from "../prose"

export const metadata: Metadata = pageMetadata(
  "Online Quran Classes for Kids: Parent FAQ",
  "Parent questions about our one-to-one online Quran classes for kids: ages, Noorani Qaida, tajweed, class times in your time zone and the free trial.",
  "/faq",
)

/**
 * Parent questions, written the way parents ask them in search and AI chat.
 * Every answer must stay true: it is quoted verbatim in FAQPage structured data.
 */
const FAQS: { q: string; a: string; link?: { href: string; label: string } }[] = [
  {
    q: "What does Verse & Voice teach?",
    a: "Live one-to-one online Quran classes for children and teenagers: Noorani Qaida for beginners, Quran reading with tajweed, short surahs and duas to memorise, how to pray (namaz), and stories of the Prophets with short quizzes.",
  },
  {
    q: "Who teaches the classes?",
    a: "Every class is taught by Hafiz Yasir Amjad, who has taught the Quran since 2016. 15 students have finished the whole Quran in these classes, and others are still reading. Your child keeps the same teacher from the first letter to the last para.",
  },
  {
    q: "What ages are the classes for?",
    a: "Children can join from about 4 years old, and we teach up to the teenage years. Most start the Noorani Qaida at about 5. Little Readers (4 to 8) start with the Arabic letters, Young Reciters (9 to 13) read and memorise surahs, and Teens (14+) work at their own pace on reading and tajweed.",
  },
  {
    q: "Do you teach adults or women?",
    a: "Our classes are for children, and girls can join up to age 12. If an older brother or sister of one of our students would like to read too, message us and we will see if we can help.",
  },
  {
    q: "Is it possible to learn the Quran online?",
    a: "Yes. A child can learn to read the Quran online with a live teacher who listens to every line and corrects mistakes straight away. Many families living abroad learn this way. It works best with one teacher and one child, regular classes each week and a few minutes of practice at home.",
    link: { href: "/how-long-to-finish-quran", label: "See how long it usually takes" },
  },
  {
    q: "How do I choose a good online Quran class for my child?",
    a: "Look for a qualified teacher who understands children, corrects tajweed in every class, lets your child read instead of only repeating, and sends you a progress report each month. Take a trial class first, and listen to how much of the time your child is the one reading.",
  },
  {
    q: "How do online Quran classes work?",
    a: "Each class is one teacher and one child, by voice. The child opens the kids' portal and sees the same Qaida or Quran page as the teacher. When the teacher turns the page or points to a line, the child's screen follows, so the child always knows where to read.",
  },
  {
    q: "What language are the classes taught in?",
    a: "The teacher explains the lessons in English or Urdu, whichever your child understands better. The reading itself is in Arabic, and your child does not need to know any Arabic to start.",
  },
  {
    q: "How long is each class, and how many days a week?",
    a: "Each class is 30 minutes, 3 to 5 days a week, at a time that suits your time zone.",
  },
  {
    q: "Does my child need a camera?",
    a: "No. Every class at Verse & Voice is voice only, so your child is never on camera. They need a phone, tablet or computer with a speaker and a microphone, a steady internet connection and a quiet place to read. The child and the teacher see the same Qaida or Quran page on their screens. Your child reads aloud, and the teacher listens and corrects each sound straight away.",
  },
  {
    q: "Do you teach online Quran classes from Pakistan?",
    a: "Yes. Our teacher, Hafiz Yasir Amjad, is in Pakistan and teaches families abroad, including in the UK, the USA and the Gulf. Class times are agreed in your own time zone, and lessons are explained in English or Urdu.",
  },
  {
    q: "Can you teach in US, Canadian or Gulf time zones?",
    a: "Yes. We teach families in the USA and Canada, in the Gulf (Bahrain, Kuwait, Qatar, the UAE, Oman and Saudi Arabia), in the UK and around the world, and agree class times in your own time zone. Evening classes after school work well for families in North America, and afternoon or evening classes for families in the Gulf. The portal shows the class time in your local time.",
  },
  {
    q: "Are your online Quran classes free?",
    a: "The trial is free, for 1 or 2 days. After that the classes are paid monthly, because each child has the teacher to themselves for the full 30 minutes. We also have free resources that any family can use at home.",
    link: { href: "/free-resources", label: "See the free resources" },
  },
  {
    q: "Is there a free trial class?",
    a: "Yes. The free trial lasts 1 or 2 days. There is no obligation, so your child can meet the teacher and you can see how the lesson works before deciding.",
  },
  {
    q: "My child is a complete beginner. Where do they start?",
    a: "With Noorani Qaida: the Arabic letters, their sounds, then joining letters into words, one lesson at a time. Once your child can read fluently from the Qaida they move on to reading the Quran itself.",
  },
  {
    q: "Do you teach tajweed?",
    a: "Yes. Tajweed is taught as your child reads: the teacher listens to every line and corrects pronunciation and the rules of recitation in the moment, which is the main advantage of one-to-one classes.",
  },
  {
    q: "Do you teach hifz (memorising the whole Quran)?",
    a: "No, we do not offer full hifz. Children memorise short surahs and everyday duas as part of their classes, and the teacher tracks each one until it is learned.",
  },
  {
    q: "Do you teach children how to pray?",
    a: "Yes. Namaz is taught step by step, with a picture and audio for every part of the prayer, so children can practise the words and movements at home between classes.",
  },
  {
    q: "How will I know my child is making progress?",
    a: "You see attendance, the lessons covered and progress through the Quran para by para, and you receive a monthly report showing exactly where your child is.",
  },
  {
    q: "What does my child do between classes?",
    a: "In the kids' portal they can revise their Qaida and Quran pages, listen to and practise namaz, read stories of the Prophets, answer quizzes, and earn stars and badges for keeping up their practice.",
  },
  {
    q: "How much do the classes cost?",
    a: `Classes start from $${FEES[0].three} a month per child in the USA, CA$${FEES[1].three} in Canada and £${FEES[2].three} in the UK. That is for 3 one-to-one classes a week, 30 minutes each. There is no registration fee, and the free trial comes first.`,
    link: { href: "/online-quran-classes-fees", label: "See the fees for your country" },
  },
  {
    q: "How do I book a free trial?",
    a: "Send us a message on WhatsApp, Instagram or Facebook with your child's age and the times that suit you, and we will arrange the free trial class.",
  },
]

const STRUCTURED_DATA = {
  "@context": "https://schema.org",
  "@type": "FAQPage",
  mainEntity: FAQS.map(({ q, a }) => ({
    "@type": "Question",
    name: q,
    acceptedAnswer: { "@type": "Answer", text: a },
  })),
}

export default function FaqPage() {
  return (
    <SitePage
      title="Online Quran classes for kids: questions parents ask"
      intro="Everything families in the USA, Canada, the Gulf and around the world ask us before their child's first class."
    >
      <script type="application/ld+json" dangerouslySetInnerHTML={jsonLd(STRUCTURED_DATA)} />
      <div className="space-y-3">
        {FAQS.map(({ q, a, link }, i) => (
          <details
            name="faq"
            key={q}
            open={i === 0}
            className="group rounded-2xl border border-[#E8DCC4] bg-white/70 px-5 py-4 open:bg-white"
          >
            <summary className="flex cursor-pointer list-none items-center justify-between gap-4 [font-family:var(--font-heading)] text-lg font-bold [&::-webkit-details-marker]:hidden">
              <h2 className="!p-0 !text-lg">{q}</h2>
              <span
                aria-hidden="true"
                className="text-2xl leading-none text-[#6B7F5B] transition group-open:rotate-45"
              >
                +
              </span>
            </summary>
            <p className="mt-3 text-[#3C4A3D]">
              {a}
              {link && (
                <>
                  {" "}
                  <Link href={link.href}>{link.label}</Link>.
                </>
              )}
            </p>
          </details>
        ))}
      </div>
      <h2>What the monthly report looks like</h2>
      <p>
        At the end of every month you get a one-page report like this sample: which days your child
        attended, where they are in the Quran, what they memorised and revised, and their quizzes.
      </p>
      <SiteFigure
        src="/images/monthly-progress-report-sample.webp"
        alt="Sample Verse & Voice monthly progress report: classes attended, Quran pages and paras completed, surahs memorised and revised, hadith, quizzes and stories read"
        caption="A sample report with made-up details. Yours shows your own child's month."
        width={900}
        height={1341}
      />
      <div className="mt-10 rounded-3xl bg-[#2E3A2F] p-6 text-center text-[#F0ECDE] sm:p-8">
        <h2 className="!text-2xl !text-[#F0ECDE]">Ready for the first class?</h2>
        <p className="mt-2 text-[#D8D3C2]">
          Say salaam and we&apos;ll set up a free trial in your own time.
        </p>
        <a
          href={CONTACT.whatsapp}
          target="_blank"
          rel="noopener noreferrer"
          className="mt-5 inline-block rounded-full bg-[#E3B04B] px-6 py-3 font-bold !text-[#2E3A2F] !no-underline"
        >
          Book a free trial on WhatsApp
        </a>
        <p className="mt-4 text-sm text-[#D8D3C2]">
          Read about our{" "}
          <Link href="/noorani-qaida" className="!text-[#E3B04B]">
            Noorani Qaida
          </Link>{" "}
          and{" "}
          <Link href="/tajweed-for-kids" className="!text-[#E3B04B]">
            tajweed
          </Link>{" "}
          classes, or see class times for families in the{" "}
          <Link href="/online-quran-classes-usa" className="!text-[#E3B04B]">
            USA
          </Link>{" "}
          and{" "}
          <Link href="/online-quran-classes-canada" className="!text-[#E3B04B]">
            Canada
          </Link>
          . Getting ready for Ramadan? Make a{" "}
          <Link href="/ramadan-chart-for-kids" className="!text-[#E3B04B]">
            free Ramadan chart
          </Link>{" "}
          for your child.
        </p>
      </div>
    </SitePage>
  )
}
