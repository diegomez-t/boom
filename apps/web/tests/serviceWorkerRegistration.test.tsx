// @vitest-environment happy-dom
import { act } from "react"
import { afterEach, describe, expect, it, vi } from "vitest"
import { ServiceWorker } from "../components/pwa/ServiceWorker"
import { offlinePages } from "../lib/pwa"
import { mount } from "./dom"

describe("offline pages", () => {
  it("are a language's home and its solo game", () => {
    expect(offlinePages("fr")).toEqual(["/fr", "/fr/solo"])
    expect(offlinePages("it")).toEqual(["/it", "/it/solo"])
  })
})

describe("ServiceWorker", () => {
  afterEach(() => {
    vi.unstubAllEnvs()
    vi.unstubAllGlobals()
  })

  it("asks the active worker to keep this language's home and solo pages", async () => {
    vi.stubEnv("NODE_ENV", "production")
    const postMessage = vi.fn()
    const registration = { active: { postMessage } }
    vi.stubGlobal("navigator", {
      ...navigator,
      serviceWorker: {
        register: vi.fn(async () => registration),
        ready: Promise.resolve(registration),
      },
    })
    await mount(<ServiceWorker />)
    await act(async () => {})
    expect(postMessage).toHaveBeenCalledWith({
      type: "cache-pages",
      paths: ["/fr", "/fr/solo"],
    })
    expect(postMessage).toHaveBeenCalledWith(
      expect.objectContaining({ type: "cache-urls" }),
    )
  })
})
