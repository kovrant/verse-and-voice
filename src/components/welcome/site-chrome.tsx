import Link from "next/link"
import type { CSSProperties, ReactNode } from "react"

import { CONTACT } from "@/components/welcome/welcome-data"
import { BODY, f, HEAD, SHADOW } from "@/components/welcome/welcome-styles"
import { cn } from "@/lib/utils"

/**
 * The website's header and footer, shared by the landing page (/) and the text
 * pages (/faq, /privacy, /terms) so every public page wears the same chrome.
 * Ported from the approved mock with the landing page; styles stay inline.
 * Needs a `.vvw` ancestor and CHROME_CSS on the page.
 */

/** Hover, focus, breakpoint and animation rules the chrome relies on. */
export const CHROME_CSS = `
.vvw a{color:#C96F4F}.vvw a:hover{color:#2E3A2F}
.vvw :focus-visible{outline:3px solid #D98363;outline-offset:3px;border-radius:12px}
.vvw .lift{transition:transform .2s}.vvw .lift:hover{transform:translateY(-2px)}.vvw .lift:active{transform:scale(.99)}
.vvw .foot-top{display:grid;grid-template-columns:1.7fr 1fr 1fr 1fr;gap:40px 32px}
.vvw .foot ul{list-style:none;margin:0;padding:0}
.vvw .foot a.foot-link{display:inline-block;padding:7px 0;color:rgba(240,236,222,.82);text-decoration:none;transition:color .2s}
.vvw .foot a.foot-link:hover{color:#E3B04B}
.vvw .foot a.foot-star{position:relative;overflow:hidden;display:inline-flex;align-items:center;gap:7px;height:40px;margin:4px 0 6px;padding:0 15px 0 11px;border-radius:999px;background:linear-gradient(90deg,#D98363,#E3B04B);color:#2E3A2F;text-decoration:none;white-space:nowrap;box-shadow:0 0 18px rgba(227,176,75,.35)}
.vvw .foot a.foot-star:hover{box-shadow:0 0 26px rgba(227,176,75,.6)}
.vvw .foot-end{display:flex;align-items:center;justify-content:center;gap:24px}
.vvw .lbl-short{display:none}
.vvw .kids{height:58px;padding:0 20px}
@media (max-width:1119px){.vvw .lbl-long{display:none}.vvw .lbl-short{display:inline}}
@media (max-width:960px){.vvw .foot-top{grid-template-columns:1fr 1fr 1fr}.vvw .foot-brand{grid-column:1/-1}}
@media (max-width:760px){.vvw .foot-top{grid-template-columns:1fr 1fr;gap:28px 20px}.vvw .foot-help{grid-column:1/-1}.vvw .foot-help ul{display:flex;flex-wrap:wrap;column-gap:24px}.vvw .foot a.foot-link{padding:10px 0}.vvw .foot-end{flex-direction:column;gap:4px}.vvw .kids{height:46px;padding:0 16px}.vvw .kids .lbl-long{display:inline}.vvw .kids .lbl-short{display:none}.vvw .topbar .cta{height:46px!important}.vvw .topbar .cta .pad{width:36px!important;height:36px!important}}
@media (max-width:480px){.vvw .wordmark{display:none}.vvw .topbar > div{padding-left:12px!important;padding-right:12px!important;gap:10px!important}}
@media (max-width:374px){.vvw .kids{padding:0 9px}.vvw .kids .lbl-long{display:none}.vvw .kids .lbl-short{display:inline}}
@keyframes vvBar{0%,100%{transform:scaleY(.45)}50%{transform:scaleY(1)}}
@keyframes vvTwinkle{0%,100%{opacity:.35;transform:scale(.8)}50%{opacity:1;transform:scale(1.1)}}
@keyframes vvShine{0%{transform:translateX(-160%) skewX(-20deg)}55%,100%{transform:translateX(380%) skewX(-20deg)}}
@media (prefers-reduced-motion: reduce){.vvw *,.vvw *::before,.vvw *::after{animation:none!important;transition:none!important}}
`

const bar = (x: number, color: string, anim: string): ReactNode => (
  <rect
    key={x}
    x={x}
    y="13"
    width="2.6"
    height="12"
    rx="1.3"
    fill={color}
    style={{ transformBox: "fill-box", transformOrigin: "50% 100%", animation: anim }}
  />
)

/** The talking logo from the mock (book, five voice bars, twinkling ayah star). */
export function Logo({
  size,
  id,
  label,
  style,
}: {
  size: number
  id: string
  label: string
  style?: CSSProperties
}) {
  return (
    <svg width={size} height={size} viewBox="0 0 48 48" role="img" aria-label={label} style={style}>
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#DCE6D2" />
          <stop offset="1" stopColor="#EFE5D3" />
        </linearGradient>
      </defs>
      <rect width="48" height="48" rx="13" fill={`url(#${id})`} />
      {bar(13.6, "#6FA3A0", "vvBar 1.1s ease-in-out infinite")}
      {bar(18.1, "#9D8BB5", "vvBar .9s ease-in-out .15s infinite")}
      {bar(22.7, "#C96F4F", "vvBar 1.2s ease-in-out .3s infinite")}
      {bar(27.3, "#E3B04B", "vvBar .95s ease-in-out .1s infinite")}
      {bar(31.8, "#8FA97A", "vvBar 1.05s ease-in-out .4s infinite")}
      <path
        d="M9 29 Q16.5 26 24 29 L24 39 Q16.5 36 9 39 Z M24 29 Q31.5 26 39 29 L39 39 Q31.5 36 24 39 Z"
        fill="#FFFFFF"
        stroke="#2E3A2F"
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
      <path
        d="M12.5 31.6 L20.5 31.2 M12.5 34.4 L20.5 34 M27.5 31.2 L35.5 31.6 M27.5 34 L35.5 34.4"
        stroke="#6B7F5B"
        strokeWidth="1.2"
        strokeLinecap="round"
      />
      <g transform="translate(40 8.5)">
        <g
          style={{
            transformBox: "fill-box",
            transformOrigin: "center",
            animation: "vvTwinkle 2.4s ease-in-out infinite",
          }}
        >
          <rect x="-3" y="-3" width="6" height="6" fill="#E3B04B" />
          <rect x="-3" y="-3" width="6" height="6" fill="#E3B04B" transform="rotate(45)" />
        </g>
      </g>
    </svg>
  )
}

const ArrowIcon = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
    <path
      d="M5 12h14M13 6l6 6-6 6"
      fill="none"
      stroke="#2E3A2F"
      strokeWidth="2.4"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
)

function Shine({ delay = "" }: { delay?: string }) {
  return (
    <span
      aria-hidden="true"
      style={{
        position: "absolute",
        top: 0,
        left: 0,
        width: "35%",
        height: "100%",
        background: "linear-gradient(100deg,transparent,rgba(255,255,255,.6),transparent)",
        animation: `vvShine 4s ease-in-out ${delay} infinite`,
        pointerEvents: "none",
      }}
    />
  )
}

/** The sunrise pill (coral → saffron, shine sweep, white arrow pad). */
export function SunrisePill({
  href,
  label,
  h = 58,
  pad = 46,
  size = "19px",
  delay,
  submit,
  shadow = SHADOW,
  className,
}: {
  href?: string
  label: ReactNode
  h?: number
  pad?: number
  size?: string
  delay?: string
  submit?: boolean
  shadow?: string
  className?: string
}) {
  const style: CSSProperties = {
    position: "relative",
    overflow: "hidden",
    display: "inline-flex",
    alignItems: "center",
    gap: 14,
    height: h,
    padding: h < 58 ? "0 5px 0 22px" : "0 6px 0 26px",
    border: 0,
    cursor: "pointer",
    borderRadius: 999,
    background: "linear-gradient(90deg,#D98363,#E3B04B)",
    color: "#2E3A2F",
    ...f(700, size, "1", HEAD),
    textDecoration: "none",
    boxShadow: shadow,
  }
  const inner = (
    <>
      <Shine delay={delay} />
      <span style={{ position: "relative", whiteSpace: "nowrap" }}>{label}</span>
      <span
        className="pad"
        style={{
          position: "relative",
          width: pad,
          height: pad,
          borderRadius: "50%",
          background: "#FFFFFF",
          display: "grid",
          placeItems: "center",
        }}
      >
        <ArrowIcon />
      </span>
    </>
  )
  return submit ? (
    <button type="submit" className={cn("lift", className)} style={style}>
      {inner}
    </button>
  ) : (
    <a href={href} className={cn("lift", className)} style={style}>
      {inner}
    </a>
  )
}

/** Sticky top bar: logo, an optional middle slot (the landing's age toggle), Kids login, free trial. */
export function SiteHeader({
  home,
  trial,
  middle,
  children,
}: {
  /** Where the logo goes: "#ch1" on the landing page, "/" elsewhere. */
  home: string
  /** Where "Book a free trial" goes: "#ch10" on the landing page, "/#ch10" elsewhere. */
  trial: string
  middle?: ReactNode
  /** Rendered under the bar (the landing's scroll progress line). */
  children?: ReactNode
}) {
  return (
    <header
      className="topbar"
      style={{
        position: "sticky",
        top: 0,
        zIndex: 30,
        background: "var(--bar,rgba(248,246,238,0.82))",
        backdropFilter: "blur(14px)",
        WebkitBackdropFilter: "blur(14px)",
        borderBottom: "1px solid var(--barline,rgba(46,58,47,0.08))",
        transition: "background .4s",
      }}
    >
      <div
        style={{
          maxWidth: 1320,
          margin: "0 auto",
          padding: "12px clamp(16px,3vw,32px)",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: "12px 20px",
          flexWrap: "nowrap",
        }}
      >
        <a
          href={home}
          aria-label={home.startsWith("#") ? "Verse & Voice, back to top" : "Verse & Voice home"}
          style={{
            display: "flex",
            alignItems: "center",
            gap: 10,
            textDecoration: "none",
            color: "var(--ink,#2E3A2F)",
          }}
        >
          <Logo size={44} id="lgA" label="Verse & Voice logo: an open book with voice waves" />
          <span className="wordmark" style={{ ...f(700, "23px", "1", HEAD), whiteSpace: "nowrap" }}>
            Verse{" "}
            <span style={{ fontWeight: 600, fontStyle: "italic", color: "#C96F4F" }}>&amp;</span>{" "}
            Voice
          </span>
        </a>
        {middle}
        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          {/* Kids login: the student portal's own door, right in the top bar */}
          <Link
            href="/login"
            className="lift kids"
            aria-label="Kids login"
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: 8,
              borderRadius: 999,
              background: "#FFFFFF",
              border: "1.5px solid #D9C9B2",
              color: "#2E3A2F",
              ...f(700, "17px", "1", HEAD),
              textDecoration: "none",
              whiteSpace: "nowrap",
              boxShadow: SHADOW,
            }}
          >
            <svg width="22" height="22" viewBox="0 0 100 100" aria-hidden="true">
              <path
                d="M62 14a38 38 0 1 0 22 58A32 32 0 0 1 62 14z"
                fill="#E3B04B"
                stroke="#2E3A2F"
                strokeWidth="5"
                strokeLinejoin="round"
              />
              <circle cx="36" cy="48" r="4.5" fill="#2E3A2F" />
              <circle cx="52" cy="54" r="4.5" fill="#2E3A2F" />
              <path
                d="M36 64q8 8 16 0"
                fill="none"
                stroke="#2E3A2F"
                strokeWidth="5"
                strokeLinecap="round"
              />
            </svg>
            <span className="kids-label">
              <span className="lbl-long">Kids login</span>
              <span className="lbl-short">Login</span>
            </span>
          </Link>
          <SunrisePill
            href={trial}
            className="cta"
            label={
              <>
                <span className="lbl-long">Book a free trial</span>
                <span className="lbl-short">Free trial</span>
              </>
            }
            size="17px"
          />
        </div>
      </div>
      {children}
    </header>
  )
}

/** How to reach us: the landing page's contact cards and the footer's icons. */
export const CONTACTS = [
  {
    key: "whatsapp",
    label: "WhatsApp",
    hint: "Fastest reply",
    href: CONTACT.whatsapp,
    // Brand looks: WhatsApp green circle, Instagram gradient square, Facebook blue circle.
    bg: "#1EBE5D",
    radius: "50%",
    icon: (
      <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413Z" />
    ),
  },
  {
    key: "instagram",
    label: "Instagram",
    hint: "Class moments and tips",
    href: CONTACT.instagram,
    bg: "radial-gradient(circle at 30% 107%, #fdf497 0%, #fdf497 5%, #fd5949 45%, #d6249f 60%, #285AEB 90%)",
    radius: "16px",
    icon: (
      <>
        <rect
          x="3"
          y="3"
          width="18"
          height="18"
          rx="5"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
        />
        <circle cx="12" cy="12" r="4" fill="none" stroke="currentColor" strokeWidth="2" />
        <circle cx="17.3" cy="6.7" r="1.3" />
      </>
    ),
  },
  {
    key: "facebook",
    label: "Facebook",
    hint: "Our page for parents",
    href: CONTACT.facebook,
    bg: "#1877F2",
    radius: "50%",
    icon: (
      <path d="M13.5 21v-7.5h2.6l.4-3h-3V8.6c0-.9.3-1.5 1.5-1.5h1.6V4.4c-.3 0-1.2-.1-2.3-.1-2.3 0-3.9 1.4-3.9 4v2.2H7.8v3h2.6V21h3.1Z" />
    ),
  },
]

const SOCIALS = [
  ...CONTACTS,
  {
    key: "pinterest",
    label: "Pinterest",
    href: "https://www.pinterest.com/versenvoice/",
    icon: (
      <path d="M12.017 0C5.396 0 .029 5.367.029 11.987c0 5.079 3.158 9.417 7.618 11.162-.105-.949-.199-2.403.041-3.439.219-.937 1.406-5.957 1.406-5.957s-.359-.72-.359-1.781c0-1.663.967-2.911 2.168-2.911 1.024 0 1.518.769 1.518 1.688 0 1.029-.653 2.567-.992 3.992-.285 1.193.6 2.165 1.775 2.165 2.128 0 3.768-2.245 3.768-5.487 0-2.861-2.063-4.869-5.008-4.869-3.41 0-5.409 2.562-5.409 5.199 0 1.033.394 2.143.889 2.741.099.12.112.225.085.345-.09.375-.293 1.199-.334 1.363-.053.225-.172.271-.401.165-1.495-.69-2.433-2.878-2.433-4.646 0-3.776 2.748-7.252 7.92-7.252 4.158 0 7.392 2.967 7.392 6.923 0 4.135-2.607 7.462-6.233 7.462-1.214 0-2.354-.629-2.758-1.379l-.749 2.848c-.269 1.045-1.004 2.352-1.498 3.146 1.123.345 2.306.535 3.55.535 6.607 0 11.985-5.365 11.985-11.987C23.97 5.39 18.592.026 11.985.026L12.017 0z" />
    ),
  },
]

/** The one footer link shown as a gold pill. After Ramadan, point it at the next seasonal page. */
const FOOT_STAR = "/ramadan-chart-for-kids"

const FOOT_GROUPS: { title: string; className?: string; links: [string, string][] }[] = [
  {
    title: "Classes",
    links: [
      ["/noorani-qaida", "Noorani Qaida"],
      ["/tajweed-for-kids", "Tajweed for kids"],
      ["/online-quran-classes-usa", "Classes in the USA"],
      ["/online-quran-classes-canada", "Classes in Canada"],
      ["/online-quran-classes-fees", "Fees"],
    ],
  },
  {
    title: "Free for parents",
    links: [
      [FOOT_STAR, "Ramadan chart"],
      ["/free-resources/duas-for-kids", "Dua cards"],
      ["/free-resources/surah-al-fil", "Surah Al-Fil"],
      ["/noorani-qaida-lessons", "Qaida lessons list"],
      ["/quran-practice-at-home", "Practice at home"],
      ["/how-long-to-finish-quran", "How long it takes"],
      ["/free-resources", "All free resources"],
    ],
  },
  {
    title: "Help",
    className: "foot-help",
    links: [
      ["/faq", "Parent FAQ"],
      ["contact", "Contact us"],
      ["/login", "Kids login"],
    ],
  },
]

/** Night-coloured footer: who we are, then every public page in three groups. */
export function SiteFooter({ contact }: { contact: string }) {
  const link = f(600, "15px", "1.4", BODY)
  return (
    <footer
      className="foot"
      style={{ width: "100%", borderTop: "1px solid #2C362C", padding: "48px 0 28px" }}
    >
      <nav aria-label="Footer" className="foot-top">
        <div className="foot-brand">
          <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
            <Logo size={44} id="lgC" label="Verse & Voice logo" />
            <span style={{ ...f(700, "22px", "1", HEAD), color: "#F0ECDE" }}>
              Verse &amp; Voice
            </span>
          </div>
          <p
            style={{
              ...f(400, "15px", "1.6", BODY),
              color: "rgba(240,236,222,0.82)",
              margin: "14px 0 18px",
              maxWidth: 300,
            }}
          >
            A friendly Quran learning space for kids, with live one-to-one classes.
          </p>
          <div style={{ display: "flex", gap: 10 }}>
            {SOCIALS.map((s) => (
              <a
                key={s.key}
                href={s.href}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={s.label}
                title={s.label}
                className="lift"
                style={{
                  display: "grid",
                  placeItems: "center",
                  width: 44,
                  height: 44,
                  borderRadius: "50%",
                  border: "1.5px solid #3A463A",
                  color: "#F0ECDE",
                }}
              >
                <svg
                  width="20"
                  height="20"
                  viewBox="0 0 24 24"
                  fill="currentColor"
                  aria-hidden="true"
                >
                  {s.icon}
                </svg>
              </a>
            ))}
          </div>
        </div>
        {FOOT_GROUPS.map((g) => (
          <div key={g.title} className={g.className}>
            <p
              id={`foot-${g.links[0][0].slice(1)}`}
              style={{ ...f(700, "18px", "1.2", HEAD), color: "#E3B04B", margin: "0 0 8px" }}
            >
              {g.title}
            </p>
            <ul aria-labelledby={`foot-${g.links[0][0].slice(1)}`}>
              {g.links.map(([href, label]) => (
                <li key={href}>
                  {href === FOOT_STAR ? (
                    <a href={href} className="foot-star lift" style={f(700, "15px", "1", HEAD)}>
                      <Shine />
                      <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true">
                        <path d="M13 3.5A9 9 0 1 0 20.5 16 9.6 9.6 0 0 1 13 3.5z" fill="#2E3A2F" />
                        <path
                          d="M19 2.5l1.3 3.2 3.2 1.3-3.2 1.3L19 11.5l-1.3-3.2L14.5 7l3.2-1.3z"
                          fill="#FFFFFF"
                          style={{
                            transformBox: "fill-box",
                            transformOrigin: "center",
                            animation: "vvTwinkle 2.4s ease-in-out infinite",
                          }}
                        />
                      </svg>
                      <span style={{ position: "relative" }}>{label}</span>
                    </a>
                  ) : (
                    <a
                      href={href === "contact" ? contact : href}
                      className="foot-link"
                      style={link}
                    >
                      {label}
                    </a>
                  )}
                </li>
              ))}
            </ul>
          </div>
        ))}
      </nav>
      {/* Centred: on the landing page the WhatsApp button and the moon float over the corners. */}
      <div
        className="foot-end"
        style={{ marginTop: 32, paddingTop: 18, borderTop: "1px solid #2C362C" }}
      >
        <span style={{ ...f(400, "14px", "1.4", BODY), color: "rgba(240,236,222,0.65)" }}>
          © Verse &amp; Voice
        </span>
        <div style={{ display: "flex", gap: 24 }}>
          <a href="/privacy" className="foot-link" style={link}>
            Privacy
          </a>
          <a href="/terms" className="foot-link" style={link}>
            Terms
          </a>
        </div>
      </div>
    </footer>
  )
}
