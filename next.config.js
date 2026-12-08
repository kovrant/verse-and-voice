// Content-Security-Policy: only what the app really loads. Supabase (data, storage,
// realtime), unpkg (pdf.js worker), open.er-api (fee exchange rates, client-side) and
// Vercel Analytics. pdf.js falls back to a <script> "fake worker" from unpkg (cross-origin
// Workers are refused), so unpkg must be in script-src too. Next.js needs inline scripts/styles; dev also needs eval + HMR socket.
const dev = process.env.NODE_ENV !== "production"
const supabase = process.env.NEXT_PUBLIC_SUPABASE_URL || ""
const supabaseWs = supabase.replace(/^https:/, "wss:")
const CSP = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline' https://va.vercel-scripts.com https://unpkg.com${dev ? " 'unsafe-eval'" : ""}`,
  "style-src 'self' 'unsafe-inline'",
  `img-src 'self' data: blob: ${supabase}`,
  "font-src 'self' data:",
  `connect-src 'self' ${supabase} ${supabaseWs} https://open.er-api.com https://unpkg.com${dev ? " ws:" : ""}`,
  `media-src 'self' blob: ${supabase}`,
  "worker-src 'self' blob: https://unpkg.com",
  `frame-src 'self' blob: ${supabase}`,
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'self'",
  ...(dev ? [] : ["upgrade-insecure-requests"]),
].join("; ")

/** @type {import('next').NextConfig} */
const nextConfig = {
  webpack: (config) => {
    // pdfjs-dist references Node's optional `canvas` module for server-side
    // rendering; we only use it client-side, so stub it out.
    config.resolve.alias = {
      ...(config.resolve.alias || {}),
      canvas: false,
    }
    return config
  },
  async headers() {
    return [
      {
        source: "/(.*)",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "X-Frame-Options", value: "SAMEORIGIN" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          {
            key: "Permissions-Policy",
            value: "camera=(), microphone=(), geolocation=(), browsing-topics=()",
          },
          // Vercel's default HSTS lacks includeSubDomains; every subdomain (www) is HTTPS.
          { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains" },
        ],
      },
      {
        // Enforced on the public website and the login pages.
        source: "/((?!student|teacher|api).*)",
        headers: [{ key: "Content-Security-Policy", value: CSP }],
      },
      {
        // ponytail: report-only in the portals until a teacher and a student session have
        // run clean (no CSP warnings in the console); then move them to the enforced rule.
        source: "/:portal(student|teacher)/:path*",
        headers: [{ key: "Content-Security-Policy-Report-Only", value: CSP }],
      },
      {
        // The portals are private: keep sign-in pages and dashboards out of search results.
        source: "/:portal(login|student|teacher)/:path*",
        headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow" }],
      },
      {
        // Teacher-only audio recorder (middleware keeps students out). Later entries
        // override earlier ones for the same key, so this must stay last.
        source: "/teacher/namaz/audio",
        headers: [
          {
            key: "Permissions-Policy",
            value: "camera=(), microphone=(self), geolocation=(), browsing-topics=()",
          },
        ],
      },
    ]
  },
}

module.exports = nextConfig
