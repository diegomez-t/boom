import { afterEach, describe, expect, it, vi } from "vitest"

async function load() {
  vi.resetModules()
  return import("../lib/site")
}

afterEach(() => vi.unstubAllEnvs())

describe("site constants", () => {
  it("defaults the address, without a trailing slash", async () => {
    vi.stubEnv("NEXT_PUBLIC_SITE_URL", "")
    const { SITE_URL } = await load()
    expect(SITE_URL).toBe("https://boom.gomezdiego.dev")
  })

  it("takes the address from NEXT_PUBLIC_SITE_URL, slashes trimmed", async () => {
    vi.stubEnv("NEXT_PUBLIC_SITE_URL", " https://example.org// ")
    const { SITE_URL } = await load()
    expect(SITE_URL).toBe("https://example.org")
  })

  it("prefixes the mail subject with the site name", async () => {
    vi.stubEnv("NEXT_PUBLIC_CONTACT_EMAIL", "hello@example.org")
    const { mailto } = await load()
    expect(mailto("Un bug")).toBe(
      `mailto:hello@example.org?subject=${encodeURIComponent("Boom — Un bug")}`,
    )
  })

  it("knows the minimum age", async () => {
    const { MINIMUM_AGE } = await load()
    expect(MINIMUM_AGE).toBe(15)
  })
})
