---
type: architecture
title: "SEO, GEO and the Public Text Pages"
description: "How versenvoice.com is made findable: shared site facts, metadata, sitemap/robots/llms.txt, JSON-LD, the OG card, noindex on the portals, Vercel Web Analytics, and the /faq, /privacy and /terms pages."
status: stable
verified: true
sources:
  - "src/lib/site.ts"
  - "src/app/layout.tsx"
  - "src/app/robots.ts"
  - "src/app/sitemap.ts"
  - "src/app/opengraph-image.tsx"
  - "public/llms.txt"
  - "src/app/welcome/page.tsx"
  - "src/app/(site)/layout.tsx"
  - "src/components/welcome/site-chrome.tsx"
  - "src/app/(site)/prose.tsx"
  - "src/app/(site)/faq/page.tsx"
  - "src/app/(site)/privacy/page.tsx"
  - "src/app/(site)/terms/page.tsx"
  - "src/middleware.ts"
  - "next.config.js"
tags:
  - seo
  - marketing
  - landing
  - analytics
  - legal
---

# SEO, GEO and the Public Text Pages

The public website is `/` (the [welcome page](public-welcome-page.md)) plus the text pages in the `src/app/(site)` route group: `/faq`, `/privacy`, `/terms` and the course pages `/noorani-qaida` and `/tajweed-for-kids`, and the country pages `/online-quran-classes-usa` and `/online-quran-classes-canada`, and the parent guides `/noorani-qaida-lessons`, `/quran-practice-at-home` and `/how-long-to-finish-quran`, and `/online-quran-classes-fees`, and the free tool `/ramadan-chart-for-kids`, and `/free-resources` with one page per resource under it (first: `/free-resources/duas-for-kids`). Everything else is a private portal and is kept out of search.

## Single source of facts

`src/lib/site.ts` holds `SITE` (URL, name, title, description, phone, social links, countries served, last-updated date), `PUBLIC_PAGES` (drives the sitemap) and `COURSES` (drives Course JSON-LD). **Every claim there is quoted by search engines and AI answers, so it must be true.** The FAQ answers in `faq/page.tsx` are also emitted verbatim as `FAQPage` JSON-LD, and `public/llms.txt` restates the key facts for AI crawlers; change all three together.

## What serves what

| URL | Source | Notes |
|---|---|---|
| `/robots.txt` | `app/robots.ts` | Allows everything except `/api/` and `/auth/`; AI crawlers are allowed on purpose (GEO). |
| `/sitemap.xml` | `app/sitemap.ts` | Built from `PUBLIC_PAGES`; `lastModified` is `SITE.updated`. |
| `/llms.txt` | `public/llms.txt` | Plain-language summary for LLM crawlers. |
| `/opengraph-image` | `app/opengraph-image.tsx` | 1200×630 link-preview card for WhatsApp/Facebook/search, inherited by every route. |
| `/` | `welcome/page.tsx` | Canonical `/` (the page is also reachable at `/welcome`), `EducationalOrganization` + `WebSite` + `Course` JSON-LD. |
| `/noorani-qaida` `/tajweed-for-kids` | `(site)/*/page.tsx` + `(site)/course-page.tsx` | Course landing pages aimed at one search phrase each. Content is a `Course` object (sections + FAQs); `CoursePage` emits `Course` + `FAQPage` JSON-LD and a WhatsApp link whose greeting names the course. Facts come from the owner: children join from about 4 and most start the Qaida at about 5; tajweed rules get easy kid names first, real names once reading the Quran. No hifz page: hifz is not offered. A new public page must be added to `PUBLIC_PATHS` (middleware), `SITE_PAGES` (theme-provider), the layout first-paint script, `PUBLIC_PAGES` and the footer. |
| `/online-quran-classes-usa` `/online-quran-classes-canada` | same `CoursePage` | Country landing pages (USA + Canada are the first markets). Each must carry content only it has, or Google treats it as a doorway page: a class-time table by time zone (example slot 5:00 am PKT, a real slot), the daylight-saving shift (PKT has none; Arizona, Saskatchewan and, since November 2026, BC, Alberta and Manitoba don't change; Quebec may stop in 2027, so recheck before each March and November), and country FAQs. The Canada page was rewritten 2026-12-25 because Google left it out of the index and about 69% of its text matched the USA page; its Ramadan 2027 section needs new dates and sunsets each year. `region` sets the Offer's `eligibleRegion` and currency; `whatsappText` names the country in the greeting. |
| `/noorani-qaida-lessons` | own page on `SitePage` + `letters.tsx`, `look-alike-game.tsx`, `lesson-path.tsx` | The 29 letters to tap, with texts from the class cards in `src/lib/qaida-cards.ts`, colored by look-alike family (`src/lib/qaida-families.ts`); a five-round look-alike game that never marks a wrong tap as lost; the 12 lessons as four paths. No sound yet: only the teacher's own recordings may be added, never a computer voice. Below them the parent guide (Article + FAQPage JSON-LD, author Hafiz Yasir Amjad): every Qaida lesson in book order with an Arabic example, common sticking points and how to help at home. Uses no lesson numbers, because printed editions number them differently. Answers new questions; must not repeat the `/noorani-qaida` FAQs, or the two pages compete. |
| `/quran-practice-at-home` | own page on `SitePage` + `practice-planner.tsx` | Practice plan maker (WebApplication): age, reading and minutes give four revision steps (words and minutes in `src/lib/practice-plan.ts`), drawn as one four-color ring in the plan, the full-screen timer and the printable week. A step never ends by itself; the child taps Next. Below it the parent guide (Article + FAQPage, author Hafiz Yasir Amjad): daily practice minutes by age, building the habit, what to practise (the last lesson, not ahead), helping without reading Arabic, and keeping the teacher informed. Uses US spelling "practice" (US is the first market). Linked from the lessons guide, the USA/Canada related links and the footer. |
| `/how-long-to-finish-quran` | own page on `SitePage` | Parent guide (Article + FAQPage, author Hafiz Yasir Amjad) that answers in its first line: 2½ to 4 years from the first letter, for 5 classes a week. Every number is the owner's own (31 Dec 2026): Qaida 6 to 9 months, first reading 2 to 3 years, second 2 to 2½ years, 15 students finished. The finisher count is also on the homepage, FAQ, USA page, Tajweed page and `llms.txt`: change all six together. The Qaida time must match the `/noorani-qaida` FAQ. A slow reader stays on the Quran and recalls the rule there; never advise repeating the whole Qaida. |
| `/online-quran-classes-fees` | own page on `SitePage` + `fee-picker.tsx` | Fees per child by country (Service offers + FAQPage JSON-LD). `src/lib/fees.ts` holds the owner's prices and also feeds the FAQ and the USA/Canada pages; `public/llms.txt` repeats them by hand. The picker keeps every country in the HTML and hides the others, and `/online-quran-classes-fees#canada` opens on that country. UAE, Qatar, Kuwait and Bahrain have prices; every other country asks on WhatsApp. |
| `/ramadan-chart-for-kids` | own page on `SitePage` + `chart-maker.tsx` | Free tool to bring parents in before Ramadan (WebApplication + FAQPage JSON-LD). Charts are drawn as SVG strings by `src/lib/ramadan-chart.ts`, so preview, print and saved picture match. 5 designs (Lantern first) × 4 colors, up to 5 goals; soft and calm is the owner's brief, with depth from gradients only (no SVG filters, which print badly). Each SVG on the page needs its own id prefix for its gradients. The design picker is a 3D carousel of radio buttons. The child's name is never stored or sent. `hero.tsx` is the dusk header (moon phases, masjid), passed to `SitePage` as `hero`. The page overrides the global A4 `@page` so US Letter prints whole. |
| `/free-resources` | `SitePage` list | Main page for everything free (CollectionPage JSON-LD). Each resource gets its own page; add new ones at the top of `RESOURCES`, to `PUBLIC_PAGES`, and to `SITE_PAGES` in `theme-provider.tsx`. The Ramadan chart and the guides keep their own addresses. |
| `/free-resources/surah-al-fil` | own page | The surah, its story and a 5-day plan (LearningResource + FAQPage JSON-LD). Words live in `src/lib/surah-al-fil.ts` and match the PDFs in `public/downloads` and pictures in `public/images/surah-al-fil`, so change them together. Story facts: Tafsir Ibn Kathir; the elephant held back: Bukhari 2434. No people, animals or birds are drawn, and no stones near the Kaaba. Owner's rule: write Allah's name, not "He" or "His", in our own text and meanings. |
| `/free-resources/duas-for-kids` | own page + shared `free-resources/download-buttons.tsx` | 12 printable dua cards (LearningResource + FAQPage JSON-LD). Words live in `src/lib/dua-cards.ts`; the PDFs in `public/downloads` (color and coloring, US Letter and A4) and pictures in `public/images/duas` are drawn from the same words, so change them together. No people or animals. Each dua carries its reference; the weak-graded after-eating dua (Abu Dawud 3850) was left out for Tirmidhi 3458. Downloads are counted in `chart_counts` as `saved` under the names in `PDF_DOWNLOADS`. The middleware matcher skips `.pdf`, or a signed-in child would be sent to the portal instead of the file. |
| `/faq` `/privacy` `/terms` | `(site)/*` | `(site)/layout.tsx` wraps them in the landing page's own `SiteHeader` / `SiteFooter` (see below); prose wrapper `SitePage` in `(site)/prose.tsx`. |

Root `metadata` in `app/layout.tsx` sets `metadataBase`, the `%s | Verse & Voice` title template, Open Graph/Twitter defaults, and Search Console / Bing verification from `NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION` / `NEXT_PUBLIC_BING_SITE_VERIFICATION`.

## One header and footer for every public page

`src/components/welcome/site-chrome.tsx` owns `SiteHeader`, `SiteFooter`, `Logo`, `SunrisePill` and `CHROME_CSS`. The landing page passes `home="#ch1"`, `trial="#ch10"`, its age toggle as `middle` and its scroll progress line as children; the text pages pass `home="/"` and `trial`/`contact` = `"/#ch10"`. Both need a `.vvw` ancestor and `CHROME_CSS` on the page. On phones the landing page hides the header's trial button (its hero has one); the text pages keep it. The footer lists every public page in `FOOT_GROUPS` (Classes, Free for parents, Help) with Privacy and Terms on the centred last line; a new public page goes into one of those groups, not on a new row.

## Invariants

1. **Crawler files bypass middleware.** The middleware matcher excludes `.txt`, `.xml` and `opengraph-image`; before this, `/robots.txt` and `/sitemap.xml` were 307-redirected to `/login`.
2. **A new public page** must be added to `PUBLIC_PATHS` in `src/middleware.ts`, `SITE_PAGES` in `theme-provider.tsx`, the layout's first-paint script, and `PUBLIC_PAGES` in `site.ts`. Pages inside `(site)` get no app shell because `AppShell` returns children for the `(site)` segment.
3. **Portals are noindexed by header**, not robots.txt: `next.config.js` sends `X-Robots-Tag: noindex, nofollow` on `/login`, `/student/**` and `/teacher/**`, so Google can still see the noindex.
4. **Analytics** is Vercel Web Analytics (`@vercel/analytics`), cookie-free, mounted only on the public pages (welcome page and `(site)` layout), never in the portals. It must be enabled once in the Vercel dashboard (Project → Analytics). Cookie-free is why there is no cookie banner; adding GA4 or a Meta pixel would need a consent banner for UK/EU visitors.
5. **Heading font on these pages** uses `[font-family:var(--font-heading)]` or a plain `h1`/`h2`. The Tailwind `font-heading` utility is currently invalid CSS (unquoted `Baloo 2` in `tailwind.config`), see [Known Issues](../operations/known-issues.md).
6. **Page metadata goes through `pageMetadata(title, description, path)`** in `site.ts`. Next.js replaces the root `openGraph` wholesale, so a page that sets only `title`/`description` shared the homepage's WhatsApp/Facebook card; the helper sets per-page `og:title`/`og:url`/`og:description` and names `/opengraph-image` (the file image is dropped once a page sets `openGraph`). Keep descriptions ≤155 characters.
7. **Unknown paths are real 404s.** Middleware sends signed-out visitors to a login page only for `/student/**` and `/teacher/**`; any other unknown path falls through to `not-found.tsx`, which draws the public site chrome and `NotFoundSky` (Hilal as the 0 of 404, the Al-Fatiha 1:6 dua, links back to the course pages) (AppShell renders no shell outside the portals). Redirecting them to `/login` produced Google soft 404s.
8. **Real screenshots, never drawn people.** `public/images/` holds portal screenshots shown via `SiteFigure` (`(site)/prose.tsx`, next/image with width/height and alt text): the Noorani page shows a Qaida lesson, the Tajweed page Para 30 p.1, the FAQ a monthly report for a made-up "Sample Student" (never a real child). Each course page also passes a 1200×630 `og-*.jpg` to `pageMetadata` as its link preview and its webp as the Course `image`. The Quran para PDFs carry a "Converted by Total Image Converter" stamp; it was painted out of the website screenshot only.
9. **CSP:** pdf.js loads its worker from unpkg as a `<script>` fake worker (cross-origin Workers are refused), so unpkg must stay in `script-src` as well as `worker-src`.
10. **IndexNow** (Bing, Yandex, Seznam, Naver, Yep; ChatGPT search reads Bing's index): `.github/workflows/indexnow.yml` runs on GitHub `deployment_status` when Vercel reports a successful **Production** deploy. It reads the live `sitemap.xml` and POSTs every URL to `api.indexnow.org`. The key file is `public/3a39de0a2c4181ca4a243d7df6f13527.txt` (public by design; `.txt` is outside the middleware matcher). New public pages are picked up automatically once they are in `PUBLIC_PAGES`. Google ignores IndexNow, so use Search Console "Request indexing" for Google.
11. **Icons and the link-preview card draw the book logo** from `src/lib/brand-mark.ts` (`app/icon.tsx`, `apple-icon.tsx`, `opengraph-image.tsx`). The tab icon uses the simplified `small` version. If `Logo` in `site-chrome.tsx` changes, change `brandMark` too. The card must not mention hifz.
12. **Only Baloo 2 and Nunito Sans are preloaded** (`app/layout.tsx`). Inter and the Arabic faces use `preload: false` and load when a page uses them. Preloading all 13 files (823 KB) held the main content back to about 7 s on a simulated slow phone.
13. **The Ramadan chart page names the year** (title, description, intro, first FAQ, `llms.txt`). Update all of them each year.
14. **A parent guide shows its date twice:** the visible `updated` prop and `dateModified` in the JSON-LD. Change both, and only when the text really changed.
