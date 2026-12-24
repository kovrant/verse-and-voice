import { ImageResponse } from "next/og"

import { brandMark } from "@/lib/brand-mark"

// A multiple of 48, which Google asks for to show the icon in search results.
export const size = { width: 192, height: 192 }
export const contentType = "image/png"

export default function Icon() {
  return new ImageResponse(
    // eslint-disable-next-line @next/next/no-img-element
    <img src={brandMark({ small: true })} width={192} height={192} alt="" />,
    size,
  )
}
