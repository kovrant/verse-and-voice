import "./globals.css"
import "goey-toast/styles.css"

import type { Metadata, Viewport } from "next"
import localFont from "next/font/local"

import { AppShell } from "@/components/app-shell"
import { GoeyToasterHost } from "@/components/goey-toaster"
import { SidebarVisibilityProvider } from "@/components/sidebar-visibility"
import { ThemeProvider } from "@/components/theme-provider"
import { SITE } from "@/lib/site"

// Self-hosted fonts (via @fontsource, copied into ./fonts) so the app never
// depends on Google Fonts at build/dev time.

// Baloo 2 — headings & brand (rounded, warm). Variable weight, single file.
const heading = localFont({
  src: "./fonts/baloo-2.woff2",
  variable: "--font-heading",
  weight: "500 700",
  display: "swap",
})

// Nunito Sans — body & UI (soft, readable). Variable weight, single file.
const body = localFont({
  src: "./fonts/nunito-sans.woff2",
  variable: "--font-body",
  weight: "400 700",
  display: "swap",
})

// Only the two fonts above are preloaded. The rest (about 760 KB) load when a page
// actually uses them; preloading all 13 files made every page slow on phones.

// Inter — teacher portal UI (NextAdmin's face). Variable weight, Latin subset.
const inter = localFont({
  src: "./fonts/inter.woff2",
  variable: "--font-inter",
  preload: false,
  weight: "100 900",
  display: "swap",
})

// Scheherazade New — the primary Quranic/Arabic face (first in every Arabic
// stack). Arabic subset only: Latin falls through to the next family.
const scheherazade = localFont({
  src: [
    { path: "./fonts/scheherazade-new-arabic-400.woff2", weight: "400", style: "normal" },
    { path: "./fonts/scheherazade-new-arabic-600.woff2", weight: "600", style: "normal" },
    { path: "./fonts/scheherazade-new-arabic-700.woff2", weight: "700", style: "normal" },
  ],
  variable: "--font-scheherazade",
  preload: false,
  display: "swap",
})

// Noto Naskh Arabic — fallback Naskh. Arabic subset only.
const naskh = localFont({
  src: [
    { path: "./fonts/noto-naskh-arabic-400.woff2", weight: "400", style: "normal" },
    { path: "./fonts/noto-naskh-arabic-600.woff2", weight: "600", style: "normal" },
    { path: "./fonts/noto-naskh-arabic-700.woff2", weight: "700", style: "normal" },
  ],
  variable: "--font-naskh",
  preload: false,
  display: "swap",
})

// Amiri — classical Naskh, and the only Arabic face that also carries Latin.
const arabic = localFont({
  src: [
    { path: "./fonts/amiri-latin-400.woff2", weight: "400", style: "normal" },
    { path: "./fonts/amiri-latin-700.woff2", weight: "700", style: "normal" },
    { path: "./fonts/amiri-arabic-400.woff2", weight: "400", style: "normal" },
    { path: "./fonts/amiri-arabic-700.woff2", weight: "700", style: "normal" },
  ],
  variable: "--font-arabic",
  preload: false,
  display: "swap",
})

export const metadata: Metadata = {
  metadataBase: new URL(SITE.url),
  title: { default: `${SITE.title} | ${SITE.name}`, template: `%s | ${SITE.name}` },
  description: SITE.description,
  applicationName: SITE.name,
  openGraph: {
    type: "website",
    siteName: SITE.name,
    locale: "en_US",
    url: "/",
    title: `${SITE.title} | ${SITE.name}`,
    description: SITE.description,
  },
  twitter: { card: "summary_large_image" },
  // Paste the codes from Search Console / Bing Webmaster Tools into Vercel env vars.
  verification: {
    google: process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION,
    other: {
      // Pinterest site claim (public code). Keep it, or the claim can lapse.
      "p:domain_verify": "3cd5c5ec33c3a5cb95b84ac10dc73625",
      ...(process.env.NEXT_PUBLIC_BING_SITE_VERIFICATION && {
        "msvalidate.01": process.env.NEXT_PUBLIC_BING_SITE_VERIFICATION,
      }),
    },
  },
  manifest: "/manifest.json",
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "Verse & Voice",
  },
}

export const viewport: Viewport = {
  themeColor: "#FEF7EC",
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body
        className={`${heading.variable} ${body.variable} ${inter.variable} ${scheherazade.variable} ${naskh.variable} ${arabic.variable} ${body.className}`}
      >
        {/* Set the portal palette (and admin dark mode) before first paint to avoid a flash. */}
        <script
          dangerouslySetInnerHTML={{
            __html: `(function(){try{var p=location.pathname;var portal=(p==='/login'||p==='/welcome'||p==='/faq'||p==='/privacy'||p==='/terms'||p==='/noorani-qaida'||p==='/noorani-qaida-lessons'||p==='/quran-practice-at-home'||p==='/how-long-to-finish-quran'||p==='/online-quran-classes-fees'||p==='/ramadan-chart-for-kids'||p==='/tajweed-for-kids'||p.indexOf('/free-resources')===0||p==='/online-quran-classes-usa'||p==='/online-quran-classes-canada'||p==='/student'||p.indexOf('/student/')===0)?'student':'admin';var d=document.documentElement;d.setAttribute('data-portal',portal);if(localStorage.getItem('qa-dark')==='true'){d.classList.add('dark')}}catch(e){}})()`,
          }}
        />
        <ThemeProvider>
          <SidebarVisibilityProvider>
            <AppShell>{children}</AppShell>
          </SidebarVisibilityProvider>
          <GoeyToasterHost />
        </ThemeProvider>
      </body>
    </html>
  )
}
