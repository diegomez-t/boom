import { readdirSync, readFileSync } from "node:fs"
import { join } from "node:path"
import { describe, expect, it } from "vitest"

const root = join(import.meta.dirname, "..", "components")

function sources(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const path = join(dir, entry.name)
    if (entry.isDirectory()) return sources(path)
    return /\.tsx?$/.test(entry.name) ? [path] : []
  })
}

describe("components", () => {
  it("hold no hard-coded middle-dot separator: it belongs in the messages", () => {
    const offenders = sources(root).filter((file) =>
      readFileSync(file, "utf8").includes("·"),
    )
    expect(offenders).toEqual([])
  })
})
