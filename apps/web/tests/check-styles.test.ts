import { mkdirSync, mkdtempSync, writeFileSync } from "node:fs"
import { tmpdir } from "node:os"
import { join, resolve } from "node:path"
import { describe, expect, it } from "vitest"
import { findStyleViolations } from "../scripts/check-styles.mjs"

function fixture(files: Record<string, string>): string {
  const root = mkdtempSync(join(tmpdir(), "check-styles-"))
  for (const [path, content] of Object.entries(files)) {
    const file = join(root, path)
    mkdirSync(join(file, ".."), { recursive: true })
    writeFileSync(file, content)
  }
  return root
}

describe("findStyleViolations", () => {
  it("flags an inline style attribute", () => {
    const root = fixture({
      "app/a.tsx": "export const A = () => <div style={{}} />",
    })
    expect(findStyleViolations(root)).toHaveLength(1)
  })

  it("flags a tailwind class name", () => {
    const root = fixture({
      "components/b.tsx": 'export const B = () => <div className="tailwind" />',
    })
    expect(findStyleViolations(root)).toHaveLength(1)
  })

  it("flags a tailwindcss dependency", () => {
    const root = fixture({
      "package.json": '{"dependencies":{"tailwindcss":"4"}}',
    })
    expect(findStyleViolations(root)).toHaveLength(1)
  })

  it("does not flag data-style attributes", () => {
    const root = fixture({ "app/d.tsx": '<div data-style="x" />' })
    expect(findStyleViolations(root)).toEqual([])
  })

  it("scans root-level files", () => {
    const root = fixture({ "proxy.ts": "const a = <div style={{}} />" })
    expect(findStyleViolations(root)).toHaveLength(1)
  })

  it("accepts CSS module class names", () => {
    const root = fixture({
      "app/c.tsx": "export const C = () => <div className={styles.x} />",
    })
    expect(findStyleViolations(root)).toEqual([])
  })

  it("lets the PNG image files use style=: they never reach the DOM", () => {
    const style = "export const I = () => <div style={{}} />"
    const root = fixture({
      "components/og/images.tsx": style,
      "app/icon.tsx": style,
      "app/apple-icon.tsx": style,
      "app/[locale]/opengraph-image.tsx": style,
      "app/[locale]/game/[code]/opengraph-image.tsx": style,
    })
    expect(findStyleViolations(root)).toEqual([])
  })

  it("still flags style= next to them, and the framework word in them", () => {
    const style = "export const I = () => <div style={{}} />"
    const root = fixture({
      "components/home/Home.tsx": style,
      "components/ogre/Ogre.tsx": style,
      "app/[locale]/icons.tsx": style,
      "app/[locale]/page.tsx": style,
      "components/og/images.tsx": "// tailwind",
    })
    expect(findStyleViolations(root).sort()).toEqual([
      "app/[locale]/icons.tsx:1: inline style attribute",
      "app/[locale]/page.tsx:1: inline style attribute",
      "components/home/Home.tsx:1: inline style attribute",
      "components/og/images.tsx:1: Tailwind reference",
      "components/ogre/Ogre.tsx:1: inline style attribute",
    ])
  })

  it("finds no violation in the real apps/web", () => {
    expect(findStyleViolations(resolve(import.meta.dirname, ".."))).toEqual([])
  })
})
