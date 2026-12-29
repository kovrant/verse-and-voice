import { type Step, STEP_COLORS } from "@/lib/practice-plan"

const R = 78
const WIDTH = 32

/** Where a step sits on the ring, as fractions of the full turn. */
function arcs(steps: Step[]) {
  const total = steps.reduce((sum, s) => sum + s.minutes, 0)
  let from = 0
  return steps.map((s) => {
    const arc = { from: from / total, size: s.minutes / total }
    from += s.minutes
    return arc
  })
}

/**
 * The plan as a ring, one colored part per step, sized by its minutes. The plan, the timer and
 * the printed week all draw this. `done` is how much of each part is filled, 0 to 1; without it
 * the ring is for coloring in: pale, outlined parts with the step's number.
 */
export function PracticeRing({ steps, done }: { steps: Step[]; done?: number[] }) {
  const gap = 0.008
  const point = (turn: number, r: number) => {
    const a = (turn - 0.25) * Math.PI * 2
    return `${(r * Math.cos(a)).toFixed(2)} ${(r * Math.sin(a)).toFixed(2)}`
  }
  const part = (from: number, size: number) => {
    const [a, b, big] = [from + gap, from + Math.max(size - gap, gap + 0.0005), size > 0.5 ? 1 : 0]
    const [out, inn] = [R + WIDTH / 2, R - WIDTH / 2]
    return `M${point(a, out)}A${out} ${out} 0 ${big} 1 ${point(b, out)}L${point(b, inn)}A${inn} ${inn} 0 ${big} 0 ${point(a, inn)}Z`
  }
  return (
    <>
      {arcs(steps).map(({ from, size }, i) => {
        const color = STEP_COLORS[i]
        const fill = done?.[i] ?? 0
        const [x, y] = point(from + size / 2, R).split(" ")
        return (
          <g key={i}>
            <path
              d={part(from, size)}
              fill={done ? color.soft : "#fff"}
              stroke={color.mid}
              strokeWidth={done ? 0 : 2.5}
              strokeLinejoin="round"
            />
            {fill > 0 && <path d={part(from, Math.max(size * fill, gap * 2.2))} fill={color.mid} />}
            {!done && (
              <text x={x} y={Number(y) + 6} textAnchor="middle" fontSize="17" fill={color.ink}>
                {i + 1}
              </text>
            )}
          </g>
        )
      })}
    </>
  )
}
