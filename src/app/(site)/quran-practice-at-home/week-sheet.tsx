import { Logo } from "@/components/welcome/site-chrome"
import { BODY, HEAD } from "@/components/welcome/welcome-styles"
import { planTitle, type Step, STEP_COLORS } from "@/lib/practice-plan"

import { PracticeRing } from "./practice-ring"

const DAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"]

/** One printable page: a ring to color in for each day of the week. */
export function WeekSheet({ steps, name }: { steps: Step[]; name: string }) {
  const title = planTitle(name)
  const total = steps.reduce((sum, s) => sum + s.minutes, 0)
  return (
    <svg
      viewBox="0 0 800 1080"
      role="img"
      aria-label={`Preview: ${title}, a page with seven rings to color in, one for each day`}
      className="practice-sheet block h-auto w-full rounded-lg bg-white shadow-[0_1px_3px_rgba(46,58,47,0.16),0_18px_36px_-12px_rgba(46,58,47,0.34)]"
      style={{ fontFamily: BODY }}
      fill="#2E3A2F"
    >
      <rect width="800" height="1080" fill="#fff" />
      <text
        x="400"
        y="78"
        textAnchor="middle"
        fontSize={Math.min(52, 1300 / title.length)}
        fontWeight="700"
        style={{ fontFamily: HEAD }}
      >
        {title}
      </text>
      <text x="400" y="116" textAnchor="middle" fontSize="21" fill="#55634F">
        {total} minutes a day. Color in one part of the ring for each step you finish.
      </text>
      {steps.map((s, i) => (
        <g
          key={s.title}
          transform={`translate(${i % 2 ? 425 : 65} ${168 + Math.floor(i / 2) * 58})`}
        >
          <circle r="19" cx="19" cy="0" fill={STEP_COLORS[i].mid} />
          <text x="19" y="7" textAnchor="middle" fontSize="21" fontWeight="700">
            {i + 1}
          </text>
          <text x="52" y="7" fontSize="22" fontWeight="700">
            {s.title}
            <tspan fontWeight="400" fill="#55634F">{`  ${s.minutes} min`}</tspan>
          </text>
        </g>
      ))}
      {DAYS.map((day, i) => (
        <g
          key={day}
          transform={`translate(${155 + (i % 3) * 245} ${385 + Math.floor(i / 3) * 236})`}
        >
          <g transform="scale(1.12)">
            <PracticeRing steps={steps} />
          </g>
          <text
            y="7"
            textAnchor="middle"
            fontSize="21"
            fontWeight="700"
            style={{ fontFamily: HEAD }}
          >
            {day}
          </text>
        </g>
      ))}
      <g transform="translate(300 757)">
        <text y="6" fontSize="22" fontWeight="700" style={{ fontFamily: HEAD }}>
          This week I practiced
        </text>
        <path d="M0 62H445M0 112H445" stroke="#C9BD9F" strokeWidth="2" strokeLinecap="round" />
        <text y="160" fontSize="22" fontWeight="700" style={{ fontFamily: HEAD }}>
          Something to tell my teacher
        </text>
        <path d="M0 212H445" stroke="#C9BD9F" strokeWidth="2" strokeLinecap="round" />
      </g>
      <g transform="translate(65 1010)">
        <Logo size={36} id="lgWeek" label="Verse & Voice logo" />
        <text x="46" y="25" fontSize="20" fontWeight="700" style={{ fontFamily: HEAD }}>
          Verse &amp; Voice
        </text>
      </g>
      <text x="735" y="1035" textAnchor="end" fontSize="18" fill="#55634F">
        versenvoice.com/quran-practice-at-home
      </text>
    </svg>
  )
}
