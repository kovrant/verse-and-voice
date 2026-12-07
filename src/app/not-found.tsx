"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"

import SiteLayout from "./(site)/layout"

function NotFoundMessage({ site }: { site: boolean }) {
  return (
    <div className="flex flex-col items-center justify-center min-h-[60vh] text-center animate-fade-in-up">
      <div className="relative mb-6">
        <div className={`text-8xl font-bold ${site ? "text-[#2E3A2F]" : "text-foreground"}`}>
          404
        </div>
      </div>
      <h1 className={`text-xl font-bold mb-2 ${site ? "text-[#2E3A2F]" : ""}`}>Page Not Found</h1>
      <p className={`mb-6 max-w-sm ${site ? "text-[#3C4A3D]" : "text-muted-foreground"}`}>
        The page you are looking for does not exist or has been moved.
      </p>
      <Link
        href="/"
        className={
          site
            ? "inline-flex items-center justify-center rounded-full bg-[#E3B04B] px-6 py-3 font-bold !text-[#2E3A2F] !no-underline"
            : "inline-flex items-center justify-center rounded-xl bg-primary text-primary-foreground text-sm font-medium px-6 py-2.5 hover:bg-primary-hover transition-all active:scale-[0.98]"
        }
      >
        Go home
      </Link>
    </div>
  )
}

/** Portal typos keep the app look; any other missing page gets the public website's chrome. */
export default function NotFound() {
  const pathname = usePathname()
  const portal =
    pathname === "/student" ||
    pathname.startsWith("/student/") ||
    pathname === "/teacher" ||
    pathname.startsWith("/teacher/")
  if (portal) return <NotFoundMessage site={false} />
  return (
    <SiteLayout>
      <NotFoundMessage site />
    </SiteLayout>
  )
}
