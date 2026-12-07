import Link from "next/link"

import { CONTACT } from "@/components/welcome/welcome-data"
import { ar, BODY, f, HEAD } from "@/components/welcome/welcome-styles"

/** Twinkling stars: [left %, top %, size px, delay s]. */
const STARS: [number, number, number, number][] = [
  [8, 14, 3, 0],
  [18, 62, 2, 1.2],
  [27, 22, 2, 2.1],
  [36, 6, 3, 0.6],
  [58, 18, 2, 1.7],
  [71, 8, 3, 0.3],
  [84, 26, 2, 2.4],
  [92, 58, 3, 1],
  [6, 80, 2, 1.9],
  [88, 84, 2, 0.8],
  [64, 70, 2, 2.6],
  [35, 78, 2, 1.4],
]

const LINKS = [
  { href: "/noorani-qaida", label: "Noorani Qaida" },
  { href: "/tajweed-for-kids", label: "Tajweed for kids" },
  { href: "/faq", label: "Parent FAQ" },
]

const CSS = `
@keyframes nfTwinkle { 0%,100% { opacity:.25; transform:scale(.8) } 50% { opacity:1; transform:scale(1.15) } }
@keyframes nfBob { 0%,100% { transform:translateY(0) rotate(-4deg) } 50% { transform:translateY(-8px) rotate(4deg) } }
@keyframes nfLook { 0%,40% { transform:translateX(-2.5px) } 50%,90% { transform:translateX(2.5px) } 100% { transform:translateX(-2.5px) } }
@keyframes nfSpin { to { transform:rotate(360deg) } }
.nf-star { animation:nfTwinkle 3.2s ease-in-out infinite }
.nf-hilal { animation:nfBob 4s ease-in-out infinite; transform-origin:50% 60% }
.nf-eyes { animation:nfLook 3.6s ease-in-out infinite }
.nf-rub { animation:nfSpin 60s linear infinite; transform-origin:center }
.nf-chip:hover { background:#F7EFDD !important }
@media (prefers-reduced-motion: reduce) { .nf-star,.nf-hilal,.nf-eyes,.nf-rub { animation:none } }
`

/** Rub el Hizb: two overlapping squares, the eight-pointed star of Islamic geometry. */
function RubElHizb({ size, color }: { size: number; color: string }) {
  return (
    <svg width={size} height={size} viewBox="-50 -50 100 100" aria-hidden="true" className="nf-rub">
      <g fill="none" stroke={color} strokeWidth="2">
        <rect x="-32" y="-32" width="64" height="64" />
        <rect x="-32" y="-32" width="64" height="64" transform="rotate(45)" />
        <circle r="14" />
      </g>
    </svg>
  )
}

/** Hilal, the site's crescent-moon mascot, glancing left and right for the lost page. */
function Hilal() {
  return (
    <svg
      viewBox="0 0 100 100"
      className="nf-hilal"
      style={{ width: "1em", height: "1em" }}
      aria-hidden="true"
    >
      <defs>
        <mask id="nfHilalMask">
          <rect width="100" height="100" fill="#FFFFFF" />
          <circle cx="66" cy="38" r="34" fill="#000000" />
        </mask>
      </defs>
      <circle cx="48" cy="52" r="40" fill="#E3B04B" mask="url(#nfHilalMask)" />
      <circle cx="15" cy="70" r="3.6" fill="#D98363" opacity=".5" />
      <circle cx="37" cy="73" r="3.6" fill="#D98363" opacity=".5" />
      <g className="nf-eyes">
        <circle cx="21" cy="62" r="3.2" fill="#2E3A2F" />
        <circle cx="32" cy="64" r="3.2" fill="#2E3A2F" />
      </g>
      <path
        d="M22 72 Q27 76.5 32 73"
        fill="none"
        stroke="#2E3A2F"
        strokeWidth="2.4"
        strokeLinecap="round"
      />
    </svg>
  )
}

/** The public website's 404: a night sky where Hilal stands in for the 0. */
export function NotFoundSky() {
  return (
    <div style={{ fontFamily: BODY }}>
      <style dangerouslySetInnerHTML={{ __html: CSS }} />
      <section
        style={{
          position: "relative",
          overflow: "hidden",
          borderRadius: 32,
          background: "radial-gradient(120% 90% at 50% 0%, #3A4A3B 0%, #2E3A2F 45%, #1B241C 100%)",
          color: "#F0ECDE",
          padding: "clamp(36px,7vw,64px) clamp(20px,5vw,48px) clamp(32px,6vw,52px)",
          textAlign: "center",
          boxShadow: "0 18px 40px rgba(46,58,47,0.25)",
        }}
      >
        {STARS.map(([x, y, s, d], i) => (
          <span
            key={i}
            className="nf-star"
            aria-hidden="true"
            style={{
              position: "absolute",
              left: `${x}%`,
              top: `${y}%`,
              width: s,
              height: s,
              borderRadius: "50%",
              background: "#F0ECDE",
              animationDelay: `${d}s`,
            }}
          />
        ))}
        <div
          aria-hidden="true"
          style={{ position: "absolute", top: -40, right: -40, opacity: 0.12 }}
        >
          <RubElHizb size={180} color="#E3B04B" />
        </div>
        <div
          aria-hidden="true"
          style={{ position: "absolute", bottom: -30, left: -30, opacity: 0.08 }}
        >
          <RubElHizb size={130} color="#F0ECDE" />
        </div>

        <div style={{ position: "relative" }}>
          <p
            style={{
              margin: 0,
              ...f(700, "13px", "1", BODY),
              letterSpacing: ".18em",
              textTransform: "uppercase",
              color: "#E3B04B",
            }}
          >
            Page not found
          </p>
          <div
            aria-label="404"
            role="img"
            style={{
              ...f(700, "clamp(96px,22vw,168px)", "1", HEAD),
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              gap: "0.04em",
              margin: "14px 0 6px",
              color: "#F0ECDE",
            }}
          >
            <span>4</span>
            <Hilal />
            <span>4</span>
          </div>
          <h1
            style={{
              margin: 0,
              ...f(700, "clamp(24px,4vw,34px)", "1.2", HEAD),
              color: "#F0ECDE",
            }}
          >
            Hilal looked everywhere for this page
          </h1>
          <p
            style={{
              margin: "10px auto 0",
              maxWidth: 440,
              ...f(400, "17px", "1.6", BODY),
              color: "#D8D3C2",
            }}
          >
            It may have moved, or the link has a small typo. Every traveller loses the way
            sometimes: let&apos;s get you back.
          </p>

          <div
            style={{
              margin: "28px auto 0",
              maxWidth: 420,
              padding: "18px 20px 16px",
              borderRadius: 20,
              border: "1px solid rgba(227,176,75,0.35)",
              background: "rgba(240,236,222,0.06)",
            }}
          >
            <p
              lang="ar"
              dir="rtl"
              style={{ margin: 0, ...ar(600, "clamp(26px,5vw,34px)", "1.6"), color: "#E3B04B" }}
            >
              اهْدِنَا الصِّرَاطَ الْمُسْتَقِيمَ
            </p>
            <p style={{ margin: "6px 0 0", ...f(400, "15px", "1.5", BODY), color: "#D8D3C2" }}>
              &ldquo;Guide us to the straight path.&rdquo;{" "}
              <span style={{ color: "#A9B59A", whiteSpace: "nowrap" }}>Surah Al-Fatiha, 1:6</span>
            </p>
          </div>

          <Link
            href="/"
            className="!no-underline"
            style={{
              display: "inline-block",
              marginTop: 28,
              padding: "14px 28px",
              borderRadius: 999,
              background: "#E3B04B",
              color: "#2E3A2F",
              ...f(700, "16px", "1", BODY),
              boxShadow: "0 8px 20px rgba(227,176,75,0.3)",
            }}
          >
            Take me home
          </Link>
        </div>
      </section>

      <nav aria-label="Popular pages" style={{ marginTop: 28, textAlign: "center" }}>
        <p style={{ margin: 0, ...f(700, "15px", "1.4", HEAD), color: "#2E3A2F" }}>
          Or pick up where most parents start
        </p>
        <div
          style={{
            marginTop: 12,
            display: "flex",
            flexWrap: "wrap",
            justifyContent: "center",
            gap: 10,
          }}
        >
          {LINKS.map((l) => (
            <Link
              key={l.href}
              href={l.href}
              className="nf-chip !no-underline"
              style={{
                padding: "10px 18px",
                borderRadius: 999,
                border: "1px solid #E8DCC4",
                background: "#FFFFFF",
                color: "#2E3A2F",
                ...f(700, "15px", "1", BODY),
              }}
            >
              {l.label}
            </Link>
          ))}
          <a
            href={CONTACT.whatsapp}
            target="_blank"
            rel="noopener noreferrer"
            className="!no-underline"
            style={{
              padding: "10px 18px",
              borderRadius: 999,
              background: "#1EBE5D",
              color: "#FFFFFF",
              ...f(700, "15px", "1", BODY),
            }}
          >
            Free trial on WhatsApp
          </a>
        </div>
      </nav>
    </div>
  )
}
