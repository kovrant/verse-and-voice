"use client"

// Client-side activity logging for the student portal.
//
// Every meaningful interaction (page view, click, para open, PDF page turn) is
// buffered here and flushed to /api/activity in batches. Batching avoids one
// network request per click when a child taps around rapidly. A flush is
// triggered when the buffer fills, on a short interval, and — critically — when
// the tab is hidden/unloaded (via navigator.sendBeacon) so the *last* clicks
// before a navigation aren't lost.
//
// The API route derives student_id from the session cookie; we never send it
// from the client, so events can't be attributed to the wrong student.

import { usePathname } from "next/navigation"
import { useEffect } from "react"

export interface ActivityEvent {
  event_type:
    "page_view" | "link_click" | "click" | "para_open" | "pdf_page" | "live_class" | "client_error"
  path?: string | null
  label?: string | null
  href?: string | null
  meta?: Record<string, unknown>
  /** Client timestamp (ISO). Authoritative for ordering the timeline. */
  occurred_at: string
}

const ENDPOINT = "/api/activity"
const MAX_BUFFER = 20 // flush once this many events queue up
const FLUSH_INTERVAL_MS = 4000 // …or at least this often

let buffer: ActivityEvent[] = []
let flushTimer: ReturnType<typeof setTimeout> | null = null
let listenersBound = false

function truncate(text: string | null | undefined, max = 120): string | null {
  if (!text) return null
  const trimmed = text.replace(/\s+/g, " ").trim()
  if (!trimmed) return null
  return trimmed.length > max ? `${trimmed.slice(0, max)}…` : trimmed
}

/** Send the current buffer. Uses sendBeacon on unload, fetch otherwise. */
function flush(useBeacon = false): void {
  if (buffer.length === 0) return
  const events = buffer
  buffer = []
  if (flushTimer) {
    clearTimeout(flushTimer)
    flushTimer = null
  }

  const payload = JSON.stringify({ events })

  if (useBeacon && typeof navigator !== "undefined" && "sendBeacon" in navigator) {
    // Beacons must be same-origin and carry cookies automatically.
    const ok = navigator.sendBeacon(ENDPOINT, new Blob([payload], { type: "application/json" }))
    if (ok) return
    // Fall through to fetch if the beacon was rejected (e.g. payload too big).
  }

  // keepalive lets the request outlive a page navigation.
  void fetch(ENDPOINT, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: payload,
    keepalive: true,
  }).catch(() => {
    // Logging is best-effort; never disrupt the student's session on failure.
  })
}

function scheduleFlush(): void {
  if (flushTimer) return
  flushTimer = setTimeout(() => {
    flushTimer = null
    flush()
  }, FLUSH_INTERVAL_MS)
}

/** Queue a single activity event. */
export function logActivity(
  event: Omit<ActivityEvent, "occurred_at"> & { occurred_at?: string },
): void {
  if (typeof window === "undefined") return
  buffer.push({
    ...event,
    path: event.path ?? window.location.pathname,
    occurred_at: event.occurred_at ?? new Date().toISOString(),
  })
  if (buffer.length >= MAX_BUFFER) flush()
  else scheduleFlush()
}

// ── Client error capture ─────────────────────────────────────────────────────
// Errors on a child's device never reach the server logs, so a white screen was
// invisible to the teacher. Report them as `client_error` activity instead.
const MAX_ERRORS_PER_LOAD = 10
const reportedErrors = new Set<string>()

/** Report a browser-side failure to the student's Portal Activity. Sent immediately. */
export function reportClientError(message: string, meta: Record<string, unknown> = {}): void {
  if (typeof window === "undefined") return
  const key = `${message}|${meta.kind ?? ""}`
  if (reportedErrors.has(key) || reportedErrors.size >= MAX_ERRORS_PER_LOAD) return
  reportedErrors.add(key)
  logActivity({
    event_type: "client_error",
    label: truncate(message, 200),
    meta: {
      ...meta,
      stack: typeof meta.stack === "string" ? meta.stack.slice(0, 600) : undefined,
      ua: navigator.userAgent.slice(0, 200),
      online: navigator.onLine,
    },
  })
  flush()
}

/** A JS chunk from an older deploy failed to load: one reload fetches the current build. */
export function isChunkLoadError(error: { name?: string; message?: string } | null): boolean {
  return (
    error?.name === "ChunkLoadError" ||
    /Loading (CSS )?chunk [\w-]+ failed/i.test(error?.message || "")
  )
}

/** Reload once per tab session for a stale-chunk error; false if already tried. */
export function reloadOnceForChunkError(): boolean {
  try {
    if (sessionStorage.getItem("vv-chunk-reload")) return false
    sessionStorage.setItem("vv-chunk-reload", "1")
  } catch {
    // Storage blocked: still reload once; worst case the error screen shows.
  }
  window.location.reload()
  return true
}

/** Walk up from an event target to the nearest actionable element. */
function describeClickTarget(target: EventTarget | null): {
  event_type: "link_click" | "click"
  label: string | null
  href: string | null
  meta: Record<string, unknown>
} | null {
  if (!(target instanceof Element)) return null

  const anchor = target.closest("a")
  const actionable = target.closest("a,button,[role='button'],[role='link']")
  const el = (actionable as HTMLElement | null) ?? (target as HTMLElement)

  const label =
    el.getAttribute("aria-label") ||
    truncate(el.textContent) ||
    el.getAttribute("title") ||
    (el as HTMLImageElement).alt ||
    null

  let href: string | null = null
  if (anchor) {
    // Store the pathname (+ search) rather than the absolute URL for readability.
    const raw = anchor.getAttribute("href")
    href = raw ? raw : anchor.pathname + anchor.search
  }

  return {
    event_type: anchor ? "link_click" : "click",
    label,
    href,
    meta: {
      tag: el.tagName.toLowerCase(),
      id: el.id || undefined,
      role: el.getAttribute("role") || undefined,
    },
  }
}

function bindGlobalListeners(): () => void {
  if (listenersBound) return () => {}
  listenersBound = true

  const onClick = (e: MouseEvent) => {
    const info = describeClickTarget(e.target)
    if (!info) return
    logActivity({
      event_type: info.event_type,
      label: info.label,
      href: info.href,
      meta: { ...info.meta, x: Math.round(e.clientX), y: Math.round(e.clientY) },
    })
  }

  const onHide = () => {
    if (document.visibilityState === "hidden") flush(true)
  }
  const onPageHide = () => flush(true)
  const onError = (e: ErrorEvent) => {
    // Benign browser noise, not a real failure.
    if (/ResizeObserver loop/i.test(e.message)) return
    reportClientError(e.message || "Script error", {
      kind: "error",
      source: e.filename || undefined,
      line: e.lineno || undefined,
      stack: e.error instanceof Error ? e.error.stack : undefined,
    })
    if (isChunkLoadError(e.error)) reloadOnceForChunkError()
  }
  const onRejection = (e: PromiseRejectionEvent) => {
    const reason = e.reason as { name?: string; message?: string; stack?: string } | undefined
    reportClientError(reason?.message || String(e.reason), {
      kind: "unhandledrejection",
      name: reason?.name,
      stack: reason?.stack,
    })
    if (isChunkLoadError(reason ?? null)) reloadOnceForChunkError()
  }

  // Capture phase so we still record clicks that call stopPropagation().
  document.addEventListener("click", onClick, { capture: true })
  document.addEventListener("visibilitychange", onHide)
  window.addEventListener("pagehide", onPageHide)
  window.addEventListener("error", onError)
  window.addEventListener("unhandledrejection", onRejection)
  // The page has run for a while after a chunk-error reload: allow one again
  // for the next deploy (the flag only exists to stop a reload loop).
  const clearChunkFlag = setTimeout(() => {
    try {
      sessionStorage.removeItem("vv-chunk-reload")
    } catch {
      // Storage blocked: nothing to clear.
    }
  }, 15_000)

  return () => {
    document.removeEventListener("click", onClick, { capture: true })
    document.removeEventListener("visibilitychange", onHide)
    window.removeEventListener("pagehide", onPageHide)
    window.removeEventListener("error", onError)
    window.removeEventListener("unhandledrejection", onRejection)
    clearTimeout(clearChunkFlag)
    listenersBound = false
  }
}

/**
 * Mount once (in the student layout). Logs a page_view on every route change
 * and wires the global click + unload listeners.
 */
export function useActivityLogger(): void {
  const pathname = usePathname()

  useEffect(() => {
    const unbind = bindGlobalListeners()
    return unbind
  }, [])

  useEffect(() => {
    if (!pathname) return
    logActivity({ event_type: "page_view", path: pathname })
  }, [pathname])
}
