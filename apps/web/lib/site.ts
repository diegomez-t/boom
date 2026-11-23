/**
 * Everything the legal pages, the footer and the SEO say about the site and
 * who runs it. Change it here, not in the pages.
 */

export const SITE_NAME = "Boom"

/**
 * Public address of the site: canonical URLs, sitemap, link previews.
 * Override at build time with `NEXT_PUBLIC_SITE_URL` (e.g. a custom domain).
 */
export const SITE_URL = (
  process.env.NEXT_PUBLIC_SITE_URL?.trim() || "https://boom.gomezdiego.dev"
).replace(/\/+$/, "")

/** Publisher and publication director (French "mentions légales"). */
export const EDITOR = "Diego Gomez"

/** Where to find the developer: footer, about page, structured data. */
export const EDITOR_LINKS = {
  website: { label: "gomezdiego.dev", href: "https://www.gomezdiego.dev/fr" },
  github: { label: "GitHub", href: "https://github.com/diegomez-t" },
  linkedin: {
    label: "LinkedIn",
    href: "https://www.linkedin.com/in/gomez-diego-dev",
  },
} as const

/**
 * Public contact for support, reports and GDPR requests, set at build time
 * (`NEXT_PUBLIC_CONTACT_EMAIL`). While it is empty the pages say a contact
 * address is coming instead of showing a broken link.
 */
export const CONTACT_EMAIL = process.env.NEXT_PUBLIC_CONTACT_EMAIL?.trim() ?? ""

/** Its address, phone and server region are in the messages (`site.host`). */
export const HOST = {
  name: "Scaleway SAS",
  url: "https://www.scaleway.com",
  privacy: "https://www.scaleway.com/en/privacy-policy/",
} as const

/** Shown at the top of the legal pages: update it when they change. */
export const LEGAL_UPDATED_AT = "2026-11-23"

/**
 * Year of the footer's copyright: the build's (next.config.ts sets
 * BOOM_BUILD_YEAR), so the prerendered HTML and the browser agree, even
 * across New Year. Outside a build (tests), the current year.
 */
export const COPYRIGHT_YEAR =
  Number(process.env.BOOM_BUILD_YEAR) || new Date().getFullYear()

/** Minimum age to play without a parent's permission. */
export const MINIMUM_AGE = 15

/** Third-party work used by the site, credited on the about page. */
export const CREDITS = {
  dicebear: "https://www.dicebear.com",
  papicons: "https://github.com/PapillonApp/papicons",
  imFell: "https://fonts.google.com/specimen/IM+Fell+English",
  ofl: "https://openfontlicense.org",
  cnil: "https://www.cnil.fr",
} as const

/** `mailto:` link to the contact address, its subject prefixed by the site. */
export const mailto = (subject: string) =>
  `mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent(`${SITE_NAME} — ${subject}`)}`
