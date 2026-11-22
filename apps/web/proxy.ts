import createMiddleware from "next-intl/middleware"
import { routing } from "@/i18n/routing"

export default createMiddleware(routing)

/**
 * Every page goes through the language routing, except Next's own files,
 * files with an extension (robots.txt, sitemap.xml, llms.txt…) and the
 * generated icons (`/icon`, `/apple-icon`), which live outside the languages.
 */
export const config = {
  matcher: ["/((?!api|_next|_vercel|(?:apple-)?icon(?:/|$)|.*\\..*).*)"],
}
