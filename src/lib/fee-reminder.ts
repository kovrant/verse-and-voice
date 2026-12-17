import { pktDateKey } from "@/lib/monthly-report"

/** A month's fee is late from this day of the month (PKT). */
export const FEE_DUE_DAY = 12

export interface FeeMonth {
  month: number
  year: number
}

const MONTHS = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
]

/**
 * Unpaid fee months the student should be reminded of: every unpaid earlier
 * month, plus this month once it is the 12th or later (PKT). A month with no
 * fee_payments row is not counted; the teacher's Fees page creates the rows.
 */
export function lateFeeMonths(
  rows: (FeeMonth & { is_paid: boolean })[],
  now: Date = new Date(),
): FeeMonth[] {
  const [y, m, d] = pktDateKey(now).split("-").map(Number)
  const current = y * 12 + m
  return rows
    .filter((r) => {
      if (r.is_paid) return false
      const ym = r.year * 12 + r.month
      return ym < current || (ym === current && d >= FEE_DUE_DAY)
    })
    .map(({ month, year }) => ({ month, year }))
    .sort((a, b) => a.year * 12 + a.month - (b.year * 12 + b.month))
}

/** "December 2026" */
export function feeMonthLabel({ month, year }: FeeMonth): string {
  return `${MONTHS[month - 1]} ${year}`
}

/** "December", "November and December", "October, November and December" */
export function feeMonthsList(months: FeeMonth[]): string {
  const names = months.map((m) => MONTHS[m.month - 1])
  if (names.length <= 1) return names[0] ?? ""
  return `${names.slice(0, -1).join(", ")} and ${names[names.length - 1]}`
}

/** "$40", "£35", "PKR 5,000"; null when there is no fee set. */
export function formatFee(
  amount: number | null | undefined,
  currency: string | null,
): string | null {
  if (!amount) return null
  try {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: currency || "PKR",
      maximumFractionDigits: 0,
    }).format(amount)
  } catch {
    return `${currency ?? ""} ${amount}`.trim()
  }
}
