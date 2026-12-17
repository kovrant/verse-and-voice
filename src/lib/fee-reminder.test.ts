import { describe, expect, it } from "vitest"

import { feeMonthsList, formatFee, lateFeeMonths } from "@/lib/fee-reminder"

// 2026-12-11 20:00 UTC is 2026-12-12 01:00 PKT.
const DEC_11_PKT = new Date("2026-12-11T12:00:00Z")
const DEC_12_PKT = new Date("2026-12-11T20:00:00Z")

describe("lateFeeMonths", () => {
  it("counts this month only from the 12th, in Pakistan time", () => {
    const rows = [{ month: 12, year: 2026, is_paid: false }]
    expect(lateFeeMonths(rows, DEC_11_PKT)).toEqual([])
    expect(lateFeeMonths(rows, DEC_12_PKT)).toEqual([{ month: 12, year: 2026 }])
  })

  it("always counts unpaid earlier months, oldest first, across the year", () => {
    const rows = [
      { month: 1, year: 2027, is_paid: false },
      { month: 11, year: 2026, is_paid: false },
      { month: 12, year: 2026, is_paid: true },
    ]
    expect(lateFeeMonths(rows, new Date("2027-01-05T12:00:00Z"))).toEqual([
      { month: 11, year: 2026 },
    ])
  })

  it("ignores paid and future months", () => {
    const rows = [
      { month: 12, year: 2026, is_paid: true },
      { month: 2, year: 2027, is_paid: false },
    ]
    expect(lateFeeMonths(rows, DEC_12_PKT)).toEqual([])
  })
})

describe("feeMonthsList", () => {
  it("joins month names", () => {
    expect(feeMonthsList([{ month: 12, year: 2026 }])).toBe("December")
    expect(
      feeMonthsList([
        { month: 10, year: 2026 },
        { month: 11, year: 2026 },
        { month: 12, year: 2026 },
      ]),
    ).toBe("October, November and December")
  })
})

describe("formatFee", () => {
  it("formats by currency and skips a missing fee", () => {
    expect(formatFee(40, "USD")).toBe("$40")
    expect(formatFee(35, "GBP")).toBe("£35")
    expect(formatFee(0, "GBP")).toBeNull()
  })
})
