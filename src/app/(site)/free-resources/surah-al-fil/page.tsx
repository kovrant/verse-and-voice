import type { Metadata } from "next"
import Image from "next/image"
import Link from "next/link"

import { WhatsAppButton } from "@/components/welcome/whatsapp-button"
import { jsonLd, pageMetadata, SITE, TEACHER } from "@/lib/site"
import { AL_FIL_AYAHS, AL_FIL_STORY, BISMILLAH } from "@/lib/surah-al-fil"

import { SitePage } from "../../prose"
import { DownloadButtons } from "../download-buttons"

const PATH = "/free-resources/surah-al-fil"
const DESCRIPTION =
  "Surah Al-Fil for kids: the 5 ayahs in Arabic with how to say them and the meaning, the story of the elephant, and a free PDF to learn it in 5 days."

export const metadata: Metadata = pageMetadata(
  "Surah Al-Fil for Kids: Story, Meaning and Free PDF",
  DESCRIPTION,
  PATH,
  {
    url: "/images/og-surah-al-fil.jpg",
    alt: "Three printed pages about Surah Al-Fil: the five ayahs, the cover with the Kaaba, and the story",
  },
)

const FAQS = [
  {
    q: "What is Surah Al-Fil about?",
    a: "It is about the people of the elephant. Abraha marched to Makkah with an army and an elephant to pull down the Kaaba. Allah made their plan fail and protected the Kaaba.",
  },
  {
    q: "How many ayahs does Surah Al-Fil have?",
    a: "Five short ayahs. It is surah number 105, near the end of the Quran, and its name means The Elephant.",
  },
  {
    q: "How long does it take a child to learn it?",
    a: "Our plan is one ayah a day for five days. Every child is different, so if a day is hard, stay on the same ayah tomorrow.",
  },
  {
    q: "Where does the story come from?",
    a: "The surah itself tells us about the plan, the birds, the stones and the end of the army. The rest is from Tafsir Ibn Kathir. That Allah held the elephant back from Makkah is also in Sahih al-Bukhari 2434.",
  },
  {
    q: "Is the PDF free, and which paper size should I choose?",
    a: "Yes, it is free and there is no sign-up. The main buttons are for US Letter, the usual paper in the USA and Canada. For A4, used in the Gulf, the UK and most other countries, tap A4 paper under the button.",
  },
]

const STRUCTURED_DATA = [
  {
    "@context": "https://schema.org",
    "@type": "LearningResource",
    name: "Surah Al-Fil for kids: read it, understand it, learn it in 5 days",
    description: DESCRIPTION,
    url: `${SITE.url}${PATH}`,
    image: `${SITE.url}/images/og-surah-al-fil.jpg`,
    learningResourceType: "Printable booklet",
    inLanguage: ["en", "ar"],
    isAccessibleForFree: true,
    datePublished: "2026-12-29",
    author: TEACHER,
    publisher: { "@type": "Organization", name: SITE.name, url: SITE.url },
    encoding: ["color", "coloring"].map((v) => ({
      "@type": "MediaObject",
      encodingFormat: "application/pdf",
      contentUrl: `${SITE.url}/downloads/surah-al-fil-${v}-letter.pdf`,
    })),
  },
  {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { name: "Free resources", item: `${SITE.url}/free-resources` },
      { name: "Surah Al-Fil for kids", item: `${SITE.url}${PATH}` },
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

const PAGES = [
  { file: "read", alt: "Page with the five ayahs, how to say them and the meaning" },
  { file: "story", alt: "Page with the story along a winding road, ending at the Kaaba" },
  { file: "lesson", alt: "Page called Nothing is too big for Allah, with a huge footprint" },
  { file: "days", alt: "Page called Learn it in 5 days, with boxes to color for each ayah" },
  { file: "parents", alt: "Page for parents with questions to ask and the sources" },
  { file: "cover-coloring", alt: "The cover as a coloring page, with outlines only" },
]

const AYAH_TINT = ["bg-[#FFF9EE]", "bg-[#F1F6EC]", "bg-[#EAF3F4]", "bg-[#FBF1E4]", "bg-[#F6EEF6]"]

/** A whole printed page, 720×955. */
function PrintedPage({
  file,
  alt,
  className = "",
  priority = false,
}: {
  file: string
  alt: string
  className?: string
  priority?: boolean
}) {
  return (
    <Image
      src={`/images/surah-al-fil/page-${file}.webp`}
      alt={alt}
      width={720}
      height={955}
      priority={priority}
      sizes="(max-width: 640px) 45vw, 300px"
      className={`h-auto rounded-xl shadow-[0_12px_28px_rgba(107,63,51,0.24)] ${className}`}
    />
  )
}

export default function SurahAlFilPage() {
  return (
    <SitePage
      hero={
        // Full width inside the narrow text column.
        <header className="relative left-1/2 -mt-10 w-[100vw] -translate-x-1/2 overflow-hidden bg-gradient-to-b from-[#F0D3CB] to-[#FEF7EC]">
          <div className="mx-auto grid max-w-[1120px] items-center gap-10 px-4 pb-10 pt-10 sm:px-8 lg:grid-cols-[1.05fr_1fr] lg:pb-16 lg:pt-14">
            <div>
              <p className="text-[15px]">
                <Link
                  href="/free-resources"
                  className="font-semibold !text-[#4C5C41] underline underline-offset-2"
                >
                  Free resources
                </Link>
              </p>
              <h1 className="mt-3 text-balance text-4xl font-bold leading-[1.08] [font-family:var(--font-heading)] sm:text-6xl">
                Surah <span className="whitespace-nowrap">Al-Fil</span> for kids
              </h1>
              <p className="mt-4 max-w-[44ch] text-lg text-[#4A5746] sm:text-xl">
                Read the surah, know the story of the elephant, and learn it by heart in 5 days with
                a free PDF to print.
              </p>
              <DownloadButtons file="surah-al-fil" className="mt-7" />
            </div>
            <div className="mx-auto flex w-full max-w-[520px] items-center justify-center gap-4 sm:gap-6">
              <PrintedPage
                file="cover"
                alt="Cover page: Surah Al-Fil, The Elephant, with the Kaaba seen through a paper arch"
                className="w-1/2"
                priority
              />
              <PrintedPage
                file="read"
                alt="The page Read the surah, with one paper card for each ayah"
                className="mt-10 w-[46%]"
                priority
              />
            </div>
          </div>
        </header>
      }
      bodyClassName="!mt-2"
    >
      <script type="application/ld+json" dangerouslySetInnerHTML={jsonLd(STRUCTURED_DATA)} />

      <h2>Read Surah Al-Fil</h2>
      <p>
        Read the Arabic with your child. The English letters only help you start. Surah Al-Fil is
        surah 105, and it has five short ayahs.
      </p>
      <p
        lang="ar"
        dir="rtl"
        className="font-arabic !mt-6 text-center text-[28px] text-[#2E3A2F] sm:text-[32px]"
      >
        {BISMILLAH}
      </p>
      <ol className="space-y-3 [&_li]:!ml-0 [&_li]:!list-none [&_li]:!pl-5">
        {AL_FIL_AYAHS.map((a, i) => (
          <li
            key={a.say}
            className={`rounded-3xl px-5 py-5 text-center shadow-[0_6px_18px_rgba(107,63,51,0.12)] ${AYAH_TINT[i]}`}
          >
            <p className="text-sm font-bold text-[#8A5A1C]">Ayah {i + 1}</p>
            <p
              lang="ar"
              dir="rtl"
              className="font-arabic text-[30px] text-[#2E3A2F] sm:text-[38px]"
            >
              {a.arabic}
            </p>
            <p className="font-bold text-[#2F6F6C]">{a.say}</p>
            <p className="mt-1 text-[#3C4A3D]">{a.meaning}</p>
          </li>
        ))}
      </ol>

      <h2 className="!pt-10">The story of the elephant</h2>
      <p>
        This happened near Makkah long ago. Many scholars say it was the year the Prophet Muhammad,
        peace be upon him, was born.
      </p>
      <ol className="!mt-6 space-y-5 [&_li]:!ml-0 [&_li]:!list-none [&_li]:!pl-0">
        {AL_FIL_STORY.map((text, i) => (
          <li key={text} className="flex items-center gap-5">
            <Image
              src={`/images/surah-al-fil/story-${i + 1}.webp`}
              alt=""
              width={220}
              height={220}
              sizes="110px"
              className="h-[92px] w-[92px] shrink-0 rounded-full bg-white p-1 shadow-[0_6px_16px_rgba(107,63,51,0.22)] sm:h-[110px] sm:w-[110px]"
            />
            <p className="text-lg">{text}</p>
          </li>
        ))}
      </ol>
      <p className="text-[15px] text-[#5F6B58]">
        The surah tells us about the plan, the birds, the stones and the end of the army. The rest
        of the story is from Tafsir Ibn Kathir.
      </p>

      <h2 className="!pt-10">What your child can take from it</h2>
      <p>
        The elephant was huge and the stones were small, but Allah decides what happens. When
        something feels too big for your child, they can ask Allah to help them.
      </p>
      <p>
        Tonight, find a small stone together. Let your child hold it in their hand and tell someone
        at home the story.
      </p>

      <h2 className="!pt-10">What is in the PDF</h2>
      <p>
        Six pages, in color or as coloring pages: a cover for your child&apos;s name, the surah, the
        story, what we learn from it, a 5-day plan to put on the wall, and a page for parents.
      </p>
      <div className="!mt-6 grid grid-cols-2 gap-4 sm:grid-cols-3 sm:gap-6 lg:relative lg:left-1/2 lg:w-[min(960px,calc(100vw-64px))] lg:-translate-x-1/2">
        {PAGES.map((p) => (
          <PrintedPage key={p.file} {...p} className="w-full" />
        ))}
      </div>
      <DownloadButtons file="surah-al-fil" className="!mt-8 justify-center" />

      <h2 className="!pt-10">How to learn it in 5 days</h2>
      <ul>
        <li>Take one new ayah a day, and start with the ayahs your child already knows</li>
        <li>Listen first, then read it together, then say it without looking</li>
        <li>Say the ayahs from the days before, every day</li>
        <li>Your child colors one shape for each step, so they can see how far they are</li>
        <li>Keep the pages clean and off the floor, because they have the Quran on them</li>
      </ul>
      <p>
        There are more ideas in our guide to{" "}
        <Link href="/quran-practice-at-home">practicing the Quran at home</Link>, and 12 everyday
        duas on our <Link href="/free-resources/duas-for-kids">free dua cards</Link>.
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
          Want a teacher to listen to your child read it?
        </h2>
        <p className="mt-2 text-[#D8D3C2]">
          In our one-to-one online classes, children learn short surahs and everyday duas alongside
          their Quran lesson. The first class is a free trial.
        </p>
        <WhatsAppButton
          href={`https://wa.me/${SITE.phone.replace("+", "")}?text=${encodeURIComponent("Assalamu Alaikum! I found your Surah Al-Fil pages and I'd like to book a free trial class for my child.")}`}
          className="mt-5"
        />
      </div>
    </SitePage>
  )
}
