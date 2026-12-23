import Image from "next/image"

/** Shared chrome for every text page: title, last-updated line and styled prose. */
export function SitePage({
  title = "",
  intro,
  updated,
  bodyClassName = "",
  hero,
  children,
}: {
  title?: string
  intro?: string
  updated?: string
  bodyClassName?: string
  /** Replaces the plain title and intro; must hold the page's h1. */
  hero?: React.ReactNode
  children: React.ReactNode
}) {
  return (
    // Pin heading ink: the global h1–h6 rule uses the portal's --foreground, which
    // turns light when the visitor has dark mode on, but these pages are always cream.
    <article className="[&_h1]:text-[#2E3A2F] [&_h2]:text-[#2E3A2F]">
      {hero ?? (
        <>
          <h1 className="[font-family:var(--font-heading)] text-4xl font-bold leading-tight sm:text-5xl">
            {title}
          </h1>
          {intro && <p className="mt-4 text-lg text-[#55634F]">{intro}</p>}
        </>
      )}
      {updated && <p className="mt-2 text-sm text-[#5F6B58]">Last updated {updated}</p>}
      <div
        className={`mt-8 space-y-4 leading-relaxed [&_a]:font-semibold [&_a]:text-[#56684A] [&_a]:underline [&_h2]:pt-4 [&_h2]:[font-family:var(--font-heading)] [&_h2]:text-2xl [&_h2]:font-bold [&_li]:ml-5 [&_li]:list-disc [&_li]:pl-1 [&_ul]:space-y-1.5 ${bodyClassName}`}
      >
        {children}
      </div>
    </article>
  )
}

/** A real screenshot on a public page: framed, captioned, sized so the page doesn't jump. */
export function SiteFigure({
  src,
  alt,
  caption,
  width,
  height,
  priority = false,
}: {
  src: string
  alt: string
  caption: string
  width: number
  height: number
  priority?: boolean
}) {
  return (
    // Portrait pictures (the report) stay narrow so they don't fill the whole screen.
    <figure className={`!my-8 ${height > width ? "mx-auto max-w-[440px]" : ""}`}>
      <Image
        src={src}
        alt={alt}
        width={width}
        height={height}
        priority={priority}
        sizes={
          height > width ? "(max-width: 768px) 100vw, 440px" : "(max-width: 768px) 100vw, 720px"
        }
        className="h-auto w-full rounded-2xl border border-[#E8DCC4] shadow-[0_8px_24px_rgba(46,58,47,0.12)]"
      />
      <figcaption className="mt-2 text-center text-sm text-[#5F6B58]">{caption}</figcaption>
    </figure>
  )
}
