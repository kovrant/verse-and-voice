"use client"

/* eslint-disable @next/next/no-img-element */

import { ChevronDown, ChevronUp, ImagePlus, Loader2, Mic, Moon, Plus, Trash2 } from "lucide-react"
import { useEffect, useRef, useState } from "react"

import { NamazStepCard } from "@/components/namaz-step-card"
import { NamazStudentsCard } from "@/components/namaz-teacher"
import { PageLoading } from "@/components/page-loading"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { safeUploadExtension } from "@/lib/media-upload"
import {
  flattenNamaz,
  NAMAZ_CARD_COLORS,
  NAMAZ_PART_SELECT,
  NAMAZ_STEP_SELECT,
  type NamazStep,
  type NamazStepPart,
  partsForStep,
} from "@/lib/namaz"
import { CACHE_FOREVER } from "@/lib/storage"
import { supabase } from "@/lib/supabase"
import { toast } from "@/lib/toast"
import { cn } from "@/lib/utils"

export default function NamazAdminPage() {
  const [steps, setSteps] = useState<NamazStep[]>([])
  const [parts, setParts] = useState<NamazStepPart[]>([])
  const [loading, setLoading] = useState(true)
  const [newTitle, setNewTitle] = useState("")
  const [newColor, setNewColor] = useState<string>(NAMAZ_CARD_COLORS[0])
  const [adding, setAdding] = useState(false)
  const [expanded, setExpanded] = useState<string | null>(null)
  const [partTitle, setPartTitle] = useState("")
  const [partArabic, setPartArabic] = useState("")
  const [partTranslation, setPartTranslation] = useState("")
  const [uploading, setUploading] = useState<string | null>(null)
  const fileRef = useRef<HTMLInputElement>(null)
  const uploadStepId = useRef<string | null>(null)

  async function load() {
    const [stepsRes, partsRes] = await Promise.all([
      supabase.from("namaz_steps").select(NAMAZ_STEP_SELECT).order("order_index"),
      supabase.from("namaz_step_parts").select(NAMAZ_PART_SELECT).order("order_index"),
    ])
    setSteps((stepsRes.data as NamazStep[]) || [])
    setParts((partsRes.data as NamazStepPart[]) || [])
    setLoading(false)
  }

  useEffect(() => {
    load()
  }, [])

  async function addStep() {
    const title = newTitle.trim()
    if (!title) return
    setAdding(true)
    const order_index = steps.length
    const { error } = await supabase.from("namaz_steps").insert({
      title,
      order_index,
      card_color: newColor,
    })
    setAdding(false)
    if (error) toast.error(error.message)
    else {
      setNewTitle("")
      toast.success("Step added")
      await load()
    }
  }

  async function deleteStep(id: string) {
    const { error } = await supabase.from("namaz_steps").delete().eq("id", id)
    if (error) toast.error(error.message)
    else {
      toast.success("Step deleted")
      await load()
    }
  }

  async function moveStep(id: string, dir: -1 | 1) {
    const idx = steps.findIndex((s) => s.id === id)
    const swap = steps[idx + dir]
    if (!swap) return
    const a = steps[idx]
    await Promise.all([
      supabase.from("namaz_steps").update({ order_index: swap.order_index }).eq("id", a.id),
      supabase.from("namaz_steps").update({ order_index: a.order_index }).eq("id", swap.id),
    ])
    await load()
  }

  async function uploadImage(stepId: string, file: File) {
    setUploading(stepId)
    const ext = safeUploadExtension(file.name, "png")
    const path = `namaz/${stepId}-${Math.random().toString(36).slice(2)}.${ext}`
    const { error: upErr } = await supabase.storage
      .from("memorization-images")
      .upload(path, file, { cacheControl: CACHE_FOREVER, upsert: true })
    if (upErr) {
      toast.error(upErr.message)
      setUploading(null)
      return
    }
    const { data } = supabase.storage.from("memorization-images").getPublicUrl(path)
    const { error } = await supabase
      .from("namaz_steps")
      .update({ image_url: data.publicUrl })
      .eq("id", stepId)
    setUploading(null)
    if (error) toast.error(error.message)
    else await load()
  }

  async function addPart(stepId: string) {
    const title = partTitle.trim()
    if (!title) return
    const existing = partsForStep(stepId, parts)
    const { error } = await supabase.from("namaz_step_parts").insert({
      step_id: stepId,
      title,
      arabic_text: partArabic.trim() || null,
      translation: partTranslation.trim() || null,
      order_index: existing.length,
    })
    if (error) toast.error(error.message)
    else {
      setPartTitle("")
      setPartArabic("")
      setPartTranslation("")
      toast.success("Part added")
      await load()
    }
  }

  /** Arabic or translation for a part — saved on blur, so the teacher can fix a word and click away. */
  async function savePartText(partId: string, field: "arabic_text" | "translation", value: string) {
    const { error } = await supabase
      .from("namaz_step_parts")
      .update({ [field]: value.trim() || null })
      .eq("id", partId)
    if (error) toast.error(error.message)
    else await load()
  }

  async function deletePart(partId: string) {
    const { error } = await supabase.from("namaz_step_parts").delete().eq("id", partId)
    if (error) toast.error(error.message)
    else await load()
  }

  if (loading) return <PageLoading variant="grid-cards" count={3} />

  return (
    <div className="space-y-6 animate-fade-in-up">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="mb-1 text-[28px] font-medium leading-8 text-text-primary flex items-center gap-2">
            <Moon className="h-7 w-7 text-icon-secondary" />
            Namaz
          </h1>
          <p className="text-sm leading-5 text-text-tertiary">
            See which part each student is on, and edit the steps they learn from.
          </p>
        </div>
        <Button asChild variant="outline">
          {/* Plain <a>, not <Link>: Permissions-Policy is fixed per document load, so a
              client-side navigation would keep this page's microphone=() block. */}
          <a href="/teacher/namaz/audio">
            <Mic className="h-4 w-4 mr-1" />
            Audio & review
          </a>
        </Button>
      </div>

      <NamazStudentsCard stops={flattenNamaz(steps, parts)} />

      <Card>
        <CardContent className="space-y-3 p-4">
          <p className="text-xs font-medium uppercase text-text-tertiary">Add step</p>
          <div className="flex flex-wrap gap-2">
            <Input
              placeholder="Step name e.g. Takbir"
              value={newTitle}
              onChange={(e) => setNewTitle(e.target.value)}
              className="max-w-xs"
            />
            <div className="flex gap-1">
              {NAMAZ_CARD_COLORS.map((c) => (
                <button
                  key={c}
                  type="button"
                  aria-label={`Color ${c}`}
                  onClick={() => setNewColor(c)}
                  className={cn(
                    "h-8 w-8 rounded-lg border-2 transition-colors",
                    newColor === c ? "border-text-primary" : "border-transparent",
                  )}
                  style={{ backgroundColor: c }}
                />
              ))}
            </div>
            <Button onClick={addStep} disabled={adding || !newTitle.trim()}>
              {adding ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Plus className="h-4 w-4 mr-1" />
              )}
              Add
            </Button>
          </div>
        </CardContent>
      </Card>

      <input
        ref={fileRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={(e) => {
          const file = e.target.files?.[0]
          const stepId = uploadStepId.current
          if (file && stepId) uploadImage(stepId, file)
          e.target.value = ""
        }}
      />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {steps.map((step, idx) => {
          const stepParts = partsForStep(step.id, parts)
          const open = expanded === step.id
          return (
            <div key={step.id} className="space-y-2">
              <NamazStepCard
                title={step.title}
                imageUrl={step.image_url}
                cardColor={step.card_color}
                clickable={false}
              />
              <div className="flex flex-wrap gap-1">
                <Button
                  size="sm"
                  variant="outline"
                  className="h-7 text-xs"
                  disabled={idx === 0}
                  onClick={() => moveStep(step.id, -1)}
                >
                  <ChevronUp className="h-3 w-3" />
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  className="h-7 text-xs"
                  disabled={idx === steps.length - 1}
                  onClick={() => moveStep(step.id, 1)}
                >
                  <ChevronDown className="h-3 w-3" />
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  className="h-7 text-xs"
                  disabled={uploading === step.id}
                  onClick={() => {
                    uploadStepId.current = step.id
                    fileRef.current?.click()
                  }}
                >
                  {uploading === step.id ? (
                    <Loader2 className="h-3 w-3 animate-spin" />
                  ) : (
                    <ImagePlus className="h-3 w-3 mr-1" />
                  )}
                  Image
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  className="h-7 text-xs"
                  onClick={() => setExpanded(open ? null : step.id)}
                >
                  Parts ({stepParts.length})
                </Button>
                <Button
                  size="sm"
                  variant="ghost"
                  className="h-7 text-xs text-destructive"
                  onClick={() => deleteStep(step.id)}
                >
                  <Trash2 className="h-3 w-3" />
                </Button>
              </div>
              {open && (
                <div className="space-y-2 rounded-xl border border-card-border bg-background-gray-primary p-3">
                  {stepParts.map((p) => (
                    <div
                      key={p.id}
                      className="space-y-1.5 border-b border-border-primary pb-2 last:border-0"
                    >
                      <div className="flex items-center justify-between text-sm">
                        <span className="font-medium text-text-primary">{p.title}</span>
                        <Button
                          size="sm"
                          variant="ghost"
                          className="h-6 text-destructive"
                          onClick={() => deletePart(p.id)}
                        >
                          <Trash2 className="h-3 w-3" />
                        </Button>
                      </div>
                      <textarea
                        dir="rtl"
                        lang="ar"
                        defaultValue={p.arabic_text ?? ""}
                        onBlur={(e) => {
                          if (e.target.value.trim() !== (p.arabic_text ?? "").trim()) {
                            void savePartText(p.id, "arabic_text", e.target.value)
                          }
                        }}
                        placeholder="Arabic the student recites (optional)"
                        rows={2}
                        className="w-full rounded-lg border border-card-border bg-card-background px-3 py-2 font-hadith text-lg leading-loose text-text-primary shadow-xs outline-none placeholder:font-sans placeholder:text-xs placeholder:text-text-tertiary focus-visible:border-primary"
                      />
                      <textarea
                        defaultValue={p.translation ?? ""}
                        onBlur={(e) => {
                          if (e.target.value.trim() !== (p.translation ?? "").trim()) {
                            void savePartText(p.id, "translation", e.target.value)
                          }
                        }}
                        placeholder="English meaning (optional)"
                        rows={2}
                        className="w-full rounded-lg border border-card-border bg-card-background px-3 py-2 text-sm text-text-primary shadow-xs outline-none placeholder:text-xs placeholder:text-text-tertiary focus-visible:border-primary"
                      />
                    </div>
                  ))}
                  <div className="space-y-2">
                    <div className="flex gap-2">
                      <Input
                        placeholder="Part e.g. Atahiyatu"
                        value={partTitle}
                        onChange={(e) => setPartTitle(e.target.value)}
                        className="h-8 text-sm"
                      />
                      <Button size="sm" className="h-8" onClick={() => addPart(step.id)}>
                        Add
                      </Button>
                    </div>
                    <Input
                      dir="rtl"
                      lang="ar"
                      placeholder="Arabic (optional)"
                      value={partArabic}
                      onChange={(e) => setPartArabic(e.target.value)}
                      className="h-9 font-hadith text-base"
                    />
                    <Input
                      placeholder="English meaning (optional)"
                      value={partTranslation}
                      onChange={(e) => setPartTranslation(e.target.value)}
                      className="h-9 text-sm"
                    />
                  </div>
                </div>
              )}
            </div>
          )
        })}
      </div>
    </div>
  )
}
