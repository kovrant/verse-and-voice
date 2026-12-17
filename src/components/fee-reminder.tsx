"use client"

import * as DialogPrimitive from "@radix-ui/react-dialog"
import { AlertCircle, MessageCircle } from "lucide-react"
import { useEffect, useState } from "react"

import { useLiveClass } from "@/components/live-class-provider"
import {
  type FeeMonth,
  feeMonthLabel,
  feeMonthsList,
  formatFee,
  lateFeeMonths,
} from "@/lib/fee-reminder"
import { pktDateKey } from "@/lib/monthly-report"
import { SITE } from "@/lib/site"
import { supabase } from "@/lib/supabase"
import { useStudent } from "@/lib/use-student"

/** Remembers the PKT day the reminder was last shown, so it pops up once a day. */
const seenKey = (studentId: string) => `vv-fee-reminder-${studentId}`

/**
 * Red "fee pending" popup for the student portal. Shows once a day while a
 * month is unpaid past the 12th (see lateFeeMonths). Never during a live class,
 * so it can't get between a child and their teacher.
 */
export function FeeReminder() {
  const { student } = useStudent()
  const { live, joined } = useLiveClass()
  const [late, setLate] = useState<FeeMonth[]>([])
  const [open, setOpen] = useState(false)

  useEffect(() => {
    if (!student?.id) return
    const today = pktDateKey(new Date())
    try {
      if (localStorage.getItem(seenKey(student.id)) === today) return
    } catch {
      // Storage blocked: show it, at worst once per page load.
    }
    let cancelled = false
    void supabase
      .from("fee_payments")
      .select("month, year, is_paid")
      .eq("student_id", student.id)
      .eq("is_paid", false)
      .then(({ data }) => {
        if (cancelled || !data) return
        const months = lateFeeMonths(data)
        if (months.length === 0) return
        setLate(months)
        setOpen(true)
      })
    return () => {
      cancelled = true
    }
  }, [student?.id])

  const dismiss = () => {
    setOpen(false)
    if (!student?.id) return
    try {
      localStorage.setItem(seenKey(student.id), pktDateKey(new Date()))
    } catch {
      // Storage blocked: nothing to remember.
    }
  }

  if (!student || late.length === 0) return null
  return (
    <FeeReminderDialog
      open={open && !live && !joined}
      onDismiss={dismiss}
      studentName={student.name}
      fee={student.fee}
      currency={student.fee_currency}
      late={late}
    />
  )
}

/** The popup itself, driven by props so it can be previewed without a login. */
export function FeeReminderDialog({
  open,
  onDismiss,
  studentName,
  fee: amount,
  currency,
  late,
}: {
  open: boolean
  onDismiss: () => void
  studentName: string
  fee: number | null
  currency: string | null
  late: FeeMonth[]
}) {
  const fee = formatFee(amount, currency)
  const firstName = studentName.split(" ")[0]
  const whatsapp = `https://wa.me/${SITE.phone.replace("+", "")}?text=${encodeURIComponent(
    `Assalamu alaikum, I have paid ${studentName}'s fee for ${feeMonthsList(late)}.`,
  )}`

  return (
    <DialogPrimitive.Root open={open} onOpenChange={(o) => !o && onDismiss()}>
      <DialogPrimitive.Portal>
        <DialogPrimitive.Overlay className="fixed inset-0 z-50 bg-[hsl(0_30%_10%/0.5)] backdrop-blur-[2px]" />
        <DialogPrimitive.Content className="fixed left-1/2 top-1/2 z-50 w-[min(24rem,calc(100vw-2rem))] -translate-x-1/2 -translate-y-1/2 overflow-hidden rounded-[28px] border-2 border-red-500 bg-card shadow-soft-lg focus:outline-none">
          <div className="flex items-center gap-3 bg-red-500 px-5 py-4 text-white">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-red-50 text-red-700">
              <AlertCircle className="h-6 w-6" />
            </span>
            <div>
              <DialogPrimitive.Title className="font-heading text-[22px] font-bold leading-tight">
                Fee pending
              </DialogPrimitive.Title>
              <p className="text-[14px] text-red-50">A note for your parents</p>
            </div>
          </div>

          <div className="px-5 pb-5 pt-4">
            <DialogPrimitive.Description className="text-[16px] leading-snug text-foreground">
              Assalamu alaikum {firstName}! Your <b>{feeMonthsList(late)}</b> fee{" "}
              {late.length > 1 ? "haven't" : "hasn't"} been paid yet.
            </DialogPrimitive.Description>

            <ul className="mt-3 space-y-1.5">
              {late.map((m) => (
                <li
                  key={`${m.year}-${m.month}`}
                  className="flex items-center justify-between rounded-xl bg-red-50 px-3.5 py-2 text-red-800"
                >
                  <span className="text-[14px]">{feeMonthLabel(m)}</span>
                  {fee && <span className="font-heading text-[17px] font-bold">{fee}</span>}
                </li>
              ))}
            </ul>

            <p className="mt-3 text-[14px] leading-snug text-muted-foreground">
              Please show this to your parent. Fees are due by the 12th of each month.
            </p>

            <button
              type="button"
              onClick={onDismiss}
              className="mt-4 h-12 w-full rounded-2xl bg-red-700 font-heading text-[17px] font-bold text-white transition-transform active:scale-[0.99]"
            >
              OK, I&apos;ll tell my parent
            </button>
            <a
              href={whatsapp}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-3 flex items-center justify-center gap-1.5 text-[14px] text-muted-foreground underline-offset-2 hover:underline"
            >
              <MessageCircle className="h-4 w-4" /> Paid already? Message your teacher
            </a>
          </div>
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  )
}
