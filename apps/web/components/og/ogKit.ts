import type { CSSProperties } from "react"

/**
 * The light theme's ink, paper and danger red (app/styles/tokens.css): the
 * image renderer reads no CSS, so no variable reaches it. Keep in step.
 */
export const OG_COLORS = {
  ink: "#151515",
  inkMuted: "#5c5a53",
  paper: "#fbfaf6",
  danger: "#c8321e",
} as const

/**
 * Layout of an image element. Satori, behind `ImageResponse`, takes inline
 * style objects only: no class, no CSS Modules, no CSS variables. These
 * images never reach the page's DOM; the rule against inline styles is
 * about the page.
 */
export const sx = (css: CSSProperties) => ({ style: css })

type Font = {
  name: string
  data: ArrayBuffer
  weight: 400
  style: "normal" | "italic"
}

/** A build never waits on an unreachable font server for long. */
const TIMEOUT = 10_000

/** One Google Fonts family, every face of it as TrueType. */
async function googleFont(family: string, axes = ""): Promise<Font[]> {
  const query = `family=${family.replaceAll(" ", "+")}${axes}`
  const css = await fetch(`https://fonts.googleapis.com/css2?${query}`, {
    signal: AbortSignal.timeout(TIMEOUT),
  }).then((response) => {
    if (!response.ok) throw new Error(`${family}: ${response.status}`)
    return response.text()
  })
  const faces = [
    ...css.matchAll(
      /font-style: (normal|italic);[^}]*?src: url\(([^)]+)\) format\('(?:truetype|opentype)'\)/g,
    ),
  ]
  if (faces.length === 0) throw new Error(`${family}: no TrueType face`)
  return Promise.all(
    faces.map(async ([, style, url]) => ({
      name: family,
      weight: 400 as const,
      style: style as Font["style"],
      data: await fetch(url as string, {
        signal: AbortSignal.timeout(TIMEOUT),
      }).then((r) => r.arrayBuffer()),
    })),
  )
}

export const TITLE_FONT = "IM Fell English SC"
export const TEXT_FONT = "IM Fell English"

let fonts: Promise<Font[]> | undefined

/**
 * The site's IM Fell faces (OFL): English SC for titles, English (roman and
 * italic) for text, fetched once from Google Fonts at build time (or on the
 * first game preview) and kept. Offline, the images fall back to the
 * renderer's own sans-serif font rather than failing.
 */
export function loadOgFonts(): Promise<Font[]> {
  fonts ??= Promise.all([
    googleFont(TITLE_FONT),
    googleFont(TEXT_FONT, ":ital@0;1"),
  ]).then(
    (families) => families.flat(),
    (error: unknown) => {
      console.warn("Share image fonts unavailable:", error)
      fonts = undefined
      return []
    },
  )
  return fonts
}
