"use client"

import { useEffect, useState } from "react"

import { WhatsAppButton } from "@/components/welcome/whatsapp-button"
import { FEES, OTHER_ID } from "@/lib/fees"
import { SITE } from "@/lib/site"

const COUNTRIES = [
  ...FEES.map(({ id, name }) => ({ id: id as string, name: name as string })),
  { id: OTHER_ID, name: "Gulf and others" },
]

const whatsapp = (text: string) =>
  `https://wa.me/${SITE.phone.replace("+", "")}?text=${encodeURIComponent(text)}`

/** Choose a country, see its two prices. Every price is in the HTML, so search engines read them all. */
export function FeePicker() {
  const [country, setCountry] = useState<string>("usa")

  // /online-quran-classes-fees#canada opens on Canada, so each country page can link to its own price.
  useEffect(() => {
    const id = window.location.hash.slice(1)
    if (COUNTRIES.some((c) => c.id === id)) setCountry(id)
  }, [])

  return (
    <div className="rounded-3xl border border-[#E8DCC4] bg-white/70 p-5 sm:p-8">
      <fieldset className="min-w-0">
        <legend className="mb-3 text-lg font-bold text-[#2E3A2F]">Where do you live?</legend>
        <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap">
          {COUNTRIES.map(({ id, name }) => (
            <label
              key={id}
              className={`relative flex min-h-12 cursor-pointer items-center justify-center rounded-full border-2 px-3 text-center font-bold has-[:focus-visible]:outline has-[:focus-visible]:outline-[3px] has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-[#A9552B] sm:px-6 ${country === id ? "border-[#2F6558] bg-[#2F6558] text-white" : "border-[#C9BD9F] bg-white text-[#2E3A2F]"}`}
            >
              <input
                type="radio"
                name="country"
                className="absolute opacity-0"
                checked={country === id}
                onChange={() => setCountry(id)}
              />
              {name}
            </label>
          ))}
        </div>
      </fieldset>

      <div aria-live="polite" className="mt-6">
        {FEES.map((f) => (
          <div key={f.id} hidden={country !== f.id}>
            <h2 className="!pt-0">Fees in {f.place}</h2>
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              {(
                [
                  [3, f.three, "A good, steady start"],
                  [5, f.five, "Recommended: the lesson stays fresh"],
                ] as const
              ).map(([classes, price, note]) => (
                <div
                  key={classes}
                  className={`rounded-2xl border-2 bg-white p-5 ${classes === 5 ? "border-[#D9A441]" : "border-[#E8DCC4]"}`}
                >
                  <h3 className="text-lg font-bold text-[#2E3A2F]">{classes} classes a week</h3>
                  <p className="mt-1 text-[#2E3A2F]">
                    <span className="text-4xl font-bold [font-family:var(--font-heading)]">
                      {f.symbol}
                      {price}
                    </span>{" "}
                    a month
                  </p>
                  <p className="mt-1 text-[15px] text-[#5F6B58]">{note}</p>
                </div>
              ))}
            </div>
            <WhatsAppButton
              href={whatsapp(
                `Assalamu Alaikum! We live in ${f.place}. I saw your fees and I'd like to book a free trial class for my child.`,
              )}
              className="mt-6"
            />
          </div>
        ))}
        <div hidden={country !== OTHER_ID}>
          <h2 className="!pt-0">Fees in the Gulf and other countries</h2>
          <p className="mt-3">
            Tell us your country and how many classes a week you would like, and we will send you
            the monthly fee in your own currency.
          </p>
          <WhatsAppButton
            href={whatsapp(
              "Assalamu Alaikum! I'd like to know the monthly fee for my child and book a free trial class. We live in: ",
            )}
            className="mt-6"
          />
        </div>
        <p className="mt-4 text-[15px] text-[#5F6B58]">
          Per child. One-to-one, 30 minutes each class. No registration fee.
        </p>
      </div>
    </div>
  )
}
