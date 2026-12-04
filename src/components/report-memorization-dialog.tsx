"use client"

import { Check, Plus, X } from "lucide-react"
import { type FormEvent, useEffect, useState } from "react"

import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { lessonKey, type ReportExtras, revisionKey } from "@/lib/monthly-report"
import { cn } from "@/lib/utils"

/**
 * The monthly report's only editor: the "Memorization & Revision" section.
 * Class data can be hidden (not changed); anything else is added by hand.
 * Saved per student per month; the rest of the sheet stays automatic.
 */
export function ReportMemorizationDialog({
  open,
  onOpenChange,
  title,
  classLessons,
  classRevisions,
  extras,
  suggestions,
  onSave,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  /** e.g. "Ahmed · November 2026" */
  title: string
  classLessons: { title: string; value: string }[]
  classRevisions: { title: string; times: number }[]
  extras: ReportExtras
  /** Surah and lesson names offered while typing. */
  suggestions: string[]
  onSave: (extras: ReportExtras) => Promise<boolean>
}) {
  const [draft, setDraft] = useState(extras)
  const [revisionInput, setRevisionInput] = useState("")
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState("")

  // Start from what's saved each time the form opens.
  useEffect(() => {
    if (!open) return
    setDraft(extras)
    setRevisionInput("")
    setError("")
  }, [open, extras])

  const hidden = new Set(draft.hidden)
  const toggleHidden = (key: string) =>
    setDraft((d) => ({
      ...d,
      hidden: d.hidden.includes(key) ? d.hidden.filter((k) => k !== key) : [...d.hidden, key],
    }))

  const setMemorized = (i: number, patch: Partial<ReportExtras["memorized"][number]>) =>
    setDraft((d) => ({
      ...d,
      memorized: d.memorized.map((m, j) => (j === i ? { ...m, ...patch } : m)),
    }))

  // "Al-Fil, Al-Kawthar, An-Nas" adds three at once.
  function addRevisions(e: FormEvent) {
    e.preventDefault()
    const have = new Set(draft.revisions.map((r) => r.toLowerCase()))
    const items = revisionInput
      .split(",")
      .map((s) => s.trim())
      .filter((s) => s && !have.has(s.toLowerCase()) && (have.add(s.toLowerCase()), true))
    if (items.length) setDraft((d) => ({ ...d, revisions: [...d.revisions, ...items] }))
    setRevisionInput("")
  }

  async function save() {
    setSaving(true)
    setError("")
    const ok = await onSave({
      ...draft,
      memorized: draft.memorized.filter((m) => m.title.trim()),
    })
    setSaving(false)
    if (ok) onOpenChange(false)
    else setError("Couldn't save. Please try again.")
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] max-w-xl overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Memorization &amp; Revision</DialogTitle>
          <DialogDescription>{title}</DialogDescription>
        </DialogHeader>

        <datalist id="report-suggestions">
          {suggestions.map((s) => (
            <option key={s} value={s} />
          ))}
        </datalist>

        {/* ── Memorized ── */}
        <section className="space-y-2">
          <h3 className="text-sm font-semibold">Memorized this month</h3>
          {classLessons.length > 0 && (
            <ul className="space-y-1.5">
              {classLessons.map((l) => {
                const key = lessonKey(l.title)
                const off = hidden.has(key)
                return (
                  <li
                    key={key}
                    className={cn(
                      "flex items-center justify-between gap-3 rounded-lg border px-3 py-2 text-sm",
                      off && "bg-muted/50",
                    )}
                  >
                    <span className={cn(off && "text-muted-foreground line-through")}>
                      {l.title} <span className="text-muted-foreground">· {l.value}</span>
                    </span>
                    <ShowToggle shown={!off} onClick={() => toggleHidden(key)} />
                  </li>
                )
              })}
            </ul>
          )}
          {draft.memorized.map((m, i) => (
            <div key={i} className="flex items-center gap-2">
              <Input
                value={m.title}
                onChange={(e) => setMemorized(i, { title: e.target.value })}
                placeholder="e.g. Surah Al-Fil"
                list="report-suggestions"
                maxLength={80}
                className="h-9 flex-[3]"
                autoFocus={!m.title}
              />
              <Input
                value={m.detail}
                onChange={(e) => setMemorized(i, { detail: e.target.value })}
                placeholder="Memorized ✓"
                maxLength={40}
                className="h-9 flex-[2]"
              />
              <RemoveButton
                label={`Remove ${m.title || "item"}`}
                onClick={() =>
                  setDraft((d) => ({ ...d, memorized: d.memorized.filter((_, j) => j !== i) }))
                }
              />
            </div>
          ))}
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() =>
              setDraft((d) => ({ ...d, memorized: [...d.memorized, { title: "", detail: "" }] }))
            }
          >
            <Plus className="mr-1 h-3.5 w-3.5" />
            Add memorized item
          </Button>
        </section>

        {/* ── Revised ── */}
        <section className="space-y-2 border-t pt-4">
          <h3 className="text-sm font-semibold">Revised this month</h3>
          <div className="flex flex-wrap gap-2">
            {classRevisions.map((r) => {
              const key = revisionKey(r.title)
              const off = hidden.has(key)
              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => toggleHidden(key)}
                  title={
                    off ? "Hidden from the report. Click to show." : "Click to hide from the report"
                  }
                  className={cn(
                    "inline-flex items-center gap-1 rounded-full border px-3 py-1 text-xs font-medium transition-colors",
                    off
                      ? "border-dashed text-muted-foreground line-through"
                      : "border-primary/30 bg-primary/10 text-foreground",
                  )}
                >
                  {!off && <Check className="h-3 w-3" />}
                  {r.times > 1 ? `${r.title} (×${r.times})` : r.title}
                </button>
              )
            })}
            {draft.revisions.map((r) => (
              <span
                key={r}
                className="inline-flex items-center gap-1 rounded-full bg-muted px-3 py-1 text-xs font-medium"
              >
                {r}
                <button
                  type="button"
                  aria-label={`Remove ${r}`}
                  onClick={() =>
                    setDraft((d) => ({ ...d, revisions: d.revisions.filter((x) => x !== r) }))
                  }
                  className="rounded-full p-0.5 hover:bg-background"
                >
                  <X className="h-3 w-3" />
                </button>
              </span>
            ))}
          </div>
          <form onSubmit={addRevisions} className="flex gap-2">
            <Input
              value={revisionInput}
              onChange={(e) => setRevisionInput(e.target.value)}
              placeholder="Type a surah or dua, or several separated by commas"
              list="report-suggestions"
              className="h-9"
            />
            <Button type="submit" size="sm" variant="outline" disabled={!revisionInput.trim()}>
              <Plus className="mr-1 h-3.5 w-3.5" />
              Add
            </Button>
          </form>
          {classRevisions.length > 0 && (
            <p className="text-xs text-muted-foreground">
              Ones with a ✓ come from your classes. Click one to hide it from the report.
            </p>
          )}
        </section>

        <p className="rounded-lg bg-muted/50 px-3 py-2 text-xs text-muted-foreground">
          These changes only affect this month&apos;s report. To track a surah in future classes,
          add it to the student&apos;s Memorization tab.
        </p>
        {error && <p className="text-sm text-destructive">{error}</p>}

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)} disabled={saving}>
            Cancel
          </Button>
          <Button onClick={() => void save()} disabled={saving}>
            {saving ? "Saving…" : "Save"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

function ShowToggle({ shown, onClick }: { shown: boolean; onClick: () => void }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={shown}
      onClick={onClick}
      className="flex shrink-0 items-center gap-2 text-xs text-muted-foreground"
    >
      {shown ? "Shown" : "Hidden"}
      <span
        className={cn(
          "relative h-5 w-9 rounded-full transition-colors",
          shown ? "bg-primary" : "bg-muted-foreground/30",
        )}
      >
        <span
          className={cn(
            "absolute top-0.5 h-4 w-4 rounded-full bg-white shadow transition-all",
            shown ? "left-[18px]" : "left-0.5",
          )}
        />
      </span>
    </button>
  )
}

function RemoveButton({ label, onClick }: { label: string; onClick: () => void }) {
  return (
    <button
      type="button"
      aria-label={label}
      onClick={onClick}
      className="rounded-md p-2 text-muted-foreground hover:bg-muted hover:text-foreground"
    >
      <X className="h-4 w-4" />
    </button>
  )
}
