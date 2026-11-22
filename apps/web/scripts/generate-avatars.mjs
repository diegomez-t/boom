/**
 * Generates the 12 profile faces (DiceBear "Notionists", CC0 1.0 by Zoish) as
 * static SVGs in public/avatars. Run once by hand:
 *
 *   node apps/web/scripts/generate-avatars.mjs
 *
 * The @dicebear packages are dev dependencies used only here, never by the app.
 * Keep the seeds fixed: they are what makes the faces stable.
 */
import { mkdirSync, writeFileSync } from "node:fs"
import { dirname, join } from "node:path"
import { fileURLToPath } from "node:url"
import { notionists } from "@dicebear/collection"
import { createAvatar } from "@dicebear/core"

const out = join(
  dirname(fileURLToPath(import.meta.url)),
  "..",
  "public",
  "avatars",
)
// Picked among boom-1..boom-150 so that no two faces share hair, clothes or
// accessories (greedy choice of the least similar drawings).
const SEEDS = [
  "boom-1",
  "boom-14",
  "boom-92",
  "boom-10",
  "boom-42",
  "boom-43",
  "boom-18",
  "boom-59",
  "boom-127",
  "boom-46",
  "boom-79",
  "boom-45",
]

mkdirSync(out, { recursive: true })
SEEDS.forEach((seed, index) => {
  const id = `face-${String(index + 1).padStart(2, "0")}`
  // Transparent by default: the only <rect> is the viewbox mask, keep it.
  const svg = createAvatar(notionists, { seed }).toString()
  writeFileSync(join(out, `${id}.svg`), `${svg}\n`)
})
console.log(`${SEEDS.length} faces written to ${out}`)
