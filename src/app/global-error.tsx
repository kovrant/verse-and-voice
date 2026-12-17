"use client"

import { useEffect } from "react"

/**
 * Last-resort screen when the root layout itself crashes. Without this file
 * Next shows a blank white page. It can't rely on the app's CSS or providers,
 * so it is self-styled and reports straight to /api/activity.
 */
export default function GlobalError({ error }: { error: Error & { digest?: string } }) {
  useEffect(() => {
    console.error(error)
    void fetch("/api/activity", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      keepalive: true,
      body: JSON.stringify({
        events: [
          {
            event_type: "client_error",
            path: window.location.pathname,
            label: (error?.message || "App crashed").slice(0, 200),
            meta: {
              kind: "global_error",
              name: error?.name,
              digest: error?.digest,
              stack: error?.stack?.slice(0, 600),
              ua: navigator.userAgent.slice(0, 200),
            },
            occurred_at: new Date().toISOString(),
          },
        ],
      }),
    }).catch(() => {})
  }, [error])

  return (
    <html lang="en">
      <body
        style={{
          margin: 0,
          minHeight: "100vh",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          fontFamily: "system-ui, sans-serif",
          background: "#FBF7EE",
          color: "#1F2937",
          textAlign: "center",
          padding: 24,
        }}
      >
        <div>
          <div style={{ fontSize: 48, marginBottom: 12 }}>🌙</div>
          <h1 style={{ fontSize: 22, margin: "0 0 8px" }}>Oops, something went wrong</h1>
          <p style={{ margin: "0 0 20px", color: "#6B7280" }}>Let&apos;s try that again.</p>
          <button
            type="button"
            onClick={() => window.location.reload()}
            style={{
              border: 0,
              borderRadius: 14,
              padding: "12px 28px",
              fontSize: 16,
              fontWeight: 600,
              color: "#fff",
              background: "#059669",
              cursor: "pointer",
            }}
          >
            Try again
          </button>
        </div>
      </body>
    </html>
  )
}
