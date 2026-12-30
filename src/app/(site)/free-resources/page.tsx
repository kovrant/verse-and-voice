import type { Metadata } from "next"
import Image from "next/image"
import Link from "next/link"

import { jsonLd, pageMetadata, SITE } from "@/lib/site"

import { SitePage } from "../prose"

const PATH = "/free-resources"
const DESCRIPTION =
  "Free Islamic resources for kids, made by a Quran teacher: printable dua cards, Surah Al-Fil, a Ramadan chart, the Arabic letters and Qaida lessons, and a home practice guide."

export const metadata: Metadata = pageMetadata(
  "Free Islamic Resources for Kids and Parents",
  DESCRIPTION,
  PATH,
  {
    url: "/images/og-duas-for-kids.jpg",
    alt: "Three printable dua cards for kids from Verse & Voice",
  },
)

/** Add each new resource at the top. */
const RESOURCES = [
  {
    href: "/quran-practice-at-home",
    title: "Quran practice plan maker",
    text: "Choose 5, 10 or 15 minutes for your child's age, start the timer, and print a week to color in.",
    kind: "Make your own",
    image: "/images/og-quran-practice-plan.jpg",
  },
  {
    href: "/free-resources/surah-al-fil",
    title: "Surah Al-Fil for kids",
    text: "Read it, know the story of the elephant, and learn it by heart in 5 days.",
    kind: "PDF to print",
    image: "/images/og-surah-al-fil.jpg",
  },
  {
    href: "/free-resources/duas-for-kids",
    title: "Dua cards for kids",
    text: "12 everyday duas to print, cut out and put up at home, in color or as coloring pages.",
    kind: "PDF to print",
    image: "/images/og-duas-for-kids.jpg",
  },
  {
    href: "/ramadan-chart-for-kids",
    title: "Ramadan chart maker",
    text: "Add your child's name, choose the goals and a design, then print the chart or save it.",
    kind: "Make your own",
    image: "/images/og-ramadan-chart.jpg",
  },
  {
    href: "/noorani-qaida-lessons",
    title: "Arabic letters and Qaida lessons",
    text: "Tap all 29 letters, play the look-alike game, and see what every Noorani Qaida lesson teaches.",
    kind: "Letters and a game",
    image: "/images/og-qaida-letters.jpg",
  },
]

export default function FreeResourcesPage() {
  return (
    <SitePage
      hero={
        <header className="lg:relative lg:left-1/2 lg:w-[min(960px,calc(100vw-64px))] lg:-translate-x-1/2">
          <h1 className="text-balance text-4xl font-bold leading-tight [font-family:var(--font-heading)] sm:text-5xl">
            Free resources for kids and parents
          </h1>
          <p className="mt-4 text-lg text-[#55634F]">
            Things to print, color and read together at home, made by a Quran teacher. They&apos;re
            all free, with nothing to sign up for.
          </p>
        </header>
      }
    >
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={jsonLd({
          "@context": "https://schema.org",
          "@type": "CollectionPage",
          name: "Free resources for kids and parents",
          description: DESCRIPTION,
          url: `${SITE.url}${PATH}`,
          mainEntity: {
            "@type": "ItemList",
            itemListElement: RESOURCES.map((r, i) => ({
              "@type": "ListItem",
              position: i + 1,
              name: r.title,
              url: `${SITE.url}${r.href}`,
            })),
          },
        })}
      />
      <div className="grid gap-6 sm:grid-cols-2 lg:relative lg:left-1/2 lg:w-[min(960px,calc(100vw-64px))] lg:-translate-x-1/2">
        {RESOURCES.map((r, i) => (
          <Link
            key={r.href}
            href={r.href}
            className="group flex flex-col overflow-hidden rounded-3xl bg-white !no-underline shadow-[0_6px_22px_rgba(46,58,47,0.09)] transition-shadow hover:shadow-[0_12px_32px_rgba(46,58,47,0.18)]"
          >
            <Image
              src={r.image}
              alt=""
              width={1200}
              height={630}
              priority={i < 2}
              sizes="(max-width: 640px) 100vw, 470px"
              className="h-auto w-full"
            />
            <div className="p-5">
              <h2 className="!pt-0 !text-2xl group-hover:underline">{r.title}</h2>
              <p className="mt-1 font-normal text-[#3C4A3D]">{r.text}</p>
              <p className="mt-3 text-sm font-semibold text-[#5F6B58]">{r.kind}</p>
            </div>
          </Link>
        ))}
      </div>
    </SitePage>
  )
}
