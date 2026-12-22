"use client"

import { useEffect, useState } from "react"

import type { FeePaymentWithStudent } from "@/lib/utils"

interface Rates {
  [currency: string]: number
}

let cachedRates: Rates | null = null
let cacheTime = 0
const CACHE_DURATION = 1000 * 60 * 60 // 1 hour

async function fetchRates(): Promise<Rates> {
  // Return cache if fresh
  if (cachedRates && Date.now() - cacheTime < CACHE_DURATION) {
    return cachedRates
  }

  try {
    const res = await fetch("https://open.er-api.com/v6/latest/PKR")
    const data = await res.json()

    if (data.result === "success" && data.rates) {
      // API gives rates FROM PKR, we need rates TO PKR
      // So 1 GBP = (1 / rates.GBP) PKR
      cachedRates = data.rates
      cacheTime = Date.now()
      return data.rates
    }
  } catch (e) {
    console.error("Failed to fetch exchange rates:", e)
  }

  // Fallback rates (approximate) if API fails
  return {
    GBP: 0.0027,
    USD: 0.0036,
    SAR: 0.0133,
    BHD: 0.0014,
    PKR: 1,
    CAD: 0.005,
    AUD: 0.0055,
    EUR: 0.0031,
    AED: 0.0132,
    QAR: 0.0131,
    KWD: 0.0011,
    OMR: 0.0014,
  }
}

export function convertToPKR(
  amount: number,
  fromCurrency: string,
  rates: Rates | null,
): number | null {
  if (!rates || fromCurrency === "PKR") return null
  const rate = rates[fromCurrency]
  if (!rate || rate === 0) return null
  return Math.round(amount / rate)
}

export function useExchangeRates() {
  const [rates, setRates] = useState<Rates | null>(cachedRates)
  const [loading, setLoading] = useState(!cachedRates)

  useEffect(() => {
    fetchRates().then((r) => {
      setRates(r)
      setLoading(false)
    })
  }, [])

  return { rates, loading }
}

/**
 * What a fee row is worth: the amount recorded when it was paid, else the
 * student's current fee (unpaid months, and payments older than the record).
 */
export function feeAmountOf(f: FeePaymentWithStudent): { amount: number; currency: string } {
  if (f.amount != null && f.currency) return { amount: f.amount, currency: f.currency }
  return { amount: f.students?.fee || 0, currency: f.students?.fee_currency || "PKR" }
}

/**
 * Sum joined student fees in PKR. Rows that can't convert yet (rates still
 * loading / unknown currency) are skipped rather than added as raw PKR —
 * otherwise £35 would be counted as Rs 35.
 */
export function sumFeesPKR(items: FeePaymentWithStudent[], rates: Rates | null): number {
  return items.reduce((sum, f) => {
    const { amount, currency } = feeAmountOf(f)
    const pkr = currency === "PKR" ? amount : convertToPKR(amount, currency, rates)
    return pkr == null ? sum : sum + pkr
  }, 0)
}

/** Per-currency fee totals, in each fee's original currency. */
export function feeCurrencyBreakdown(items: FeePaymentWithStudent[]): Record<string, number> {
  const map: Record<string, number> = {}
  for (const f of items) {
    const { amount, currency } = feeAmountOf(f)
    map[currency] = (map[currency] || 0) + amount
  }
  return map
}
