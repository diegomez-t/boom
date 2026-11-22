import type { MetadataRoute } from "next"
import { routing } from "@/i18n/routing"
import { absoluteUrl, localizedPath } from "@/lib/seo"
import { LEGAL_UPDATED_AT } from "@/lib/site"

type Page = {
  path: string
  priority: number
  changeFrequency: MetadataRoute.Sitemap[number]["changeFrequency"]
  lastModified?: string
}

/**
 * The public pages, once per language, each pointing to its translations.
 * Games (`/game/…`) are invitations, never listed.
 */
const PAGES: Page[] = [
  { path: "/", priority: 1, changeFrequency: "weekly" },
  { path: "/rules", priority: 0.9, changeFrequency: "monthly" },
  { path: "/faq", priority: 0.8, changeFrequency: "monthly" },
  { path: "/solo", priority: 0.8, changeFrequency: "monthly" },
  { path: "/lobby", priority: 0.7, changeFrequency: "daily" },
  { path: "/about", priority: 0.5, changeFrequency: "monthly" },
  ...["/legal", "/privacy", "/terms"].map((path) => ({
    path,
    priority: 0.2,
    changeFrequency: "yearly" as const,
    lastModified: LEGAL_UPDATED_AT,
  })),
]

export default function sitemap(): MetadataRoute.Sitemap {
  const now = new Date()
  return PAGES.flatMap(({ path, priority, changeFrequency, lastModified }) => {
    const languages = Object.fromEntries([
      ...routing.locales.map((l) => [l, absoluteUrl(localizedPath(path, l))]),
      ["x-default", absoluteUrl(path)],
    ])
    return routing.locales.map((locale) => ({
      url: absoluteUrl(localizedPath(path, locale)),
      lastModified: lastModified ?? now,
      changeFrequency,
      priority,
      alternates: { languages },
    }))
  })
}
