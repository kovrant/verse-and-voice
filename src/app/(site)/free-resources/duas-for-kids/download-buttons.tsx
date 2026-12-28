"use client"

import { useRef } from "react"

import type { DUA_DOWNLOADS } from "@/lib/chart-counts"

const FILES: {
  key: "color" | "coloring"
  label: string
  count: (typeof DUA_DOWNLOADS)[number]
  look: string
}[] = [
  {
    key: "color",
    label: "Download in color",
    count: "Duas in color",
    look: "bg-gradient-to-r from-[#D98363] to-[#E3B04B] !text-[#2E3A2F] shadow-[0_8px_24px_rgba(201,111,79,0.28)]",
  },
  {
    key: "coloring",
    label: "Download coloring pages",
    count: "Duas to color in",
    look: "border-2 border-[#2E3A2F] bg-white !text-[#2E3A2F]",
  },
]

/** The two PDFs, in US Letter, with A4 one tap away. A download adds 1 to the teacher's daily number. */
export function DownloadButtons({ className = "" }: { className?: string }) {
  const counted = useRef(new Set<string>())

  function count(design: string) {
    if (counted.current.has(design)) return
    counted.current.add(design)
    fetch("/api/chart-count", {
      method: "POST",
      body: JSON.stringify({ action: "saved", design }),
      keepalive: true,
    }).catch(() => {})
  }

  return (
    <div className={`flex flex-col gap-4 sm:flex-row ${className}`}>
      {FILES.map((f) => (
        <div key={f.key} className="text-center">
          <a
            href={`/downloads/duas-for-kids-${f.key}-letter.pdf`}
            download
            onClick={() => count(f.count)}
            className={`flex min-h-[52px] items-center justify-center whitespace-nowrap rounded-full px-6 text-[17px] font-bold !no-underline transition-transform [font-family:var(--font-heading)] hover:-translate-y-0.5 motion-reduce:transform-none ${f.look}`}
          >
            {f.label}
          </a>
          <a
            href={`/downloads/duas-for-kids-${f.key}-a4.pdf`}
            download
            onClick={() => count(f.count)}
            aria-label={`${f.label}, A4 paper`}
            className="inline-block px-3 py-2 text-sm font-semibold !text-[#56684A] underline underline-offset-2"
          >
            A4 paper
          </a>
        </div>
      ))}
    </div>
  )
}
