"use client"

import type { RealtimeChannel } from "@supabase/supabase-js"
import { useCallback, useEffect, useRef, useState } from "react"

import { normalizeQaidaCard, type QaidaCardState } from "@/lib/qaida-cards"
import { supabase } from "@/lib/supabase"
import type { TajweedRule } from "@/lib/tajweed/rules"
import { ensureRealtimeAuth, renewRealtimeAuth } from "@/lib/use-current-user"

export interface NavState {
  paraNumber: number
  page: number
}

type ClassRole = "teacher" | "student"

export interface PeerDevice {
  label: string
  type: "tablet" | "laptop" | "mobile" | "desktop"
}

export interface PointerState {
  x: number // 0..1 ratio of page width
  y: number // 0..1 ratio of page height
  line?: number // 1..16 estimated Mushaf line
}

interface UseClassChannelOptions {
  /** The student the class belongs to — the channel key. */
  studentId: string | null | undefined
  /** This client's role. "live" reflects whether the *other* role is present. */
  role: ClassRole
  /** Optional device info to advertise in presence. */
  deviceInfo?: { label: string; type: "tablet" | "laptop" | "mobile" | "desktop" } | null
  /** Only join when true (e.g. class is active). */
  enabled?: boolean
  /**
   * Whether to advertise this client's own presence. Default true. Toggling
   * this calls track/untrack on the *same* channel (no re-subscribe), so a
   * student can listen-only (detect) and later join without a new channel.
   */
  present?: boolean
  /** Fired when the *other* party navigates (para/page). Echoes are filtered. */
  onNav?: (nav: NavState) => void
  /** Fired when the other party scrolls within the page (0..1 ratio). Echoes filtered. */
  onScroll?: (ratio: number) => void
  /** Fired when the other party points on the page. */
  onPointer?: (pointer: PointerState | null) => void
  /** Fired when the other party explicitly ends the class. */
  onEnd?: () => void
  /** Fired when the other party triggers a real-time Tajweed or reading rule reminder. */
  onTajweedRule?: (rule: TajweedRule) => void
  /** Fired when the teacher changes the live Qaida card (full state each time). */
  onQaidaCard?: (card: QaidaCardState) => void
  /** Fired when the other role newly joins (presence join) — e.g. so the
   * teacher can push its authoritative position to a fresh joiner. */
  onPeerJoin?: () => void
  /** Connection problems and recoveries (for logging): a failed status, or "RECOVERED". */
  onConnectionIssue?: (status: string, attempt: number) => void
}

interface ClassChannel {
  /** Is the other role currently present on the channel? */
  live: boolean
  /** The other role's last-known position (for a joiner to land correctly). */
  peerNav: NavState | null
  /** The other role's detected device (e.g. iPad (10.9"), MacBook, iPhone). */
  peerDevice: PeerDevice | null
  /** Broadcast this client's position + update its presence. */
  sendNav: (nav: NavState) => void
  /** Broadcast this client's in-page scroll ratio (0..1). Lightweight — no presence write. */
  sendScroll: (ratio: number) => void
  /** Broadcast a laser pointer / line highlight position on the current page. */
  sendPointer: (pointer: PointerState | null) => void
  /** Broadcast a real-time Tajweed rule card reminder to the peer. */
  sendTajweedRule: (rule: TajweedRule) => void
  /** Broadcast the whole live Qaida card state to the peer. */
  sendQaidaCard: (card: QaidaCardState) => void
  /** Broadcast an explicit "class ended" signal and leave presence immediately. */
  endClass: () => Promise<void>
  /** Tear down and re-subscribe now (e.g. a "reconnect" button). */
  reconnect: () => void
}

function genId() {
  try {
    return crypto.randomUUID()
  } catch {
    return Math.random().toString(36).slice(2) + Date.now().toString(36)
  }
}

// Private channels enforce RLS on realtime.messages (see
// supabase/migration_realtime_class_auth.sql). Env-gated so it only turns on
// AFTER that SQL is applied — otherwise the channel would be denied.
const PRIVATE_CHANNEL = process.env.NEXT_PUBLIC_REALTIME_PRIVATE === "true"

/**
 * Live-class channel over Supabase Realtime — Presence ("who's here / where")
 * + Broadcast (page/para events). No database involvement. There must be at
 * most ONE instance per topic per client (supabase-js reuses a channel by
 * topic), so the student side runs a single instance in LiveClassProvider.
 */
export function useClassChannel({
  studentId,
  role,
  deviceInfo,
  enabled = true,
  present = true,
  onNav,
  onScroll,
  onPointer,
  onEnd,
  onTajweedRule,
  onQaidaCard,
  onPeerJoin,
  onConnectionIssue,
}: UseClassChannelOptions): ClassChannel {
  const [clientId] = useState(genId)
  const [live, setLive] = useState(false)
  const [peerNav, setPeerNav] = useState<NavState | null>(null)
  const [peerDevice, setPeerDevice] = useState<PeerDevice | null>(null)
  const channelRef = useRef<RealtimeChannel | null>(null)
  const subscribedRef = useRef(false)
  const presentRef = useRef(present)
  const onNavRef = useRef(onNav)
  const onScrollRef = useRef(onScroll)
  const onPointerRef = useRef(onPointer)
  const onEndRef = useRef(onEnd)
  const onTajweedRuleRef = useRef(onTajweedRule)
  const onQaidaCardRef = useRef(onQaidaCard)
  const onPeerJoinRef = useRef(onPeerJoin)
  const onConnectionIssueRef = useRef(onConnectionIssue)
  // Bumped to rebuild the channel: after a failed subscribe (with backoff),
  // when the tab wakes up / the network returns while not subscribed, or on
  // an explicit reconnect(). A failed subscribe used to be ignored, leaving a
  // student "not live" until a full reload (Zoyal, 13 Oct 2026).
  const [attempt, setAttempt] = useState(0)
  const failuresRef = useRef(0)
  // One login renewal per run of "Unauthorized" refusals (reset on SUBSCRIBED).
  const authRenewedRef = useRef(false)
  // After an explicit end, ignore stale teacher presence until they join again.
  const classEndedRef = useRef(false)

  useEffect(() => {
    onNavRef.current = onNav
    onScrollRef.current = onScroll
    onPointerRef.current = onPointer
    onEndRef.current = onEnd
    onTajweedRuleRef.current = onTajweedRule
    onQaidaCardRef.current = onQaidaCard
    onPeerJoinRef.current = onPeerJoin
    onConnectionIssueRef.current = onConnectionIssue
  }, [onNav, onScroll, onPointer, onEnd, onTajweedRule, onQaidaCard, onPeerJoin, onConnectionIssue])

  // Channel lifecycle — deliberately does NOT depend on `present` so joining
  // (track) doesn't tear down and rebuild the channel.
  useEffect(() => {
    if (!enabled || !studentId) return

    const channel = supabase.channel(`class:${studentId}`, {
      config: { private: PRIVATE_CHANNEL, presence: { key: clientId }, broadcast: { self: false } },
    })
    channelRef.current = channel
    subscribedRef.current = false

    const computePresence = () => {
      const state = channel.presenceState() as Record<
        string,
        Array<{
          role?: ClassRole
          paraNumber?: number
          page?: number
          device?: string
          deviceType?: PeerDevice["type"]
        }>
      >
      let otherPresent = false
      let nav: NavState | null = null
      let otherDevice: PeerDevice | null = null
      for (const key of Object.keys(state)) {
        for (const p of state[key]) {
          if (p.role && p.role !== role) {
            otherPresent = true
            if (typeof p.paraNumber === "number" && typeof p.page === "number") {
              nav = { paraNumber: p.paraNumber, page: p.page }
            }
            if (p.device) {
              otherDevice = { label: p.device, type: p.deviceType || "tablet" }
            }
          }
        }
      }
      // Stale presence can linger after end — only trust it again after a fresh join.
      if (classEndedRef.current) {
        otherPresent = false
        nav = null
        otherDevice = null
      }
      setLive(otherPresent)
      setPeerNav(nav)
      setPeerDevice(otherDevice)
    }

    channel
      .on("presence", { event: "sync" }, computePresence)
      .on("presence", { event: "leave" }, computePresence)
      .on("presence", { event: "join" }, ({ newPresences }) => {
        const others = (newPresences as Array<{ role?: ClassRole }>).some(
          (p) => p.role && p.role !== role,
        )
        if (others) {
          classEndedRef.current = false
          onPeerJoinRef.current?.()
        }
      })
      .on("broadcast", { event: "nav" }, ({ payload }) => {
        if (!payload || (payload as { by?: string }).by === clientId) return
        const { paraNumber, page } = payload as NavState
        if (typeof paraNumber === "number" && typeof page === "number") {
          onNavRef.current?.({ paraNumber, page })
        }
      })
      .on("broadcast", { event: "scroll" }, ({ payload }) => {
        if (!payload || (payload as { by?: string }).by === clientId) return
        const { ratio } = payload as { ratio?: number }
        if (typeof ratio === "number") onScrollRef.current?.(ratio)
      })
      .on("broadcast", { event: "pointer" }, ({ payload }) => {
        if (!payload || (payload as { by?: string }).by === clientId) return
        const data = payload as {
          pointer?: PointerState | null
          by?: string
          x?: number
          y?: number
          line?: number
        }
        // Support { pointer: null | PointerState } wrapper and direct payload
        if (data.pointer === null) {
          onPointerRef.current?.(null)
        } else if (
          data.pointer &&
          typeof data.pointer.x === "number" &&
          typeof data.pointer.y === "number"
        ) {
          onPointerRef.current?.({
            x: data.pointer.x,
            y: data.pointer.y,
            line: data.pointer.line,
          })
        } else if (typeof data.x === "number" && typeof data.y === "number") {
          onPointerRef.current?.({ x: data.x, y: data.y, line: data.line })
        } else {
          onPointerRef.current?.(null)
        }
      })
      .on("broadcast", { event: "end" }, ({ payload }) => {
        if (payload && (payload as { by?: string }).by === clientId) return
        classEndedRef.current = true
        setLive(false)
        setPeerNav(null)
        onEndRef.current?.()
      })
      .on("broadcast", { event: "tajweed_rule" }, ({ payload }) => {
        if (!payload || (payload as { by?: string }).by === clientId) return
        const { rule } = payload as { rule?: TajweedRule }
        if (rule) {
          onTajweedRuleRef.current?.(rule)
        }
      })
      .on("broadcast", { event: "qaida_card" }, ({ payload }) => {
        if (!payload || (payload as { by?: string }).by === clientId) return
        onQaidaCardRef.current?.(normalizeQaidaCard((payload as { card?: unknown }).card))
      })

    // Guard the (possibly deferred) subscribe against this effect being torn
    // down first — otherwise React 18 StrictMode's mount→unmount→mount in dev
    // runs cleanup before the async setAuth resolves, and we'd subscribe a
    // channel that was already removed (a zombie that flickers presence).
    let cancelled = false
    let retryTimer: ReturnType<typeof setTimeout> | undefined
    const doSubscribe = () => {
      if (cancelled) return
      channel.subscribe((status, err) => {
        if (cancelled) return // our own removeChannel reports CLOSED
        if (
          PRIVATE_CHANNEL &&
          status === "CHANNEL_ERROR" &&
          /unauthori|permission/i.test(err?.message ?? "")
        ) {
          // The socket isn't carrying a valid login, so plain retries can't help.
          subscribedRef.current = false
          failuresRef.current += 1
          onConnectionIssueRef.current?.(status, failuresRef.current)
          clearTimeout(retryTimer)
          if (authRenewedRef.current) {
            // Renewed and still refused: not a login problem, keep retrying slowly.
            retryTimer = setTimeout(() => setAttempt((a) => a + 1), 15_000)
            return
          }
          authRenewedRef.current = true
          void renewRealtimeAuth().then((ok) => {
            if (cancelled) return
            if (ok) {
              setAttempt((a) => a + 1)
            } else if (role === "student") {
              // Login is gone: what fixed it by hand was signing out and back in.
              void supabase.auth.signOut({ scope: "local" }).finally(() => {
                window.location.assign("/login")
              })
            } else {
              retryTimer = setTimeout(() => setAttempt((a) => a + 1), 15_000)
            }
          })
          return
        }
        if (status === "CHANNEL_ERROR" || status === "TIMED_OUT" || status === "CLOSED") {
          subscribedRef.current = false
          failuresRef.current += 1
          onConnectionIssueRef.current?.(status, failuresRef.current)
          // Back off 1s, 2s, 4s … capped at 15s; each retry re-attaches a fresh JWT.
          const delay = Math.min(15_000, 1000 * 2 ** (failuresRef.current - 1))
          clearTimeout(retryTimer)
          retryTimer = setTimeout(() => setAttempt((a) => a + 1), delay)
          return
        }
        if (status === "SUBSCRIBED") {
          authRenewedRef.current = false
          if (failuresRef.current > 0) {
            onConnectionIssueRef.current?.("RECOVERED", failuresRef.current)
            failuresRef.current = 0
          }
          subscribedRef.current = true
          if (presentRef.current) {
            channel.track({
              role,
              device: deviceInfo?.label,
              deviceType: deviceInfo?.type,
            })
          }
        }
      })
    }

    // Private channels run RLS on realtime.messages, which needs the user's JWT
    // on the socket. setAuth() (no arg → current session token) attaches it
    // before subscribe; without it the server denies the subscription silently.
    if (PRIVATE_CHANNEL) {
      ensureRealtimeAuth().then(doSubscribe).catch(doSubscribe)
    } else {
      doSubscribe()
    }

    return () => {
      cancelled = true
      clearTimeout(retryTimer)
      subscribedRef.current = false
      channel.untrack().catch(() => {})
      supabase.removeChannel(channel)
      channelRef.current = null
    }
  }, [studentId, role, enabled, clientId, deviceInfo, attempt])

  // Laptop woke up / Wi-Fi came back: rebuild if we're not subscribed.
  useEffect(() => {
    if (!enabled || !studentId) return
    const kick = () => {
      if (document.visibilityState === "visible" && !subscribedRef.current) {
        setAttempt((a) => a + 1)
      }
    }
    window.addEventListener("online", kick)
    document.addEventListener("visibilitychange", kick)
    return () => {
      window.removeEventListener("online", kick)
      document.removeEventListener("visibilitychange", kick)
    }
  }, [enabled, studentId])

  const reconnect = useCallback(() => setAttempt((a) => a + 1), [])

  // Present toggle — track/untrack on the existing channel.
  useEffect(() => {
    presentRef.current = present
    const ch = channelRef.current
    if (!ch || !subscribedRef.current) return
    if (present) {
      ch.track({
        role,
        device: deviceInfo?.label,
        deviceType: deviceInfo?.type,
      })
    } else {
      ch.untrack().catch(() => {})
    }
  }, [present, role, deviceInfo])

  const sendNav = useCallback(
    (nav: NavState) => {
      const ch = channelRef.current
      // Guard: sending / tracking before the channel is joined throws
      // "tried to push … before joining". Silently no-op until subscribed.
      if (!ch || !subscribedRef.current) return
      ch.send({ type: "broadcast", event: "nav", payload: { ...nav, by: clientId } })
      ch.track({
        role,
        paraNumber: nav.paraNumber,
        page: nav.page,
        device: deviceInfo?.label,
        deviceType: deviceInfo?.type,
      }).catch(() => {})
    },
    [clientId, role, deviceInfo],
  )

  const sendScroll = useCallback(
    (ratio: number) => {
      const ch = channelRef.current
      if (!ch || !subscribedRef.current) return
      ch.send({ type: "broadcast", event: "scroll", payload: { ratio, by: clientId } })
    },
    [clientId],
  )

  const sendPointer = useCallback(
    (pointer: PointerState | null) => {
      const ch = channelRef.current
      if (!ch || !subscribedRef.current) return
      ch.send({
        type: "broadcast",
        event: "pointer",
        payload: {
          by: clientId,
          pointer: pointer
            ? {
                x: pointer.x,
                y: pointer.y,
                line: pointer.line,
              }
            : null,
        },
      })
    },
    [clientId],
  )

  const sendTajweedRule = useCallback(
    (rule: TajweedRule) => {
      const ch = channelRef.current
      if (!ch || !subscribedRef.current) return
      ch.send({
        type: "broadcast",
        event: "tajweed_rule",
        payload: {
          by: clientId,
          rule,
          timestamp: Date.now(),
        },
      })
    },
    [clientId],
  )

  const sendQaidaCard = useCallback(
    (card: QaidaCardState) => {
      const ch = channelRef.current
      if (!ch || !subscribedRef.current) return
      ch.send({ type: "broadcast", event: "qaida_card", payload: { by: clientId, card } })
    },
    [clientId],
  )

  const endClass = useCallback(async () => {
    const ch = channelRef.current
    if (!ch || !subscribedRef.current) return
    try {
      await ch.send({ type: "broadcast", event: "end", payload: { by: clientId } })
    } catch {
      // Best-effort — untrack below still signals leave via presence.
    }
    await ch.untrack().catch(() => {})
    // Give mobile clients / WebSocket server 250ms to relay the packet before socket closure
    await new Promise((resolve) => setTimeout(resolve, 250))
  }, [clientId])

  return {
    live,
    peerNav,
    peerDevice,
    sendNav,
    sendScroll,
    sendPointer,
    sendTajweedRule,
    sendQaidaCard,
    endClass,
    reconnect,
  }
}
