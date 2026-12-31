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
  sections: {
    heading: string
    body?: string
    points?: string[]
    /** e.g. class times by time zone. A first cell "Label\nsub-line" shows the sub-line small beneath. */
    table?: { caption: string; head: string[]; rows: string[][] }
    figure?: Figure
  }[]
  faqs: { q: string; a: string }[]
  /** A real portal screenshot shown after the first section; also the Course image. */
  image?: Figure
  /** The other course pages, linked under "Where your child goes next". */
  related?: { href: string; label: string; text: string }[]
  /** Country pages: their own WhatsApp greeting, and the Offer's region and currency. */
  whatsappText?: string
  region?: { country: string; currency: string }
  /** Country pages: the starting fee under the trial button. [text, /fees link] */
  feeLine?: [string, string]
}

/** WhatsApp chat with a greeting that names the course, so the teacher knows the page. */
function whatsappFor(course: Course) {
  const text =
    course.whatsappText ??
    `Assalamu Alaikum! I'd like to book a free trial ${course.courseName} class with Verse & Voice for my child.`
  return `https://wa.me/${SITE.phone.replace("+", "")}?text=${encodeURIComponent(text)}`
}

/**
 * One course landing page (Noorani Qaida, Tajweed…) aimed at a search phrase.
 * Every sentence must stay true: FAQ answers are quoted in FAQPage structured data.
 */
export function CoursePage({ course }: { course: Course }) {
  const wa = whatsappFor(course)
  const data = [
    {
      "@context": "https://schema.org",
      "@type": "Course",
      name: course.courseName,
      description: course.description,
      url: `${SITE.url}${course.path}`,
      ...(course.image ? { image: `${SITE.url}${course.image.src}` } : {}),
      provider: { "@type": "EducationalOrganization", name: SITE.name, url: SITE.url },
      offers: {
        "@type": "Offer",
        category: "Free trial class",
        price: 0,
        priceCurrency: course.region?.currency ?? "USD",
        ...(course.region
          ? { eligibleRegion: { "@type": "Country", name: course.region.country } }
          : {}),
      },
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
      {course.feeLine && (
        <p>
          {course.feeLine[0]} <Link href={course.feeLine[1]}>See the fees</Link>.
        </p>
      )}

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
          {s.table && (
            <div className="mt-4 overflow-x-auto rounded-2xl border border-[#E8DCC4] bg-white/70">
              <table className="w-full text-left text-[15px]">
                <caption className="px-4 pt-3 text-left text-sm text-[#6B7F5B]">
                  {s.table.caption}
                </caption>
                <thead>
                  <tr className="border-b border-[#E8DCC4]">
                    {s.table.head.map((h) => (
                      <th key={h} scope="col" className="px-4 py-2 font-bold text-[#2E3A2F]">
                        {h}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {s.table.rows.map((r) => (
                    <tr key={r[0]} className="border-b border-[#F0E8D6] last:border-0">
                      {r.map((c, j) =>
                        j === 0 ? (
                          <th
                            key={j}
                            scope="row"
                            className="px-4 py-2 font-semibold text-[#2E3A2F]"
                          >
                            {c.split("\n")[0]}
                            <span className="block text-sm font-normal text-[#6B7F5B]">
                              {c.split("\n")[1]}
                            </span>
                          </th>
                        ) : (
                          <td key={j} className="whitespace-nowrap px-4 py-2 text-[#3C4A3D]">
                            {c}
                          </td>
                        ),
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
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
          or go back to the{" "}
          <Link href="/" className="!text-[#E3B04B]">
            homepage
          </Link>
          .
        </p>
      </div>
    </SitePage>
  )
}
