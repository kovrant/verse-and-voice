"use client"

/* eslint-disable @next/next/no-img-element -- images are remote Supabase URLs; next/image's remotePatterns + layout constraints aren't worth it for this internal admin tool */

import {
  ArrowUpRight,
  BookOpen,
  Check,
  ChevronLeft,
  ChevronRight,
  Clock,
  SlidersHorizontal,
  Sparkles,
  Square,
  X,
} from "lucide-react"
import dynamic from "next/dynamic"
import { useCallback, useEffect, useRef, useState } from "react"

import { EdgeDrawer } from "@/components/edge-drawer"
import { InlineLoader } from "@/components/page-loading"
import { QaidaLetterCard } from "@/components/qaida-letter-card"
import { getActiveRound, type QuranRound } from "@/components/quran-progress"
import { useSidebarVisibility } from "@/components/sidebar-visibility"
import { StudentTajweedAlert } from "@/components/student-tajweed-alert"
import { QaidaSlideButton, TeacherQaidaCardPanel } from "@/components/teacher-qaida-card-panel"
import { TeacherTajweedPanel } from "@/components/teacher-tajweed-panel"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Textarea } from "@/components/ui/textarea"
import { syncQuranRoundAchievements } from "@/lib/achievements"
import { MEM_ITEM_SELECT, type MemItem } from "@/lib/memorization"
import {
  clearBookmark,
  loadBookmark,
  saveBookmark,
  savePageKeepingBookmark,
} from "@/lib/para-progress"
import { prefetchParaUrls } from "@/lib/pdf-document-cache"
import { paraLabel, QAIDA_PARA } from "@/lib/qaida"
import { DEFAULT_QAIDA_CARD, type QaidaCardState } from "@/lib/qaida-cards"
import { supabase } from "@/lib/supabase"
import type { TajweedRule } from "@/lib/tajweed/rules"
import { toast } from "@/lib/toast"
import { type PointerState, useClassChannel } from "@/lib/use-class-channel"
import { cn, formatLocalDate, formatSessionDuration } from "@/lib/utils"

// react-pdf renders client-side only.
const SyncedPdfViewer = dynamic(
  () => import("@/components/synced-pdf-viewer").then((m) => m.SyncedPdfViewer),
  {
    ssr: false,
    loading: () => <InlineLoader label="Opening document…" />,
  },
)

interface QuranPara {
  id: string
  title: string
  file_url: string
  file_type: string
  meta: { para_number?: number; [key: string]: unknown } | null
}

interface LiveSessionProps {
  student: { id: string; name: string; guardian_name: string }
  rounds: QuranRound[]
  memItems: MemItem[]
  paras: QuranPara[]
  initialParaNumber: number
  // Returns false if the save failed so the live session can recover.
  onEnd: (sessionData: SessionEndData) => void | boolean | Promise<void | boolean>
  onMemItemsChange: (items: MemItem[]) => void
  onRoundsChange: (rounds: QuranRound[]) => void
}

export interface SessionEndData {
  startedAt: Date
  endedAt: Date
  durationSeconds: number
  startingPara: number
  /** Page the class opened on (the resumed bookmark), for the monthly report's pages read. */
  startingPage: number
  endingPara: number
  endingPage: number
  endingLine?: number | null
  endingPointerX?: number | null
  endingPointerY?: number | null
  parasCovered: number[]
  memorizationRevised: string[]
  notes: string
}

function formatTimer(seconds: number): string {
  const h = Math.floor(seconds / 3600)
  const m = Math.floor((seconds % 3600) / 60)
  const s = seconds % 60
  const pad = (n: number) => n.toString().padStart(2, "0")
  return h > 0 ? `${pad(h)}:${pad(m)}:${pad(s)}` : `${pad(m)}:${pad(s)}`
}

function SessionTimer({ startedAt }: { startedAt: Date }) {
  const [elapsed, setElapsed] = useState(() =>
    Math.max(0, Math.floor((Date.now() - startedAt.getTime()) / 1000)),
  )

  useEffect(() => {
    const interval = setInterval(() => {
      setElapsed(Math.max(0, Math.floor((Date.now() - startedAt.getTime()) / 1000)))
    }, 1000)
    return () => clearInterval(interval)
  }, [startedAt])

  return (
    <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-card-background border border-card-border">
      <Clock className="h-3.5 w-3.5 text-primary" />
      <span className="text-sm font-semibold text-text-primary tabular-nums">
        {formatTimer(elapsed)}
      </span>
    </div>
  )
}

export default function LiveSession({
  student,
  rounds,
  memItems,
  paras,
  initialParaNumber,
  onEnd,
  onMemItemsChange,
  onRoundsChange,
}: LiveSessionProps) {
  const [currentParaNumber, setCurrentParaNumber] = useState(initialParaNumber)
  const [parasViewed, setParasViewed] = useState<Set<number>>(() => new Set([initialParaNumber]))
  const [pdfPage, setPdfPage] = useState(1)
  const [currentPointer, setCurrentPointer] = useState<PointerState | null>(null)
  const currentPointerRef = useRef<PointerState | null>(null)
  currentPointerRef.current = currentPointer
  const [startedAt] = useState(() => new Date())
  // Both side panels start closed so the lesson gets the whole screen; edge tabs open them.
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [cardPanelOpen, setCardPanelOpen] = useState(false)
  const [revisionPick, setRevisionPick] = useState<MemItem | null>(null)
  const [revisionsThisSession, setRevisionsThisSession] = useState<string[]>([])
  const [sessionRules, setSessionRules] = useState<string[]>([])
  const [activeTajweedRule, setActiveTajweedRule] = useState<TajweedRule | null>(null)
  // Live Qaida card (Cards mode). Not saved: each class starts on the plain PDF.
  const [qaidaCard, setQaidaCard] = useState<QaidaCardState>(DEFAULT_QAIDA_CARD)
  const qaidaCardRef = useRef(qaidaCard)
  qaidaCardRef.current = qaidaCard
  const [showEndDialog, setShowEndDialog] = useState(false)
  const [notes, setNotes] = useState("")
  const [saving, setSaving] = useState(false)
  const containerRef = useRef<HTMLDivElement>(null)
  const { setVisible: setAppSidebarVisible } = useSidebarVisibility()

  // Hide the app sidebar for the duration of the live session; restore on unmount.
  useEffect(() => {
    setAppSidebarVisible(false)
    return () => setAppSidebarVisible(true)
  }, [setAppSidebarVisible])

  // Beforeunload guard
  useEffect(() => {
    const handler = (e: BeforeUnloadEvent) => {
      e.preventDefault()
      e.returnValue = ""
    }
    window.addEventListener("beforeunload", handler)
    return () => window.removeEventListener("beforeunload", handler)
  }, [])

  // Arrow keys page through the PDF (handled inside <SyncedPdfViewer>).
  // Para switching is an explicit button in the top bar.

  const currentPara = paras.find((p) => p.meta?.para_number === currentParaNumber) || null
  // Qaida (para 0) is a single book: page navigation only, no para switching.
  const isQaida = currentParaNumber === QAIDA_PARA

  // Warm the PDF cache for nearby paras so para switches don't flash white.
  useEffect(() => {
    if (currentParaNumber === QAIDA_PARA) return // no para switches to warm for
    const urlByPara: Record<number, string> = {}
    for (const p of paras) {
      const n = Number(p.meta?.para_number)
      if (n && p.file_url) urlByPara[n] = p.file_url
    }
    prefetchParaUrls(urlByPara, currentParaNumber)
  }, [paras, currentParaNumber])

  function navigatePara(direction: "prev" | "next") {
    const next = direction === "prev" ? currentParaNumber - 1 : currentParaNumber + 1
    if (isQaida || next < 1 || next > 30) return
    setCurrentParaNumber(next)
    setPdfPage(1)
    setCurrentPointer(null)
    sendPointer(null)
    loadBookmark(student.id, next).then((bm) => {
      if (currentParaRef.current === next) {
        if (typeof bm.line === "number") {
          restoreBookmark({ x: bm.x ?? 0.5, y: bm.y ?? 0.5, line: bm.line }, bm.page)
        } else if (bm.page > 1) {
          setPdfPage(bm.page)
        }
      }
    })
    setParasViewed((prev) => {
      const s = new Set(Array.from(prev))
      s.add(next)
      return s
    })
  }

  // ── Realtime: the teacher hosts the live class channel ──
  // Echo guard by VALUE: remember the last position the student pushed us to and
  // only broadcast when ours differs — immune to duplicate/no-op broadcasts.
  const lastRemote = useRef<{ paraNumber: number; page: number } | null>(null)
  // Notify the teacher's bell about the join only once per session (presence can
  // flap / re-fire). The in-session "Student joined" pill updates regardless.
  const joinNotifiedRef = useRef(false)
  const {
    live: studentJoined,
    peerDevice,
    sendNav,
    sendScroll: _sendScroll,
    sendPointer,
    sendTajweedRule,
    sendQaidaCard,
    endClass,
  } = useClassChannel({
    studentId: student.id,
    role: "teacher",
    onNav: (nav) => {
      // The teacher leads the para; only accept the student's PAGE turns within
      // the teacher's current para. Ignore any other-para position (e.g. the
      // student's pre-sync default of para 1), which must not move the teacher.
      if (nav.paraNumber !== currentParaNumber) return
      if (nav.page === pdfPage) return
      lastRemote.current = { paraNumber: nav.paraNumber, page: nav.page }
      setPdfPage(nav.page)
    },
    // Scroll is teacher-led — student follows the teacher, not vice versa.
    // A student just joined → push our authoritative position so they land here,
    // and record a one-time "student joined" notification for the teacher.
    onPeerJoin: () => {
      sendNav({ paraNumber: currentParaNumber, page: pdfPage })
      if (currentPointerRef.current) {
        sendPointer(currentPointerRef.current)
      }
      // The card as it is now, without replaying the last celebration.
      sendQaidaCard({ ...qaidaCardRef.current, effect: null })
      if (joinNotifiedRef.current) return
      joinNotifiedRef.current = true
      void fetch("/api/live-class/notify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ event: "joined", student_id: student.id }),
      }).catch(() => {})
    },
  })

  const updateQaidaCard = useCallback(
    (next: QaidaCardState) => {
      setQaidaCard(next)
      sendQaidaCard(next)
    },
    [sendQaidaCard],
  )

  const handleSendTajweedRule = useCallback(
    (rule: TajweedRule) => {
      setActiveTajweedRule(rule)
      sendTajweedRule(rule)
      const label = `${rule.title} (${rule.nameUrdu})`
      setSessionRules((prev) => (prev.includes(label) ? prev : [...prev, label]))
    },
    [sendTajweedRule],
  )

  // Announce the class going live to the student (durable notification) once.
  // The ref only skips the round-trip within one mount — StrictMode, HMR and
  // back-navigation all remount and reset it, so the server dedupes too.
  const liveNotifiedRef = useRef<string | null>(null)
  useEffect(() => {
    if (liveNotifiedRef.current === student.id) return
    liveNotifiedRef.current = student.id
    void fetch("/api/live-class/notify", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ event: "started", student_id: student.id }),
    }).catch(() => {})
  }, [student.id])

  // Broadcast the teacher's position on every local change (skip our own echoes).
  useEffect(() => {
    const lr = lastRemote.current
    if (lr && lr.paraNumber === currentParaNumber && lr.page === pdfPage) return
    sendNav({ paraNumber: currentParaNumber, page: pdfPage })
  }, [currentParaNumber, pdfPage, sendNav])

  // ── Persist the reading position & bookmark (student_para_progress) ──
  const currentParaRef = useRef(currentParaNumber)
  currentParaRef.current = currentParaNumber
  const pdfPageRef = useRef(pdfPage)
  pdfPageRef.current = pdfPage

  // Restoring a bookmark also sets the page, and the viewer answers a page change
  // with "pointer cleared" — which used to wipe the bookmark we had just restored,
  // leaving nothing to send when the student joined. Ignore that one clear.
  const restoringRef = useRef(false)

  /**
   * Put a stored bookmark back on screen (and on the student's screen).
   * Setting the page makes the viewer report "pointer cleared"; `restoringRef`
   * swallows that one, and the re-set a moment later (a fresh object, so the
   * viewer re-applies it) puts the highlight back after the page has settled.
   */
  const restoreBookmark = useCallback(
    (pointer: PointerState, page?: number) => {
      restoringRef.current = true
      if (typeof page === "number" && page > 0) setPdfPage(page)
      setCurrentPointer(pointer)
      sendPointer(pointer)
      setTimeout(() => {
        restoringRef.current = false
        setCurrentPointer({ ...pointer })
      }, 250)
    },
    [sendPointer],
  )

  const handleClearPointer = useCallback(() => {
    setCurrentPointer(null)
    sendPointer(null)
    void clearBookmark(student.id, currentParaNumber, pdfPage)
  }, [student.id, currentParaNumber, pdfPage, sendPointer])

  const handlePointerChange = useCallback(
    (pointer: PointerState | null) => {
      if (!pointer && restoringRef.current) return
      setCurrentPointer(pointer)
      sendPointer(pointer)
      // The viewer also reports null when the page turns, which must NOT wipe the
      // stored bookmark — only an explicit clear (the X) or a new bookmark writes.
      if (pointer) {
        void saveBookmark(student.id, currentParaNumber, {
          page: pdfPage,
          line: pointer.line,
          x: pointer.x,
          y: pointer.y,
        })
      }
    },
    [sendPointer, student.id, currentParaNumber, pdfPage],
  )

  const handlePageChange = useCallback(
    (nextPage: number) => {
      setPdfPage(nextPage)
      setCurrentPointer(null)
      sendPointer(null)
    },
    [sendPointer],
  )

  // Debounced save of the current page for this para.
  useEffect(() => {
    const t = setTimeout(() => {
      void savePageKeepingBookmark(student.id, currentParaNumber, pdfPage)
    }, 1200)
    return () => clearTimeout(t)
  }, [student.id, currentParaNumber, pdfPage])

  // Resume the starting para at its last-read page & bookmark (once, on open).
  const resumedRef = useRef(false)
  const startingPageRef = useRef(1)
  useEffect(() => {
    if (resumedRef.current) return
    resumedRef.current = true
    loadBookmark(student.id, initialParaNumber).then((bm) => {
      if (currentParaRef.current === initialParaNumber) {
        if (bm.page > 0) startingPageRef.current = bm.page
        if (typeof bm.line === "number") {
          restoreBookmark({ x: bm.x ?? 0.5, y: bm.y ?? 0.5, line: bm.line }, bm.page)
        } else if (bm.page > 1) {
          setPdfPage(bm.page)
        }
      }
    })
  }, [student.id, initialParaNumber, restoreBookmark])

  // Memorization
  const memorizing = memItems.filter((m) => m.status === "memorizing")
  const memorized = memItems.filter((m) => m.status === "memorized")

  function pickRevision() {
    if (memorized.length === 0) return
    const assigned = memorized.filter((m) => m.revision_assigned_at)
    const base = assigned.length > 0 ? assigned : memorized
    const sorted = [...base].sort((a, b) => {
      const aTime = a.last_revised_at ? new Date(a.last_revised_at).getTime() : 0
      const bTime = b.last_revised_at ? new Date(b.last_revised_at).getTime() : 0
      return aTime - bTime
    })
    // "Another" should actually change the pick: exclude the current one, then
    // choose randomly among the least-recently-revised few for some variety.
    const pool = revisionPick ? sorted.filter((m) => m.id !== revisionPick.id) : sorted
    const candidates = pool.length > 0 ? pool : sorted
    const topN = candidates.slice(0, Math.min(3, candidates.length))
    setRevisionPick(topN[Math.floor(Math.random() * topN.length)])
  }

  async function markRevised(id: string) {
    const { error } = await supabase
      .from("student_memorization")
      .update({
        revision_assigned_at: null,
        last_revised_at: new Date().toISOString(),
      })
      .eq("id", id)

    if (error) {
      toast.error(`Couldn't record revision: ${error.message}`)
      return
    }

    // Only count the revision once the DB write succeeded, and only if the item
    // actually has a title (avoid pushing undefined into the string[]).
    const item = memItems.find((m) => m.id === id)
    const title = item?.memorization_catalog?.title
    if (title) {
      setRevisionsThisSession((prev) => [...prev, title])
    }

    const { data } = await supabase
      .from("student_memorization")
      .select(MEM_ITEM_SELECT)
      .eq("student_id", student.id)
      .order("created_at", { ascending: false })
    onMemItemsChange((data as unknown as MemItem[]) || [])
    setRevisionPick(null)
  }

  // Advance para progress
  const activeRound = getActiveRound(rounds)

  async function advancePara() {
    if (!activeRound) return
    const before = {
      desc: activeRound.desc_completed || 0,
      asc: activeRound.asc_completed || 0,
      completed_at: activeRound.completed_at,
    }
    // Finishing the final para completes the round. asc_completed is 1-indexed
    // ("currently on para N"), and the DB caps it at 30 — so we must not write 31.
    // Instead mark the round completed using the same shape as a finished round.
    const finishing = currentParaNumber >= 30
    const update = finishing
      ? {
          desc_completed: 30,
          asc_completed: 0,
          completed_at: formatLocalDate(),
        }
      : { asc_completed: currentParaNumber + 1 }

    const { error } = await supabase.from("quran_rounds").update(update).eq("id", activeRound.id)

    if (error) {
      toast.error(`Couldn't update progress: ${error.message}`)
      return
    }

    void syncQuranRoundAchievements(
      student.id,
      activeRound,
      before,
      finishing
        ? { desc: 30, asc: 0, completed_at: update.completed_at ?? null }
        : { ...before, asc: currentParaNumber + 1 },
    )

    const { data } = await supabase
      .from("quran_rounds")
      .select("*")
      .eq("student_id", student.id)
      .order("round_number", { ascending: true })
    onRoundsChange(data || [])

    if (finishing) toast.success("Round complete — all 30 paras done!")
  }

  const canAdvance =
    activeRound && !isQaida && currentParaNumber >= (activeRound.asc_completed || 1)

  const openEndDialog = () => {
    if (!notes.trim() && sessionRules.length > 0) {
      setNotes(`Practiced Tajweed rules: ${sessionRules.join(", ")}`)
    }
    setShowEndDialog(true)
  }

  // End class
  async function handleEndClass() {
    setSaving(true)
    // Tell the student first so they close immediately (before the channel is
    // torn down on unmount — presence-leave alone is too slow/unreliable).
    await endClass()
    const endedAt = new Date()
    const sessionData: SessionEndData = {
      startedAt,
      endedAt,
      durationSeconds: Math.floor((endedAt.getTime() - startedAt.getTime()) / 1000),
      startingPara: initialParaNumber,
      startingPage: startingPageRef.current,
      endingPara: currentParaNumber,
      endingPage: pdfPage,
      endingLine: currentPointer?.line ?? null,
      endingPointerX: currentPointer?.x ?? null,
      endingPointerY: currentPointer?.y ?? null,
      parasCovered: Array.from(parasViewed).sort((a, b) => a - b),
      memorizationRevised: revisionsThisSession,
      notes,
    }

    await saveBookmark(student.id, currentParaNumber, {
      page: pdfPage,
      line: currentPointer?.line,
      x: currentPointer?.x,
      y: currentPointer?.y,
    }).catch(() => {})

    try {
      const result = await onEnd(sessionData)
      // A false result means the save failed — re-enable the button so the
      // teacher can retry instead of being stuck on "Saving..." forever.
      if (result === false) setSaving(false)
    } catch (e) {
      console.error("Failed to end session:", e)
      toast.error("Couldn't save the session. Please try again.")
      setSaving(false)
    }
  }

  return (
    <div ref={containerRef} className="fixed inset-0 z-50 flex flex-col bg-background">
      {/* Top Bar */}
      <div className="flex items-center justify-between px-4 py-2.5 border-b border-border-primary bg-card-background">
        <div className="flex items-center gap-4">
          {/* Student name */}
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-full bg-primary text-primary-foreground text-sm font-medium">
              {(student.name || "?").charAt(0)}
            </div>
            <span className="font-medium text-sm text-text-primary">{student.name}</span>
          </div>

          <div className="h-5 w-px bg-border" />

          {/* Para switcher — explicit buttons (the ← → arrows page the PDF). */}
          {isQaida ? (
            <div className="flex items-center gap-3">
              <span className="text-sm font-semibold text-primary">Norani Qaida</span>
              {/* PDF | Cards: what the child sees */}
              <div className="flex rounded-lg border border-border-primary p-0.5 text-xs font-medium">
                {(["PDF", "Cards"] as const).map((mode) => {
                  const on = mode === "Cards"
                  return (
                    <button
                      key={mode}
                      type="button"
                      onClick={() => updateQaidaCard({ ...qaidaCard, on, effect: null })}
                      className={cn(
                        "rounded-md px-2.5 py-1",
                        qaidaCard.on === on
                          ? "bg-primary text-primary-foreground"
                          : "text-text-tertiary hover:text-text-primary",
                      )}
                    >
                      {mode}
                    </button>
                  )
                })}
              </div>
            </div>
          ) : (
            <div className="flex items-center gap-2">
              <span className="text-sm font-medium text-text-primary">
                Para <span className="text-primary font-semibold">{currentParaNumber}</span>
                <span className="text-text-tertiary text-xs ml-1">/ 30</span>
              </span>
              <Button
                variant="ghost"
                size="sm"
                className="h-7 px-2"
                onClick={() => navigatePara("prev")}
                disabled={currentParaNumber <= 1}
              >
                <ChevronLeft className="h-4 w-4" />
                <span className="ml-0.5 hidden sm:inline">Prev para</span>
              </Button>
              <Button
                variant="outline"
                size="sm"
                className="h-7 px-2.5"
                onClick={() => navigatePara("next")}
                disabled={currentParaNumber >= 30}
              >
                <span className="mr-0.5 hidden sm:inline">Next para</span>
                <ChevronRight className="h-4 w-4" />
              </Button>
            </div>
          )}

          <div className="h-5 w-px bg-border" />

          {/* Live presence & student device */}
          <span
            className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-medium ${
              studentJoined
                ? "bg-green-500/10 text-green-600"
                : "bg-background-gray-secondary text-text-tertiary"
            }`}
          >
            <span
              className={`h-1.5 w-1.5 rounded-full ${
                studentJoined ? "bg-green-500 animate-pulse" : "bg-muted-foreground/50"
              }`}
            />
            {studentJoined ? (
              <span>
                Student joined
                {peerDevice ? (
                  <span className="ml-1.5 font-normal text-green-700/90 dark:text-green-300/90">
                    · {peerDevice.label}
                  </span>
                ) : null}
              </span>
            ) : (
              "Waiting for student…"
            )}
          </span>

          {/* Bookmark Badge Indicator */}
          {currentPointer?.line ? (
            <div className="hidden sm:flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-primary/10 border border-primary/30 text-primary text-xs font-medium animate-fade-in">
              <span>📍</span>
              <span>Bookmark: Line {currentPointer.line}</span>
              <button
                type="button"
                onClick={handleClearPointer}
                aria-label="Remove bookmark"
                title="Remove bookmark"
                className="ml-0.5 rounded-full p-0.5 hover:bg-primary/20 text-primary transition-colors"
              >
                <X className="h-3 w-3" />
              </button>
            </div>
          ) : null}
        </div>

        <div className="flex items-center gap-2 sm:gap-3">
          {/* Tajweed Cards Deck Toggle */}
          <Button
            variant={sidebarOpen ? "default" : "outline"}
            size="sm"
            onClick={() => setSidebarOpen(!sidebarOpen)}
            className={cn(
              "gap-1.5 h-8 font-medium text-xs rounded-full transition-colors",
              sidebarOpen
                ? "bg-amber-500 hover:bg-amber-600 text-white border-transparent"
                : "border-card-border hover:bg-background-gray-primary text-text-primary",
            )}
            title={sidebarOpen ? "Hide Tajweed Cards Deck" : "Show Tajweed Cards Deck"}
          >
            <Sparkles className="h-3.5 w-3.5 text-amber-500" />
            <span className="hidden sm:inline">Tajweed Deck</span>
            <span className="sm:hidden">Rules</span>
            {sessionRules.length > 0 && (
              <span
                className={cn(
                  "flex h-4 min-w-[16px] px-1 items-center justify-center rounded-full text-[11px] font-semibold",
                  sidebarOpen ? "bg-white/25 text-white" : "bg-primary/10 text-primary",
                )}
              >
                {sessionRules.length}
              </span>
            )}
          </Button>

          {/* Timer — white pill, deep ink digits */}
          <SessionTimer startedAt={startedAt} />

          {/* End Class */}
          <Button variant="destructive" size="sm" onClick={openEndDialog} className="gap-1.5">
            <Square className="h-3 w-3 fill-current" />
            End Class
          </Button>
        </div>
      </div>

      {/* Main content */}
      <div className="relative flex-1 flex overflow-hidden">
        {/* Left drawer: Teacher Tajweed Card Deck */}
        <EdgeDrawer
          side="left"
          open={sidebarOpen}
          onToggle={() => setSidebarOpen((o) => !o)}
          label="Tajweed"
          icon={<Sparkles className="h-4 w-4 text-amber-500" />}
          badge={sessionRules.length}
        >
          <TeacherTajweedPanel
            onSendRule={handleSendTajweedRule}
            sessionRulesCount={sessionRules.length}
            sessionFooter={
              <div className="space-y-2.5">
                {canAdvance && (
                  <button
                    type="button"
                    onClick={advancePara}
                    className="w-full flex items-center justify-center gap-1.5 rounded-lg px-2.5 py-1.5 bg-primary/10 border border-primary/30 text-primary text-xs font-medium hover:bg-primary hover:text-primary-foreground transition-colors"
                  >
                    <ArrowUpRight className="h-3.5 w-3.5" />
                    Advance to Para {currentParaNumber + 1}
                  </button>
                )}
                {activeRound && (
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-text-tertiary">Current Round</span>
                    <span className="font-semibold text-text-primary">
                      {activeRound.type === "qaida"
                        ? "Norani Qaida"
                        : `Para ${activeRound.asc_completed || 1}`}
                    </span>
                  </div>
                )}
                {memorizing.length > 0 && (
                  <div className="text-xs pt-1 border-t border-border-primary">
                    <span className="text-text-tertiary block text-[11px] font-medium uppercase">
                      Currently Memorizing:
                    </span>
                    <span className="font-medium text-text-primary">
                      {memorizing
                        .map((m) => m.memorization_catalog?.title)
                        .filter(Boolean)
                        .join(", ")}
                    </span>
                  </div>
                )}
                {memorized.length > 0 && (
                  <div className="space-y-1.5 pt-1 border-t border-border-primary">
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-text-tertiary">Revision ({memorized.length})</span>
                      <button
                        type="button"
                        onClick={pickRevision}
                        className="text-primary font-medium hover:underline"
                      >
                        🎲 Pick Random
                      </button>
                    </div>
                    {revisionPick && (
                      <div className="rounded-lg border border-card-border bg-card-background p-2 text-xs flex items-center justify-between gap-1">
                        <span className="font-medium truncate text-text-primary">
                          {revisionPick.memorization_catalog?.title}
                        </span>
                        <Button
                          size="sm"
                          className="h-6 px-2 text-[11px]"
                          onClick={() => markRevised(revisionPick.id)}
                        >
                          <Check className="h-3 w-3 mr-0.5" />
                          Done
                        </Button>
                      </div>
                    )}
                  </div>
                )}
                <div className="text-[11px] text-text-tertiary pt-1 border-t border-border-primary flex justify-between">
                  <span>
                    Paras viewed: <strong className="text-text-primary">{parasViewed.size}</strong>
                  </span>
                  <span>
                    Revisions:{" "}
                    <strong className="text-text-primary">{revisionsThisSession.length}</strong>
                  </span>
                </div>
              </div>
            }
          />
        </EdgeDrawer>

        {/* Right drawer: live Qaida card controls (Cards mode only) */}
        {isQaida && qaidaCard.on && (
          <EdgeDrawer
            side="right"
            open={cardPanelOpen}
            onToggle={() => setCardPanelOpen((o) => !o)}
            label="Cards"
            icon={<SlidersHorizontal className="h-4 w-4" />}
          >
            <TeacherQaidaCardPanel
              state={qaidaCard}
              onChange={updateQaidaCard}
              live={studentJoined}
            />
          </EdgeDrawer>
        )}

        {/* Quran Para Viewer */}
        <div className="flex-1 flex flex-col overflow-hidden">
          {isQaida && qaidaCard.on ? (
            <div className="flex flex-1 overflow-hidden">
              <div className="flex flex-1 flex-col items-center justify-center gap-3 overflow-auto p-4">
                <div className="flex items-center gap-4">
                  <QaidaSlideButton state={qaidaCard} step={-1} onChange={updateQaidaCard} />
                  <QaidaLetterCard state={qaidaCard} preview />
                  <QaidaSlideButton state={qaidaCard} step={1} onChange={updateQaidaCard} />
                </div>
                <span className="text-xs text-text-tertiary">
                  {studentJoined ? "The child sees this card" : "Waiting for the child to join"}
                </span>
              </div>
            </div>
          ) : currentPara ? (
            currentPara.file_type === "pdf" ? (
              <SyncedPdfViewer
                fileUrl={currentPara.file_url}
                page={pdfPage}
                onPageChange={handlePageChange}
                initialPointer={currentPointer}
                onPointerChange={handlePointerChange}
                onPointerClear={handleClearPointer}
              />
            ) : (
              <div className="flex-1 flex items-center justify-center overflow-auto p-4">
                <img
                  src={currentPara.file_url}
                  alt={currentPara.title}
                  className="max-w-full max-h-full object-contain rounded-xl"
                />
              </div>
            )
          ) : (
            <div className="flex-1 flex items-center justify-center">
              <div className="text-center space-y-3">
                <div className="mx-auto flex size-12 items-center justify-center rounded-xl bg-background-gray-secondary text-icon-secondary">
                  <BookOpen className="h-6 w-6" />
                </div>
                <p className="font-medium text-text-primary">
                  {paraLabel(currentParaNumber)} not uploaded
                </p>
                <p className="text-sm text-text-tertiary">
                  Upload this para from the Media Library
                </p>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* End Class Dialog */}
      <Dialog open={showEndDialog} onOpenChange={setShowEndDialog}>
        <DialogContent className="max-w-md p-6 sm:p-8">
          <DialogHeader className="space-y-1.5">
            <DialogTitle className="text-xl font-semibold text-text-primary">
              End Class Session
            </DialogTitle>
            <DialogDescription className="text-sm text-text-tertiary">
              Review the session summary and add any notes.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-5">
            {/* Stats — clean two-column, no fills */}
            <div className="grid grid-cols-2 gap-6 py-5 border-y border-border-primary">
              <div>
                <div className="flex items-center gap-2 mb-1">
                  <Clock className="h-4 w-4 text-icon-tertiary" />
                  <span className="text-xs font-medium uppercase text-text-tertiary">Duration</span>
                </div>
                <div className="text-2xl font-semibold text-text-primary tabular-nums">
                  {formatSessionDuration(
                    Math.max(0, Math.floor((Date.now() - startedAt.getTime()) / 1000)),
                  )}
                </div>
              </div>
              <div>
                <div className="flex items-center gap-2 mb-1">
                  <BookOpen className="h-4 w-4 text-icon-tertiary" />
                  <span className="text-xs font-medium uppercase text-text-tertiary">
                    Paras Covered
                  </span>
                </div>
                <div className="text-2xl font-semibold text-primary tabular-nums">
                  {Array.from(parasViewed)
                    .sort((a, b) => a - b)
                    .map((n) => (n === QAIDA_PARA ? "Norani Qaida" : n))
                    .join(", ")}
                </div>
              </div>
            </div>

            {/* Revisions */}
            {revisionsThisSession.length > 0 && (
              <div className="space-y-2">
                <span className="text-xs font-medium uppercase text-text-tertiary">
                  Memorization Revised
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {revisionsThisSession.map((title, i) => (
                    <span
                      key={i}
                      className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-background-gray-secondary text-text-secondary"
                    >
                      {title}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {/* Tajweed Rules Practiced */}
            {sessionRules.length > 0 && (
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-medium uppercase text-text-tertiary">
                    Tajweed Rules Practiced
                  </span>
                  {!notes.includes("Practiced Tajweed rules") && (
                    <button
                      type="button"
                      onClick={() => {
                        const ruleText = `Practiced Tajweed rules: ${sessionRules.join(", ")}`
                        setNotes((prev) => (prev ? `${prev}\n${ruleText}` : ruleText))
                      }}
                      className="text-xs font-medium text-primary hover:underline"
                    >
                      + Insert into notes
                    </button>
                  )}
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {sessionRules.map((ruleTitle, i) => (
                    <span
                      key={i}
                      className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-primary/10 text-primary border border-primary/30"
                    >
                      {ruleTitle}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {/* Notes */}
            <div className="space-y-2">
              <label className="text-sm font-medium text-text-primary">Notes (optional)</label>
              <Textarea
                placeholder="How did the session go? Any observations..."
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                className="min-h-[110px] px-4 py-3 text-sm leading-relaxed resize-y"
              />
            </div>
          </div>

          <DialogFooter className="gap-3 mt-2">
            <button
              type="button"
              onClick={() => setShowEndDialog(false)}
              className="px-5 py-2.5 rounded-lg text-sm font-medium transition-colors hover:bg-background-gray-primary text-text-secondary"
            >
              Continue Class
            </button>
            <button
              type="button"
              onClick={handleEndClass}
              disabled={saving}
              className="px-6 py-2.5 rounded-lg bg-primary hover:bg-[hsl(var(--primary-hover))] text-primary-foreground text-sm font-medium transition-colors disabled:opacity-60"
            >
              {saving ? "Saving..." : "Save & End"}
            </button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Tajweed Rule Card Popup — shown on the teacher's screen identically to the student's screen */}
      <StudentTajweedAlert rule={activeTajweedRule} onDismiss={() => setActiveTajweedRule(null)} />
    </div>
  )
}
