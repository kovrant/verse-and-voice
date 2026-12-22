import { describe, expect, it } from "vitest"

import {
  buildAttendanceDays,
  isScheduledDay,
  monthLabel,
  pktClassDays,
  scheduledDates,
  shiftDate,
  shiftMonth,
  studentDateKey,
  studentDayShift,
  summarizeAttendance,
} from "./attendance"

describe("shiftMonth", () => {
  it("steps backward across year boundary", () => {
    expect(shiftMonth(2026, 0, -1)).toEqual({ year: 2025, month: 11 })
  })
})

describe("monthLabel", () => {
  it("formats month name", () => {
    expect(monthLabel(2026, 2)).toContain("2026")
  })
})

describe("isScheduledDay", () => {
  it("uses the date's own weekday", () => {
    expect(isScheduledDay("2026-10-12", [1])).toBe(true) // Monday
    expect(isScheduledDay("2026-10-11", [0])).toBe(true) // Sunday
    expect(isScheduledDay("2026-10-17", [6])).toBe(true) // Saturday
    expect(isScheduledDay("2026-10-12", [0, 2])).toBe(false)
  })

  it("handles leap days and year ends", () => {
    expect(isScheduledDay("2028-02-29", [2])).toBe(true) // Tuesday
    expect(isScheduledDay("2026-12-31", [4])).toBe(true) // Thursday
  })

  it("is false with no class days", () => {
    expect(isScheduledDay("2026-10-12", null)).toBe(false)
    expect(isScheduledDay("2026-10-12", [])).toBe(false)
  })
})

describe("scheduledDates", () => {
  const oct = { year: 2026, month: 10 }

  it("lists every scheduled weekday in a past month", () => {
    expect(scheduledDates(oct, [1], null, null, "2026-12-01")).toEqual([
      "2026-10-05",
      "2026-10-12",
      "2026-10-19",
      "2026-10-26",
    ])
  })

  it("stops at today inclusive", () => {
    expect(scheduledDates(oct, [1], null, null, "2026-10-12")).toEqual(["2026-10-05", "2026-10-12"])
  })

  it("starts at enrolment and stops at ended_at inclusive", () => {
    expect(scheduledDates(oct, [1], "2026-10-12", "2026-10-19", "2026-12-01")).toEqual([
      "2026-10-12",
      "2026-10-19",
    ])
  })

  it("covers December and February month lengths", () => {
    expect(scheduledDates({ year: 2026, month: 12 }, [4], null, null, "2027-01-01").at(-1)).toBe(
      "2026-12-31",
    )
    expect(scheduledDates({ year: 2028, month: 2 }, [2], null, null, "2028-03-01").at(-1)).toBe(
      "2028-02-29",
    )
  })

  it("is empty without class days", () => {
    expect(scheduledDates(oct, null, null, null, "2026-12-01")).toEqual([])
  })
})

describe("buildAttendanceDays / summarizeAttendance", () => {
  it("returns nothing for empty inputs", () => {
    const days = buildAttendanceDays({ scheduled: [], sessionDates: [], marks: [] })
    expect(days).toEqual([])
    expect(summarizeAttendance(days)).toEqual({
      present: 0,
      student_absent: 0,
      teacher_absent: 0,
      holiday: 0,
      unmarked: 0,
      scheduled: 0,
    })
  })

  it("applies mark > session > unmarked precedence, sorted ascending", () => {
    const days = buildAttendanceDays({
      scheduled: ["2026-10-12", "2026-10-05", "2026-10-19"],
      sessionDates: ["2026-10-05", "2026-10-12"],
      marks: [{ class_date: "2026-10-12", status: "teacher_absent" }],
    })
    expect(days).toEqual([
      { date: "2026-10-05", scheduled: true, status: "present" },
      { date: "2026-10-12", scheduled: true, status: "teacher_absent" },
      { date: "2026-10-19", scheduled: true, status: "unmarked" },
    ])
  })

  it("counts an unscheduled make-up class as present", () => {
    const days = buildAttendanceDays({
      scheduled: ["2026-10-05"],
      sessionDates: ["2026-10-07"],
      marks: [
        { class_date: "2026-10-05", status: "student_absent" },
        { class_date: "2026-10-09", status: "holiday" },
      ],
    })
    expect(days).toEqual([
      { date: "2026-10-05", scheduled: true, status: "student_absent" },
      { date: "2026-10-07", scheduled: false, status: "present" },
      { date: "2026-10-09", scheduled: false, status: "holiday" },
    ])
    expect(summarizeAttendance(days)).toMatchObject({
      present: 1,
      student_absent: 1,
      holiday: 1,
      unmarked: 0,
      scheduled: 1,
    })
  })
})

describe("student-local class days", () => {
  it("moves dates by whole days across month ends", () => {
    expect(shiftDate("2026-12-01", -1)).toBe("2026-11-30")
    expect(shiftDate("2026-11-10", 0)).toBe("2026-11-10")
  })

  it("puts a 5 AM PKT class on the previous day for a US student", () => {
    // Tuesday 5:00 AM PKT = Monday evening in New York, winter and summer.
    expect(studentDayShift("5:00 AM PKT", "United States", "2026-11-10")).toBe(-1)
    expect(studentDayShift("5:00 AM PKT", "United States", "2026-06-09")).toBe(-1)
  })

  it("keeps PKT dates for US evening classes and for every other country", () => {
    expect(studentDayShift("9:00 PM PKT", "United States", "2026-11-10")).toBe(0)
    expect(studentDayShift("10:15 PM PKT", "United Kingdom", "2026-11-10")).toBe(0)
    expect(studentDayShift("8:00 PM PKT", "Saudi Arabia", "2026-11-10")).toBe(0)
    expect(studentDayShift("6:00 AM PKT", "Canada", "2026-11-10")).toBe(0)
  })

  it("gives the teacher Pakistan weekdays, winter and summer", () => {
    const us = { class_days: [1, 3, 4], class_time: "6:00 AM PKT", country: "United States" }
    expect(pktClassDays(us, "2026-12-22")).toEqual([2, 4, 5])
    expect(pktClassDays({ ...us, class_time: "5:00 AM PKT" }, "2026-06-09")).toEqual([2, 4, 5])
    expect(pktClassDays({ ...us, class_days: [6] }, "2026-12-22")).toEqual([0]) // Sat → Sun
  })

  it("leaves everyone else's class days alone", () => {
    const uk = { class_days: [1, 2, 4], class_time: "10:00 PM PKT", country: "United Kingdom" }
    expect(pktClassDays(uk, "2026-12-22")).toEqual([1, 2, 4])
    expect(pktClassDays({ ...uk, class_time: null }, "2026-12-22")).toEqual([1, 2, 4])
    expect(pktClassDays({ ...uk, class_days: null }, "2026-12-22")).toBeNull()
  })

  it("dates an instant on the student's clock", () => {
    const instant = new Date("2026-12-22T01:00:00Z") // Tue 6 AM PKT, Mon 8 PM New York
    expect(studentDateKey(instant, "United States")).toBe("2026-12-21")
    expect(studentDateKey(instant, "United Kingdom")).toBe("2026-12-22")
  })

  it("falls back to the PKT date without a known country or class time", () => {
    expect(studentDayShift(null, "United States", "2026-11-10")).toBe(0)
    expect(studentDayShift("5:00 AM PKT", "Other", "2026-11-10")).toBe(0)
    expect(studentDayShift("5:00 AM PKT", null, "2026-11-10")).toBe(0)
  })
})
