import type { Metadata } from "next"
import Link from "next/link"

import { WhatsAppButton } from "@/components/welcome/whatsapp-button"
import { jsonLd, pageMetadata, SITE, TEACHER } from "@/lib/site"

import { SiteFigure, SitePage } from "../prose"
import { PracticePlanner } from "./practice-planner"

const PATH = "/quran-practice-at-home"
const TITLE = "How to help your child practice the Quran at home"
const DESCRIPTION =
  "Make a free Quran practice plan for your child: 5, 10 or 15 minutes by age, with a timer and a weekly chart to print. Plus a teacher's advice for parents."

export const metadata: Metadata = pageMetadata(
  "How to Help Your Child Practice the Quran at Home",
  DESCRIPTION,
  PATH,
  {
    url: "/images/og-quran-practice-plan.jpg",
    alt: "A printable week of Quran practice from Verse & Voice: one ring to color in for each day",
  },
)

/** Daily practice by age. [age, minutes, what to do] */
const ROUTINE: [string, string, string][] = [
  [
    "4 to 6\nJust starting",
    "5 minutes",
    "Say the letters or the line from the last class, out loud, with you listening",
  ],
  [
    "7 to 10\nQaida or early Quran",
    "10 minutes",
    "Read the last lesson or page twice, then one short surah they already know",
  ],
  [
    "11 and up\nReading the Quran",
    "15 minutes",
    "Read the page from the last class, then revise a surah or dua they have learned",
  ],
]

const FAQS = [
  {
    q: "How long should my child practice the Quran each day?",
    a: "Short and daily works best: about 5 minutes for a 4 to 6 year old, 10 minutes for 7 to 10, and 15 minutes for older children. Five minutes every day helps more than one long session at the weekend.",
  },
  {
    q: "I can't read Arabic. Can I still help my child practice?",
    a: "Yes. Your job is to make practice happen and to listen, not to teach. Sit with your child, ask them to read the lesson from the last class, and praise the effort. Leave corrections to the teacher, so your child only ever hears one correct version.",
  },
  {
    q: "What should my child practice between classes?",
    a: "The lesson or page they read in the last class, not the next one. Reading ahead without a teacher often means learning a sound wrongly. Revising what was taught makes the next class faster.",
  },
  {
    q: "My child doesn't want to practice. What can I do?",
    a: "Keep it short, at the same time every day, and end before they are tired. Let them read to you, a grandparent or a sibling, and notice what they did well. If they still struggle, tell the teacher: it often means a lesson needs more time in class.",
  },
]

const STRUCTURED_DATA = [
  {
    "@context": "https://schema.org",
    "@type": "WebApplication",
    name: "Quran practice plan maker for kids",
    description: DESCRIPTION,
    url: `${SITE.url}${PATH}`,
    applicationCategory: "EducationalApplication",
    operatingSystem: "Any",
    browserRequirements: "Requires JavaScript",
    isAccessibleForFree: true,
    offers: { "@type": "Offer", price: 0, priceCurrency: "USD" },
    publisher: { "@type": "Organization", name: SITE.name, url: SITE.url },
  },
  {
    "@context": "https://schema.org",
    "@type": "Article",
    headline: TITLE,
    description: DESCRIPTION,
    url: `${SITE.url}${PATH}`,
    image: `${SITE.url}/images/og-quran-practice-plan.jpg`,
    dateModified: "2026-12-29",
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

const CSS = `
.vvw{overflow-x:clip}
.practice-wide{position:relative;left:50%;transform:translateX(-50%);width:min(1080px,calc(100vw - 32px))}
@page{size:auto;margin:8mm}
@media print{
  html,body{background:#fff!important}
  .vvw{display:block!important;min-height:0!important;background:#fff!important}
  .vvw>:not(main),.vvw article>:not(.practice-prose),.practice-prose>:not(.practice-wide){display:none!important}
  .vvw main{max-width:none!important;padding:0!important;margin:0!important}
  .practice-prose{margin:0!important}
  .practice-wide{position:static!important;width:auto!important;margin:0!important;transform:none!important}
  .practice-sheet{width:100%!important;height:calc(100vh - 1mm)!important;box-shadow:none!important;break-inside:avoid}
}`

export default function QuranPracticeAtHomePage() {
  return (
    <SitePage
      title={TITLE}
      updated="December 29, 2026"
      intro="A few minutes a day between classes makes more difference than anything else. Make a small plan below, start the timer, and help your child, even if you can't read Arabic yourself."
      bodyClassName="practice-prose"
    >
      <style dangerouslySetInnerHTML={{ __html: CSS }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={jsonLd(STRUCTURED_DATA)} />
      <div className="practice-wide !mb-12">
        <PracticePlanner />
      </div>
      <p>
        Written by Hafiz Yasir Amjad, who has taught the Quran to children since 2016. The children
        who move fastest are rarely the ones with the most classes. They are the ones who read a
        little at home every day.
      </p>

      <h2>Why a little practice every day matters</h2>
      <p>
        A child learns a new sound or rule in class, and it fades within a day or two if it
        isn&apos;t used. Reading it again the next day fixes it in place. Without practice, every
        class starts by catching up; with it, the class moves straight on to something new.
      </p>

      <h2>A simple daily routine by age</h2>
      <div className="!my-6 overflow-x-auto rounded-2xl border border-[#E8DCC4] bg-white/70">
        <table className="w-full text-left text-[15px]">
          <caption className="px-4 pt-3 text-left text-sm text-[#5F6B58]">
            How much to practice on days without a class
          </caption>
          <thead>
            <tr className="border-b border-[#E8DCC4]">
              <th scope="col" className="px-4 py-2 font-bold text-[#2E3A2F]">
                Age
              </th>
              <th scope="col" className="px-4 py-2 font-bold text-[#2E3A2F]">
                Time
              </th>
              <th scope="col" className="px-4 py-2 font-bold text-[#2E3A2F]">
                What to do
              </th>
            </tr>
          </thead>
          <tbody>
            {ROUTINE.map(([age, time, what]) => (
              <tr key={age} className="border-b border-[#F0E8D6] align-top last:border-0">
                <th scope="row" className="px-4 py-2 font-semibold text-[#2E3A2F]">
                  {age.split("\n")[0]}
                  <span className="block text-sm font-normal text-[#5F6B58]">
                    {age.split("\n")[1]}
                  </span>
                </th>
                <td className="whitespace-nowrap px-4 py-2 text-[#3C4A3D]">{time}</td>
                <td className="px-4 py-2 text-[#3C4A3D]">{what}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <h2>Make it a habit</h2>
      <ul>
        <li>
          Tie it to something that already happens every day: after school, after Maghrib, or before
          the tablet comes out
        </li>
        <li>Same time, same quiet spot, every day. A habit needs less reminding than a rule</li>
        <li>
          Stop while your child still wants to go on, so they come back to it happily tomorrow
        </li>
        <li>
          On busy days, one line read well still counts. Skipping is what breaks the habit, not a
          short day
        </li>
      </ul>
      <p>
        In Ramadan, a chart on the fridge helps. You can make a{" "}
        <Link href="/ramadan-chart-for-kids">free Ramadan chart with your child&apos;s name</Link>{" "}
        and let them check off each day they read.
      </p>

      <h2>What to practice, and what not to</h2>
      <p>
        Practice the lesson or page from the last class. It is tempting to let a keen child read
        ahead, but without a teacher listening they may learn a sound wrongly, and an old mistake
        takes longer to fix than a new lesson takes to learn.
      </p>
      <p>
        Children who have learned short surahs and duas should say them too. The best revision is
        using them: reciting a surah in salah, or saying a dua before eating or sleeping. Our{" "}
        <Link href="/free-resources/duas-for-kids">free dua cards</Link> help here.
      </p>
      <SiteFigure
        src="/images/noorani-qaida-lesson-portal.webp"
        alt="A Noorani Qaida lesson page open in the Verse & Voice kids' portal, with the line the teacher is pointing to highlighted"
        caption="Our students revise between classes in the kids' portal, on the same Qaida or Quran page they read with the teacher."
        width={1200}
        height={900}
      />

      <h2>If you can&apos;t read Arabic yourself</h2>
      <p>
        Many parents can&apos;t, and their children still do very well. Your part is not to teach
        but to make the practice happen and to listen.
      </p>
      <ul>
        <li>Sit with your child while they read. Being there matters more than checking</li>
        <li>
          Don&apos;t correct a sound you are unsure of. Let the teacher correct it, so your child
          hears only one version
        </li>
        <li>Notice the effort: &quot;you read that whole line without stopping&quot;</li>
        <li>
          Listening to a good recitation of the surahs your child is learning helps their ear, and
          yours
        </li>
      </ul>

      <h2>Keep the teacher in the loop</h2>
      <p>
        Tell the teacher what you notice at home: a letter your child keeps mixing up, a lesson they
        avoid, a week when practice slipped. In our classes parents message the teacher on WhatsApp,
        and that small note shapes the next class. Each month you also get a{" "}
        <Link href="/faq">one-page report</Link> showing where your child is.
      </p>

      <h2>Questions parents ask about practice</h2>
      {FAQS.map(({ q, a }) => (
        <div key={q}>
          <h3 className="pt-2 text-lg font-bold text-[#2E3A2F]">{q}</h3>
          <p>{a}</p>
        </div>
      ))}

      <div className="mt-10 rounded-3xl bg-[#2E3A2F] p-6 text-center text-[#F0ECDE] sm:p-8">
        <h2 className="!text-2xl !text-[#F0ECDE]">A teacher who listens to every line</h2>
        <p className="mt-2 text-[#D8D3C2]">
          One-to-one online Quran classes by voice, at a time that suits your child. The first class
          is a free trial.
        </p>
        <WhatsAppButton
          href={`https://wa.me/${SITE.phone.replace("+", "")}?text=${encodeURIComponent("Assalamu Alaikum! I read your guide on Quran practice at home and I'd like to book a free trial class for my child.")}`}
          className="mt-5"
        />
        <p className="mt-4 text-sm text-[#D8D3C2]">
          See what each{" "}
          <Link href="/noorani-qaida-lessons" className="!text-[#E3B04B]">
            Noorani Qaida lesson
          </Link>{" "}
          teaches, read about our{" "}
          <Link href="/noorani-qaida" className="!text-[#E3B04B]">
            Qaida
          </Link>{" "}
          and{" "}
          <Link href="/tajweed-for-kids" className="!text-[#E3B04B]">
            tajweed
          </Link>{" "}
          classes, or the{" "}
          <Link href="/faq" className="!text-[#E3B04B]">
            parent FAQ
          </Link>
          .
        </p>
      </div>
    </SitePage>
  )
}
