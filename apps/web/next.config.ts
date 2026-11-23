import type { NextConfig } from "next"
import createNextIntlPlugin from "next-intl/plugin"

const withNextIntl = createNextIntlPlugin()

/** Good-practice headers on every response (checked by audits and crawlers). */
const SECURITY_HEADERS = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "X-Frame-Options", value: "SAMEORIGIN" },
  {
    key: "Permissions-Policy",
    value: "camera=(), microphone=(), geolocation=(), payment=()",
  },
  {
    key: "Strict-Transport-Security",
    value: "max-age=31536000; includeSubDomains",
  },
]

const nextConfig: NextConfig = {
  poweredByHeader: false,
  // Inlined in the server and browser bundles alike: the footer's copyright
  // year can't differ between the prerendered HTML and hydration.
  env: { BOOM_BUILD_YEAR: String(new Date().getFullYear()) },
  async redirects() {
    // Browsers ask for /favicon.ico by habit; the proxy skips dotted paths, so
    // send them to the generated icon (app/icon.tsx) instead of a language.
    return [{ source: "/favicon.ico", destination: "/icon", permanent: false }]
  },
  async headers() {
    return [
      { source: "/:path*", headers: SECURITY_HEADERS },
      {
        // Never cached: a deploy's new worker must be picked up at once.
        source: "/sw.js",
        headers: [
          {
            key: "Cache-Control",
            value: "no-cache, no-store, must-revalidate",
          },
          { key: "Service-Worker-Allowed", value: "/" },
        ],
      },
      {
        // The generated icons change rarely: let browsers keep them a day.
        source: "/:file(icon|apple-icon)",
        headers: [{ key: "Cache-Control", value: "public, max-age=86400" }],
      },
    ]
  },
}

export default withNextIntl(nextConfig)
