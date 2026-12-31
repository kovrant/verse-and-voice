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
  {
    id: "uae",
    name: "UAE",
    place: "the UAE",
    currency: "AED",
    symbol: "AED ",
    three: 300,
    five: 480,
  },
  {
    id: "qatar",
    name: "Qatar",
    place: "Qatar",
    currency: "QAR",
    symbol: "QAR ",
    three: 300,
    five: 480,
  },
  {
    id: "kuwait",
    name: "Kuwait",
    place: "Kuwait",
    currency: "KWD",
    symbol: "KWD ",
    three: 25,
    five: 40,
  },
  {
    id: "bahrain",
    name: "Bahrain",
    place: "Bahrain",
    currency: "BHD",
    symbol: "BHD ",
    three: 40,
    five: 60,
  },
] as const

/** Every other country: no published price, they ask on WhatsApp. */
export const OTHER_ID = "other"
