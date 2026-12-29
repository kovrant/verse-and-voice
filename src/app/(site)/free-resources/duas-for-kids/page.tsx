import type { Metadata } from "next"
import Image from "next/image"
import Link from "next/link"

import { WhatsAppButton } from "@/components/welcome/whatsapp-button"
import { DUA_CARDS } from "@/lib/dua-cards"
import { jsonLd, pageMetadata, SITE, TEACHER } from "@/lib/site"

import { SitePage } from "../../prose"
import { DownloadButtons } from "../download-buttons"

const PATH = "/free-resources/duas-for-kids"
const DESCRIPTION =
  "12 everyday duas for kids to print and cut out: Arabic, how to say it, the meaning and the hadith reference. Free PDF in color or as coloring pages."

export const metadata: Metadata = pageMetadata(
  "Duas for Kids: 12 Free Printable Dua Cards (PDF)",
  DESCRIPTION,
  PATH,
  {
    url: "/images/og-duas-for-kids.jpg",
    alt: "Three printable dua cards for kids: a cover called Duas through your day, After waking up, and Laylatul Qadr",
  },
)

const FAQS = [
  {
    q: "Are the dua cards free?",
    a: "Yes. There is nothing to pay and no sign-up. Print as many as you like for your home, your class or your masjid.",
  },
  {
    q: "Where do the duas come from?",
    a: "Eleven are from hadith and one, Rabbi zidni ilma, is from the Quran. The reference is on every card. Where a common dua is graded weak, we chose a better supported one, such as the after-eating dua in Jami at-Tirmidhi 3458.",
  },
  {
    q: "Which dua should my child learn first?",
    a: "Start with a short one your child needs every day: Bismillah before eating, or Allahumma bismika amutu wa ahya before sleeping. When they say it without looking, add the next.",
  },
  {
    q: "What if I don't have a color printer?",
    a: "Print the coloring pages. They have the same duas, use very little ink, and your child can color the pictures.",
  },
  {
    q: "Which paper size should I choose?",
    a: "The main buttons are for US Letter, the usual paper in the USA and Canada. For A4, used in the Gulf, the UK and most other countries, tap A4 paper under the button.",
  },
]

const STRUCTURED_DATA = [
  {
    "@context": "https://schema.org",
    "@type": "LearningResource",
    name: "Duas through your day: 12 printable dua cards for kids",
    description: DESCRIPTION,
    url: `${SITE.url}${PATH}`,
    image: `${SITE.url}/images/og-duas-for-kids.jpg`,
    learningResourceType: "Printable cards",
    inLanguage: ["en", "ar"],
    isAccessibleForFree: true,
    datePublished: "2026-12-28",
    author: TEACHER,
    publisher: { "@type": "Organization", name: SITE.name, url: SITE.url },
    encoding: ["color", "coloring"].map((v) => ({
      "@type": "MediaObject",
      encodingFormat: "application/pdf",
      contentUrl: `${SITE.url}/downloads/duas-for-kids-${v}-letter.pdf`,
    })),
  },
  {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { name: "Free resources", item: `${SITE.url}/free-resources` },
      { name: "Duas for kids", item: `${SITE.url}${PATH}` },
    ].map((x, i) => ({ "@type": "ListItem", position: i + 1, ...x })),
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

/** A whole printed page, 720×955. */
function PrintedPage({ file, alt, className }: { file: string; alt: string; className: string }) {
  return (
    <Image
      src={`/images/duas/page-${file}.webp`}
      alt={alt}
      width={720}
      height={955}
      priority={!file.includes("leaving")}
      sizes="(max-width: 640px) 45vw, 300px"
      className={`h-auto rounded-xl shadow-[0_12px_28px_rgba(80,50,20,0.22)] ${className}`}
    />
  )
}

export default function DuasForKidsPage() {
  return (
    <SitePage
      hero={
        // Full width inside the narrow text column.
        <header className="relative left-1/2 -mt-10 w-[100vw] -translate-x-1/2 overflow-hidden bg-gradient-to-b from-[#FCE6CC] to-[#FEF7EC]">
          <div className="mx-auto grid max-w-[1120px] items-center gap-10 px-4 pb-10 pt-10 sm:px-8 lg:grid-cols-[1.05fr_1fr] lg:pb-16 lg:pt-14">
            <div>
              <p className="text-[15px]">
                <Link
                  href="/free-resources"
                  className="font-semibold !text-[#56684A] underline underline-offset-2"
                >
                  Free resources
                </Link>
              </p>
              <h1 className="mt-3 text-balance text-4xl font-bold leading-[1.08] [font-family:var(--font-heading)] sm:text-6xl">
                Free printable dua cards for kids
              </h1>
              <p className="mt-4 max-w-[46ch] text-lg text-[#4A5746] sm:text-xl">
                12 duas for the moments your child lives every day. Print them, cut them out, and
                put each one where it is said.
              </p>
              <DownloadButtons file="duas-for-kids" className="mt-7" />
            </div>
            <div className="relative mx-auto flex w-full max-w-[520px] items-center justify-center py-4">
              <PrintedPage
                file="waking"
                alt="Printed dua card: After waking up"
                className="-mr-[12%] w-[38%] -rotate-6"
              />
              <PrintedPage
                file="cover"
                alt="Cover page: Duas through your day, with a space for the child's name"
                className="relative z-10 w-[46%]"
              />
              <PrintedPage
                file="qadr"
                alt="Printed dua card: Laylatul Qadr"
                className="-ml-[12%] w-[38%] rotate-6"
              />
            </div>
          </div>
        </header>
      }
      bodyClassName="!mt-2"
    >
      <script type="application/ld+json" dangerouslySetInnerHTML={jsonLd(STRUCTURED_DATA)} />

      <div className="lg:relative lg:left-1/2 lg:w-[min(1056px,calc(100vw-64px))] lg:-translate-x-1/2">
        <h2>The 12 duas</h2>
        <p className="mt-2">
          You can read them all here too, on your phone, with your child beside you.
        </p>
      </div>
      <div className="!mt-6 grid gap-6 sm:grid-cols-2 lg:relative lg:left-1/2 lg:w-[min(1056px,calc(100vw-64px))] lg:-translate-x-1/2 lg:grid-cols-3">
        {DUA_CARDS.map((d) => (
          <section
            key={d.id}
            id={d.id}
            className="flex scroll-mt-24 flex-col overflow-hidden rounded-3xl bg-white shadow-[0_6px_22px_rgba(46,58,47,0.09)]"
          >
            <Image
              src={`/images/duas/${d.id}.webp`}
              alt={`${d.title} dua in Arabic: ${d.arabic}`}
              width={1100}
              height={739}
              sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 340px"
              className="h-auto w-full"
            />
            <div className="flex flex-1 flex-col p-5">
              <h3 className="text-[22px] font-bold leading-tight text-[#2E3A2F] [font-family:var(--font-heading)]">
                {d.title}
              </h3>
              <p className="mt-2 font-bold leading-snug text-[#A34B2E]">{d.say}</p>
              <p className="mt-2 leading-snug text-[#3C4A3D]">{d.meaning}</p>
              <p className="mt-auto pt-3 text-sm text-[#5F6B58]">{d.ref}</p>
            </div>
          </section>
        ))}
      </div>

      <h2 className="!pt-12">Color them in, or print them in color</h2>
      <p>
        Both files have the same 12 duas, a cover for your child&apos;s name and a page for parents.
        Every card has a dotted line to cut along, and a row of patches: your child colors one each
        day they say the dua.
      </p>
      <div className="!mt-6 flex items-center justify-center gap-4 sm:gap-8">
        <PrintedPage
          file="leaving"
          alt="The Leaving the house dua card in color"
          className="w-[46%] max-w-[300px]"
        />
        <PrintedPage
          file="leaving-coloring"
          alt="The same card as a coloring page, with outlines only"
          className="w-[46%] max-w-[300px]"
        />
      </div>
      <DownloadButtons file="duas-for-kids" className="!mt-8 justify-center" />

      <h2 className="!pt-10">How to use the cards</h2>
      <ul>
        <li>Start with one dua. Add the next when your child says it without looking</li>
        <li>Put the card where the dua is said, so the place does the reminding</li>
        <li>Keep the bathroom cards on the wall outside the door, never inside</li>
        <li>Say it together, reading the Arabic. The English letters only help you start</li>
      </ul>
      <p>
        For Ramadan, there is also a{" "}
        <Link href="/ramadan-chart-for-kids">free Ramadan chart with your child&apos;s name</Link>.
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
          Want a teacher to listen to your child say them?
        </h2>
        <p className="mt-2 text-[#D8D3C2]">
          In our one-to-one online classes, children learn short surahs and everyday duas alongside
          their Quran lesson. The first class is a free trial.
        </p>
        <WhatsAppButton
          href={`https://wa.me/${SITE.phone.replace("+", "")}?text=${encodeURIComponent("Assalamu Alaikum! I found your dua cards and I'd like to book a free trial class for my child.")}`}
          className="mt-5"
        />
      </div>
    </SitePage>
  )
}
