/**
 * Section-level editing for the monthly report sheet in edit mode: a "Remove
 * section" button on every section and a way to add a new one. Plain DOM on
 * purpose: while editing, the sheet is contentEditable and React does not
 * re-render it (see ReportSheet), and leaving edit mode remounts it.
 * Everything marked data-edit-ui is stripped before saving (cleanHtml).
 */

export const EDIT_UI_ATTR = "data-edit-ui"

const REMOVE = "remove-section"

/** Fallback look for a new section when the sheet has none to copy (matches `Section`). */
const SECTION_CLASS = "relative mt-4 break-inside-avoid rounded-2xl border bg-white/70 px-5 py-3.5"
const HEADING_CLASS = "mb-1.5 flex items-center gap-2 font-heading text-[17px] font-bold"

function removeButton(): HTMLElement {
  const b = document.createElement("span")
  b.setAttribute(EDIT_UI_ATTR, REMOVE)
  b.setAttribute("role", "button")
  b.setAttribute("aria-label", "Remove this section")
  b.contentEditable = "false"
  b.textContent = "✕ Remove section"
  Object.assign(b.style, {
    position: "absolute",
    top: "10px",
    right: "12px",
    padding: "2px 10px",
    borderRadius: "999px",
    border: "1px solid #E8B4A6",
    background: "#FFF5F2",
    color: "#A2412A",
    fontSize: "11px",
    fontWeight: "700",
    cursor: "pointer",
    userSelect: "none",
  })
  return b
}

/**
 * Puts a remove button on every titled section that doesn't have one yet. The
 * summary tiles row (a section with no heading) is left alone: the button
 * would cover a tile, and tiles can be edited like text.
 */
export function addSectionControls(sheet: HTMLElement) {
  sheet.querySelectorAll("section").forEach((s) => {
    if (s.querySelector("h2") && !s.querySelector(`:scope > [${EDIT_UI_ATTR}="${REMOVE}"]`))
      s.append(removeButton())
  })
}

/** Click handler for the sheet: removes the section whose button was clicked. */
export function handleSheetClick(e: MouseEvent) {
  const btn = (e.target as Element | null)?.closest?.(`[${EDIT_UI_ATTR}="${REMOVE}"]`)
  if (!btn) return
  e.preventDefault()
  btn.closest("section")?.remove()
}

/** Adds a new section (heading + one line) after the last one and selects its heading. */
export function addSection(sheet: HTMLElement) {
  // Copy a titled section (the tiles row at the top is a section without a heading).
  const model = Array.from(sheet.querySelectorAll("section")).find((s) => s.querySelector("h2"))
  const section = model
    ? (model.cloneNode(false) as HTMLElement)
    : Object.assign(document.createElement("section"), { className: SECTION_CLASS })
  if (!model) section.style.borderColor = "#E6DAC6"

  const modelHeading = model?.querySelector("h2")
  const heading = modelHeading
    ? (modelHeading.cloneNode(true) as HTMLElement)
    : Object.assign(document.createElement("h2"), { className: HEADING_CLASS })
  if (!modelHeading) heading.style.color = "#1F4A33"
  // Keep the heading's decoration (the coloured dot), replace its words.
  Array.from(heading.childNodes).forEach((n) => n.nodeType === Node.TEXT_NODE && n.remove())
  const title = document.createTextNode("New section")
  heading.append(title)

  const line = document.createElement("p")
  line.style.fontSize = "13px"
  line.style.padding = "2px 0"
  line.textContent = "Write here…"

  section.append(heading, line, removeButton())
  const sections = sheet.querySelectorAll("section")
  if (sections.length) sections[sections.length - 1].after(section)
  else {
    const footer = sheet.querySelector("footer")
    if (footer) footer.before(section)
    else sheet.append(section)
  }

  section.scrollIntoView({ behavior: "smooth", block: "center" })
  const range = document.createRange()
  range.selectNodeContents(title)
  const sel = window.getSelection()
  sel?.removeAllRanges()
  sel?.addRange(range)
}

/** Drops edit buttons and any section left with nothing under its heading. */
export function stripEditUi(root: ParentNode) {
  root.querySelectorAll(`[${EDIT_UI_ATTR}]`).forEach((el) => el.remove())
  root.querySelectorAll("section").forEach((s) => {
    const body = Array.from(s.childNodes)
      .filter((n) => !(n instanceof Element && n.tagName === "H2"))
      .map((n) => n.textContent ?? "")
      .join("")
    if (!body.trim()) s.remove()
  })
}
