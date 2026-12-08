import Link from "next/link"

import { WhatsAppButton } from "@/components/welcome/whatsapp-button"
import { jsonLd, SITE } from "@/lib/site"

import { SiteFigure, SitePage } from "./prose"

type Figure = { src: string; alt: string; caption: string; width: number; height: number }

export interface Course {
  path: string
  /** h1: the search words parents type. */
  title: string
  intro: string
  /** Name used in the WhatsApp greeting and Course structured data. */
  courseName: string
  description: string
  sections: { heading: string; body?: string; points?: string[]; figure?: Figure }[]
  faqs: { q: string; a: string }[]
  /** A real portal screenshot shown after the first section; also the Course image. */
  image?: Figure
  /** The other course pages, linked under "Where your child goes next". */
  related?: { href: string; label: string; text: string }[]
}

/** WhatsApp chat with a greeting that names the course, so the teacher knows the page. */
function whatsappFor(courseName: string) {
  const text = `Assalamu Alaikum! I'd like to book a free trial ${courseName} class with Verse & Voice for my child.`
  return `https://wa.me/${SITE.phone.replace("+", "")}?text=${encodeURIComponent(text)}`
}

/**
 * One course landing page (Noorani Qaida, Tajweed…) aimed at a search phrase.
 * Every sentence must stay true: FAQ answers are quoted in FAQPage structured data.
 */
export function CoursePage({ course }: { course: Course }) {
  const wa = whatsappFor(course.courseName)
  const data = [
    {
      "@context": "https://schema.org",
      "@type": "Course",
      name: course.courseName,
      description: course.description,
      url: `${SITE.url}${course.path}`,
      ...(course.image ? { image: `${SITE.url}${course.image.src}` } : {}),
      provider: { "@type": "EducationalOrganization", name: SITE.name, url: SITE.url },
      offers: { "@type": "Offer", category: "Free trial class", price: 0, priceCurrency: "USD" },
      hasCourseInstance: {
        "@type": "CourseInstance",
        courseMode: "online",
        courseWorkload: "PT30M",
      },
    },
    {
      "@context": "https://schema.org",
      "@type": "FAQPage",
      mainEntity: course.faqs.map(({ q, a }) => ({
        "@type": "Question",
        name: q,
        acceptedAnswer: { "@type": "Answer", text: a },
      })),
    },
  ]

  return (
    <SitePage title={course.title} intro={course.intro}>
      <script type="application/ld+json" dangerouslySetInnerHTML={jsonLd(data)} />
      <WhatsAppButton href={wa} />

      {course.sections.map((s, i) => (
        <section key={s.heading}>
          <h2>{s.heading}</h2>
          {s.body && <p className="mt-2">{s.body}</p>}
          {s.points && (
            <ul className="mt-3">
              {s.points.map((p) => (
                <li key={p}>{p}</li>
              ))}
            </ul>
          )}
          {i === 0 && course.image && <SiteFigure {...course.image} />}
          {s.figure && <SiteFigure {...s.figure} />}
        </section>
      ))}

      {course.related && course.related.length > 0 && (
        <section>
          <h2>Where your child goes next</h2>
          <ul className="mt-3">
            {course.related.map((r) => (
              <li key={r.href}>
                <Link href={r.href}>{r.label}</Link>: {r.text}
              </li>
            ))}
          </ul>
        </section>
      )}

      <h2>Questions parents ask</h2>
      <div className="space-y-3">
        {course.faqs.map(({ q, a }) => (
          <div key={q} className="rounded-2xl border border-[#E8DCC4] bg-white/70 px-5 py-4">
            <h3 className="[font-family:var(--font-heading)] text-lg font-bold text-[#2E3A2F]">
              {q}
            </h3>
            <p className="mt-2 text-[#3C4A3D]">{a}</p>
          </div>
        ))}
      </div>

      <div className="mt-10 rounded-3xl bg-[#2E3A2F] p-6 text-center text-[#F0ECDE] sm:p-8">
        <h2 className="!pt-0 !text-2xl !text-[#F0ECDE]">Start with a free class</h2>
        <p className="mt-2 text-[#D8D3C2]">
          Say salaam on WhatsApp with your child&apos;s age and the times that suit you.
        </p>
        <WhatsAppButton href={wa} className="mt-5" />
        <p className="mt-4 text-sm text-[#D8D3C2]">
          More answers in the{" "}
          <Link href="/faq" className="!text-[#E3B04B]">
            parent FAQ
          </Link>{" "}
          or see{" "}
          <Link href="/" className="!text-[#E3B04B]">
            how a class works
          </Link>
          .
        </p>
      </div>
    </SitePage>
  )
}
