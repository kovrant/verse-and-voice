/**
 * Monthly fees per child for one-to-one, 30-minute classes: the owner's prices (31 Dec 2026).
 * The FAQ, the USA and Canada pages and public/llms.txt quote the 3-class price; change them together.
 */
// ponytail: hard-coded list; a settings row the teacher edits, if prices change often.
export const FEES = [
  { id: "usa", name: "USA", place: "the USA", currency: "USD", symbol: "$", three: 80, five: 130 },
  {
    id: "canada",
    name: "Canada",
    place: "Canada",
    currency: "CAD",
    symbol: "CA$",
    three: 130,
    five: 200,
  },
  { id: "uk", name: "UK", place: "the UK", currency: "GBP", symbol: "£", three: 50, five: 80 },
] as const

/** Gulf families and everyone else: no published price, they ask on WhatsApp. */
export const OTHER_ID = "gulf"
