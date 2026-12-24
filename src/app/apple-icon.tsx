import { ImageResponse } from "next/og"

import { brandMark } from "@/lib/brand-mark"

export const size = { width: 180, height: 180 }
export const contentType = "image/png"

/** Phone home-screen icon, and the organization logo in the homepage's structured data. */
export default function AppleIcon() {
  return new ImageResponse(
    // eslint-disable-next-line @next/next/no-img-element
    <img src={brandMark({ square: true })} width={180} height={180} alt="" />,
    size,
  )
}
