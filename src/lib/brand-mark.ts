/**
 * The book logo as an SVG data URL, for the images drawn with ImageResponse (browser tab icon,
 * phone home-screen icon, link-preview card). Same drawing as `Logo` in welcome/site-chrome.tsx,
 * without the movement.
 * `small`: for the browser tab, where it shows at 16px: bigger book and bars, no star or page lines.
 * `square`: full-bleed corners, for iOS, which rounds them itself.
 */
export function brandMark({ small = false, square = false } = {}) {
  const colors = ["#6FA3A0", "#9D8BB5", "#C96F4F", "#E3B04B", "#8FA97A"]
  const heights = small ? [9, 14, 18, 14, 9] : [6, 10, 13, 10, 6]
  const [step, width, middle] = small ? [6.6, 4.4, 15] : [4.55, 2.7, 17.5]
  const bars = colors
    .map((c, i) => {
      const h = heights[i]
      const x = 24 + (i - 2) * step - width / 2
      return `<rect x="${x}" y="${middle - h / 2}" width="${width}" height="${h}" rx="${width / 2}" fill="${c}"/>`
    })
    .join("")
  const book = small
    ? `<path d="M5 29Q14.5 25 24 29V42Q14.5 38 5 42ZM24 29Q33.5 25 43 29V42Q33.5 38 24 42Z" fill="#fff" stroke="#2E3A2F" stroke-width="3" stroke-linejoin="round"/>`
    : `<path d="M9 29Q16.5 26 24 29V39Q16.5 36 9 39ZM24 29Q31.5 26 39 29V39Q31.5 36 24 39Z" fill="#fff" stroke="#2E3A2F" stroke-width="1.6" stroke-linejoin="round"/><path d="M12.5 31.6L20.5 31.2M12.5 34.4L20.5 34M27.5 31.2L35.5 31.6M27.5 34L35.5 34.4" stroke="#6B7F5B" stroke-width="1.2" stroke-linecap="round"/><g transform="translate(39 9.5)" fill="#E3B04B"><rect x="-3" y="-3" width="6" height="6"/><rect x="-3" y="-3" width="6" height="6" transform="rotate(45)"/></g>`
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="480" height="480" viewBox="0 0 48 48"><defs><linearGradient id="b" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#DCE6D2"/><stop offset="1" stop-color="#EFE5D3"/></linearGradient></defs><rect width="48" height="48" rx="${square ? 0 : 11}" fill="url(#b)"/>${bars}${book}</svg>`
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`
}
