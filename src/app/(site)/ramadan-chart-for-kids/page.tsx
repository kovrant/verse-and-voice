import type { Metadata } from "next"
import Link from "next/link"

import { WhatsAppButton } from "@/components/welcome/whatsapp-button"
import { jsonLd, pageMetadata, SITE } from "@/lib/site"

import { SitePage } from "../prose"
import { ChartMaker } from "./chart-maker"
import { RamadanHero } from "./hero"

const PATH = "/ramadan-chart-for-kids"
// ponytail: the year is typed here, in the title, intro, FAQ and llms.txt; change all of them for 2028.
const DESCRIPTION =
  "Free printable Ramadan 2027 chart: add your child's name and daily goals (fasting, salah, Quran, duas), then print it or save it as a picture. No sign-up."

export const metadata: Metadata = pageMetadata(
  "Free Printable Ramadan Chart for Kids 2027",
  DESCRIPTION,
  PATH,
  {
    url: "/images/og-ramadan-chart.jpg",
    alt: "Two printable Ramadan charts for kids in soft colors, each with 30 days to color in",
  },
)

const FAQS = [
  {
    q: "When does Ramadan 2027 start?",
    a: "Ramadan 2027 is expected to begin around February 8, depending on the moon. The days on the chart are numbered 1 to 30, not dated, so it works whichever day your family starts.",
  },
  {
    q: "Is the Ramadan chart really free?",
    a: "Yes. There is nothing to pay and no sign-up. Make as many charts as you like, one for each child.",
  },
  {
    q: "Can I use it without a printer?",
    a: "Yes. Choose Save as a picture and keep the chart on your phone or tablet, or send the picture to a print shop or a friend with a printer.",
  },
  {
    q: "What if Ramadan has 29 days this year?",
    a: "The chart has 30 days because the last day depends on the moon. If Eid comes after 29, let your child color day 30 on Eid as a treat.",
  },
  {
    q: "My child is too young to fast. What goals should I choose?",
    a: "Uncheck Fast today and pick small things they can finish on their own, like learning a dua, helping at home or being kind. You can also write your own goal.",
  },
]

const DATA = [
  {
    "@context": "https://schema.org",
    "@type": "WebApplication",
    name: "Ramadan chart maker for kids",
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
    "@type": "FAQPage",
    mainEntity: FAQS.map(({ q, a }) => ({
      "@type": "Question",
      name: q,
      acceptedAnswer: { "@type": "Answer", text: a },
    })),
  },
]

// Print only the chart, on the family's own paper size (globals.css fixes A4 for the
// monthly report, which cuts off on US Letter).
const PAGE_CSS = `
.vvw{overflow-x:clip}
@page{size:auto;margin:8mm}
@media print{
  html,body{background:#fff!important}
  .vvw{display:block!important;min-height:0!important;background:#fff!important}
  .vvw>:not(main),.vvw article>:not(.chart-prose),.chart-prose>:not(.chart-wide){display:none!important}
  .vvw main{max-width:none!important;padding:0!important;margin:0!important}
  .chart-prose{margin:0!important}
  .chart-wide{position:static!important;width:auto!important;margin:0!important;transform:none!important}
  .chart-maker{display:block!important}
  .chart-sheet{position:static!important;width:100%!important;height:calc(100vh - 1mm)!important;box-shadow:none!important;break-inside:avoid}
}`

export default function RamadanChartPage() {
  return (
    <SitePage
      hero={
        <RamadanHero
          title="Make a free Ramadan chart for your child"
          intro="Add a name, choose the goals, and print it for the fridge, ready for Ramadan 2027. There's nothing to sign up for."
        />
      }
      bodyClassName="chart-prose"
    >
      <style dangerouslySetInnerHTML={{ __html: PAGE_CSS }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={jsonLd(DATA)} />
      {/* Wider than the text column, so the form and the chart sit side by side. */}
      <div className="chart-wide lg:relative lg:left-1/2 lg:w-[min(1088px,calc(100vw-64px))] lg:-translate-x-1/2">
        <ChartMaker />
      </div>

      <h2 className="!pt-12">How to use the chart</h2>
      <ul>
        <li>Hang it where your child sees it every day, like the fridge or beside the bed</li>
        <li>Let your child check off each goal themselves. It means more than you doing it</li>
        <li>When the day is done, they color in that day, and the page slowly fills up</li>
        <li>Missed a goal? Leave the circle empty and start fresh tomorrow</li>
      </ul>

      <h2>Keep the goals small</h2>
      <p>
        Two or three goals your child can really finish are better than five they can&apos;t. For
        Quran, a few minutes a day is plenty: our guide to{" "}
        <Link href="/quran-practice-at-home">practicing the Quran at home</Link> has a simple
        routine for each age.
      </p>

      <h2>Questions parents ask</h2>
      {FAQS.map(({ q, a }) => (
        <div key={q}>
          <h3 className="pt-2 text-lg font-bold text-[#2E3A2F]">{q}</h3>
          <p>{a}</p>
        </div>
      ))}

      <div className="!mt-10 rounded-3xl bg-[#2E3A2F] p-6 text-center text-[#F0ECDE] sm:p-8">
        <h2 className="!pt-0 !text-2xl !text-[#F0ECDE]">
          Want your child reading Quran this Ramadan?
        </h2>
        <p className="mt-2 text-[#D8D3C2]">
          One-to-one online classes with a patient teacher, from the first Arabic letters. The first
          class is a free trial.
        </p>
        <WhatsAppButton
          href={`https://wa.me/${SITE.phone.replace("+", "")}?text=${encodeURIComponent("Assalamu Alaikum! I used your Ramadan chart and I'd like to book a free trial class for my child.")}`}
          className="mt-5"
        />
      </div>
    </SitePage>
  )
}
