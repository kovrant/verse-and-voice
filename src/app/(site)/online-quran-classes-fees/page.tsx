import type { Metadata } from "next"
import Link from "next/link"

import { FEES } from "@/lib/fees"
import { jsonLd, pageMetadata, SITE } from "@/lib/site"

import { SitePage } from "../prose"
import { FeePicker } from "./fee-picker"

const PATH = "/online-quran-classes-fees"
const DESCRIPTION =
  "Monthly fees for one-to-one online Quran classes for kids in the USA, Canada and the UK, for 3 or 5 classes a week. No registration fee. Free trial first."

export const metadata: Metadata = pageMetadata(
  "Online Quran Classes for Kids: Fees and Prices",
  DESCRIPTION,
  PATH,
)

const list = (key: "three" | "five") =>
  FEES.map((f) => `${f.symbol}${f[key]} in ${f.place}`)
    .join(", ")
    .replace(/, ([^,]*)$/, " and $1")

const FAQS = [
  {
    q: "How much do online Quran classes for kids cost per month?",
    a: `At Verse & Voice, 3 classes a week cost ${list("three")}. 5 classes a week cost ${list("five")}. This is the monthly fee per child for one-to-one classes of 30 minutes. Families in the Gulf and other countries can ask for the fee in their own currency.`,
  },
  {
    q: "Should my child take 3 or 5 classes a week?",
    a: "Five is better if your week allows it, because the lesson stays fresh from one day to the next. Three is a good start for a busy family, with a few minutes of practice at home on the other days. With 5 classes a week the Noorani Qaida usually takes about 6 to 9 months, and with 3 closer to a year.",
  },
  {
    q: "Are there any other charges?",
    a: "No. There is no registration fee, and you don't need to buy the Qaida book, because its pages are shown on your child's screen in class.",
  },
  {
    q: "When do we pay?",
    a: "Your child has the free trial first, for 1 or 2 days. If you decide to continue, the fee is paid each month in advance, in your own currency.",
  },
]

const STRUCTURED_DATA = [
  {
    "@context": "https://schema.org",
    "@type": "Service",
    name: "One-to-one online Quran classes for kids",
    serviceType: "Online Quran classes",
    description: DESCRIPTION,
    url: `${SITE.url}${PATH}`,
    provider: {
      "@id": `${SITE.url}/#organization`,
      "@type": "EducationalOrganization",
      name: SITE.name,
    },
    offers: FEES.flatMap((f) =>
      ([3, 5] as const).map((classes) => ({
        "@type": "Offer",
        name: `${classes} classes a week, ${f.name}`,
        eligibleRegion: { "@type": "Country", name: f.name },
        priceSpecification: {
          "@type": "UnitPriceSpecification",
          price: classes === 3 ? f.three : f.five,
          priceCurrency: f.currency,
          unitCode: "MON",
        },
      })),
    ),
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

export default function FeesPage() {
  return (
    <SitePage
      title="Fees for online Quran classes"
      intro="Choose your country to see the monthly fee. Your child has a free trial first, so you can decide after meeting the teacher."
    >
      <script type="application/ld+json" dangerouslySetInnerHTML={jsonLd(STRUCTURED_DATA)} />
      <FeePicker />

      <h2>What the fee includes</h2>
      <ul>
        <li>One-to-one classes: one teacher, one child, live and by voice</li>
        <li>The same teacher every time: Hafiz Yasir Amjad, who has taught the Quran since 2016</li>
        <li>
          Your child&apos;s own login to the kids&apos; portal, where the page follows the teacher
        </li>
        <li>
          A <Link href="/faq">one-page progress report</Link> each month
        </li>
        <li>Class times agreed with you, in your own time zone</li>
      </ul>

      <h2>Questions about fees</h2>
      {FAQS.map(({ q, a }) => (
        <div key={q}>
          <h3 className="pt-2 text-lg font-bold text-[#2E3A2F]">{q}</h3>
          <p>{a}</p>
        </div>
      ))}
      <p>
        See also <Link href="/how-long-to-finish-quran">how long it takes to finish the Quran</Link>{" "}
        and our <Link href="/terms">terms</Link> for missed classes and stopping.
      </p>
    </SitePage>
  )
}
