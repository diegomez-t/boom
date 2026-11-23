import { readFile } from "node:fs/promises"
import { join } from "node:path"

/**
 * The light theme's ink, paper and danger red (app/styles/tokens.css).
 * These files render PNGs through Satori (`ImageResponse`), never browser
 * DOM: Satori reads only inline `style` objects, no class, CSS Module or CSS
 * variable, so the colours are repeated here and the files under
 * `components/og/` and the image routes are exempt from the no-`style=` rule
 * (scripts/check-styles.mjs). Keep in step with the tokens.
 */
export const OG_COLORS = {
  ink: "#151515",
  inkMuted: "#5c5a53",
  paper: "#fbfaf6",
  danger: "#c8321e",
} as const

export const TITLE_FONT = "IM Fell English SC"
export const TEXT_FONT = "IM Fell English"

/** The site's IM Fell faces (OFL), as WOFF files from the @fontsource packages. */
const FACES = [
  {
    name: TITLE_FONT,
    style: "normal",
    file: "@fontsource/im-fell-english-sc/files/im-fell-english-sc-latin-400-normal.woff",
  },
  {
    name: TEXT_FONT,
    style: "normal",
    file: "@fontsource/im-fell-english/files/im-fell-english-latin-400-normal.woff",
  },
  {
    name: TEXT_FONT,
    style: "italic",
    file: "@fontsource/im-fell-english/files/im-fell-english-latin-400-italic.woff",
  },
] as const

let fonts: ReturnType<typeof readFonts> | undefined

function readFonts() {
  return Promise.all(
    FACES.map(async ({ name, style, file }) => {
      const data = await readFile(join(process.cwd(), "node_modules", file))
      return { name, style, weight: 400 as const, data }
    }),
  )
}

/**
 * The fonts of the share images, read once. A missing file is an error (the
 * build fails on the static images): never a silent sans-serif fallback.
 */
export function loadOgFonts() {
  fonts ??= readFonts()
  return fonts
}
