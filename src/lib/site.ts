import type { Metadata } from "next"

import { CONTACT } from "@/components/welcome/welcome-data"

/**
 * Public-website facts shared by metadata, the sitemap, structured data and the
 * policy pages. Keep claims here true: search engines and AI answers quote them.
 */
export const SITE = {
  url: "https://versenvoice.com",
  name: "Verse & Voice",
  title: "Online Quran Classes for Kids & Teens",
  description:
    "Live one-to-one online Quran classes for kids and teens in the USA, Canada and the Gulf: Noorani Qaida, tajweed, short surahs and namaz. Free trial class.",
  /** E.164, the WhatsApp number in CONTACT.whatsapp. */
  phone: "+923310438768",
  // ponytail: no public mailbox yet; policy pages point to WhatsApp until one exists.
  email: "",
  sameAs: [
    CONTACT.instagram,
    CONTACT.facebook,
    "https://www.pinterest.com/versenvoice/",
    "https://theummah.io/resources/businesses/?biz=verse-voice",
  ],
  // Priority markets: North America (teacher's morning = their evening) and the Gulf (strong currencies).
  areaServed: ["US", "CA", "BH", "KW", "QA", "AE", "OM", "SA", "GB"],
  updated: "2026-12-31",
} as const

/** The teacher, as structured data. The shared @id tells search engines it is one person on every page. */
export const TEACHER = {
  "@type": "Person",
  "@id": `${SITE.url}/#teacher`,
  name: "Hafiz Yasir Amjad",
  jobTitle: "Quran teacher",
} as const

/** Public, indexable pages. The sitemap is built from this list. */
export const PUBLIC_PAGES = [
  { path: "/", priority: 1 },
  { path: "/faq", priority: 0.8 },
  { path: "/noorani-qaida", priority: 0.8 },
  { path: "/noorani-qaida-lessons", priority: 0.7 },
  { path: "/quran-practice-at-home", priority: 0.7 },
  { path: "/how-long-to-finish-quran", priority: 0.7 },
  { path: "/online-quran-classes-fees", priority: 0.8 },
  { path: "/ramadan-chart-for-kids", priority: 0.8 },
  { path: "/free-resources", priority: 0.7 },
  { path: "/free-resources/surah-al-fil", priority: 0.8 },
  { path: "/free-resources/duas-for-kids", priority: 0.8 },
  { path: "/tajweed-for-kids", priority: 0.8 },
  { path: "/online-quran-classes-usa", priority: 0.8 },
  { path: "/online-quran-classes-canada", priority: 0.8 },
  { path: "/privacy", priority: 0.3 },
  { path: "/terms", priority: 0.3 },
] as const

export const COURSES = [
  {
    name: "Noorani Qaida for Kids",
    description:
      "Arabic letters, sounds and joining, lesson by lesson, until a child can read the Quran on their own.",
  },
  {
    name: "Quran Reading with Tajweed",
    description:
      "One-to-one reading from the mushaf, para by para, with the teacher correcting pronunciation and tajweed live.",
  },
  {
    name: "Short Surahs and Duas",
    description:
      "Memorising short surahs and everyday duas, with the teacher tracking each one until it is learned.",
  },
  {
    name: "Namaz (Salah) for Kids",
    description: "How to pray, step by step, with pictures and audio for every part of the prayer.",
  },
] as const

export function jsonLd(data: object) {
  return { __html: JSON.stringify(data).replace(/</g, "\\u003c") }
}

/**
 * Metadata for a public page. Next.js replaces the root openGraph wholesale, so
 * without this every page shared on WhatsApp/Facebook showed the homepage card.
 * Keep descriptions ≤155 characters: Google cuts longer ones.
 */
export function pageMetadata(
  title: string,
  description: string,
  path: string,
  /** A 1200×630 link-preview picture for this page; defaults to the site card. */
  image?: { url: string; alt: string },
): Metadata {
  return {
    title,
    description,
    alternates: { canonical: path },
    openGraph: {
      type: "website",
      siteName: SITE.name,
      locale: "en_US",
      url: path,
      title: `${title} | ${SITE.name}`,
      description,
      // The root opengraph-image file is dropped once a page sets openGraph, so name it.
      images: [
        {
          url: image?.url ?? "/opengraph-image",
          width: 1200,
          height: 630,
          alt: image?.alt ?? SITE.name,
        },
      ],
    },
  }
}
