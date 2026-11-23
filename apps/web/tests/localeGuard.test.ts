import { readdirSync, readFileSync } from "node:fs"
import { join } from "node:path"
import { describe, expect, it, vi } from "vitest"

vi.mock("next-intl/server", () => ({
  getTranslations: () => {
    throw new Error("must not be reached")
  },
  setRequestLocale: () => {},
}))

vi.mock("next/font/google", () => ({
  IM_Fell_English: () => ({ variable: "" }),
  IM_Fell_English_SC: () => ({ variable: "" }),
}))
vi.mock("@/i18n/navigation", () => ({
  Link: () => null,
  usePathname: () => "/",
  useRouter: () => ({ push: () => {}, replace: () => {} }),
}))

const PAGES = [
  "../app/[locale]/layout",
  "../app/[locale]/page",
  "../app/[locale]/solo/page",
  "../app/[locale]/lobby/page",
  "../app/[locale]/rules/page",
  "../app/[locale]/faq/page",
  "../app/[locale]/about/page",
  "../app/[locale]/legal/page",
  "../app/[locale]/privacy/page",
  "../app/[locale]/terms/page",
]

describe("first segment that is not a language (/favicon.ico, /foo.txt)", () => {
  it.each(PAGES)("%s answers 404 instead of crashing", async (path) => {
    const { generateMetadata } = await import(/* @vite-ignore */ path)
    const call = generateMetadata({
      params: Promise.resolve({ locale: "favicon.ico" }),
    })
    await expect(call).rejects.toMatchObject({
      digest: expect.stringContaining("404"),
    })
  })

  it("sets no dynamicParams under app/[locale] (game codes stay open)", () => {
    const walk = (dir: string): string[] =>
      readdirSync(dir, { withFileTypes: true }).flatMap((entry) =>
        entry.isDirectory()
          ? walk(join(dir, entry.name))
          : /\.tsx?$/.test(entry.name)
            ? [join(dir, entry.name)]
            : [],
      )
    const root = join(__dirname, "../app/[locale]")
    for (const file of walk(root)) {
      expect(readFileSync(file, "utf8"), file).not.toMatch(/dynamicParams/)
    }
  })
})
