import { describe, expect, it, vi } from "vitest"

vi.mock("@/components/og/images", () => ({
  OgCode: () => null,
  OgLine: () => null,
  OgTitle: () => null,
  shareImage: async () =>
    new Response("png", { headers: { "Content-Type": "image/png" } }),
}))
vi.mock("next-intl/server", () => ({
  getTranslations: async () => (key: string) => key,
}))

const { default: Image } = await import(
  "../app/[locale]/game/[code]/opengraph-image"
)

describe("game link preview", () => {
  it("lets browsers and bots keep it a day instead of drawing it again", async () => {
    const response = await Image({
      params: Promise.resolve({ locale: "fr", code: "abc234" }),
    })
    expect(response.headers.get("Cache-Control")).toBe(
      "public, max-age=86400, immutable",
    )
    expect(response.headers.get("Content-Type")).toBe("image/png")
  })
})
