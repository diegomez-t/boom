import { readFileSync } from "node:fs"
import { join } from "node:path"
import { runInNewContext } from "node:vm"
import { describe, expect, it, vi } from "vitest"

/**
 * public/sw.js run in a sandbox: a fake `self`, Cache Storage and network,
 * enough to drive its message and fetch handlers.
 */
const SOURCE = readFileSync(join(__dirname, "../public/sw.js"), "utf8")
const ORIGIN = "https://boom.test"
const VERSION = SOURCE.match(/const VERSION = "(v\d+)"/)?.[1]
const cacheName = (kind: string) => `boom-${kind}-${VERSION}`

type FakeResponse = {
  ok: boolean
  type: string
  status: number
  body: string
  clone: () => FakeResponse
  text: () => Promise<string>
}

const response = (body: string, ok = true): FakeResponse => {
  const self: FakeResponse = {
    ok,
    type: "basic",
    status: ok ? 200 : 500,
    body,
    clone: () => self,
    text: async () => body,
  }
  return self
}

type Input = string | { url: string }
const href = (input: Input) =>
  new URL(typeof input === "string" ? input : input.url, ORIGIN).href

function loadWorker({
  network = {},
  cookieLocale,
}: {
  network?: Record<string, FakeResponse>
  cookieLocale?: string
} = {}) {
  const listeners = new Map<string, (event: unknown) => void>()
  const stores = new Map<string, Map<string, FakeResponse>>()
  const open = async (name: string) => {
    const store = stores.get(name) ?? new Map<string, FakeResponse>()
    stores.set(name, store)
    return {
      put: async (input: Input, value: FakeResponse) => {
        store.delete(href(input))
        store.set(href(input), value)
      },
      match: async (input: Input) => store.get(href(input)),
      keys: async () => [...store.keys()].map((url) => ({ url })),
      delete: async (input: Input) => store.delete(href(input)),
      addAll: async (inputs: Input[]) => {
        for (const input of inputs) store.set(href(input), response(""))
      },
    }
  }
  const caches = {
    open,
    match: async (input: Input) => {
      for (const store of stores.values()) {
        const hit = store.get(href(input))
        if (hit) return hit
      }
      return undefined
    },
    keys: async () => [...stores.keys()],
    delete: async (name: string) => stores.delete(name),
  }
  const fetch = vi.fn(async (input: Input) => {
    const hit = network[new URL(href(input)).pathname]
    if (!hit) throw new TypeError("offline")
    return hit
  })
  const self = {
    location: { origin: ORIGIN },
    addEventListener: (type: string, listener: (event: unknown) => void) =>
      listeners.set(type, listener),
    skipWaiting: async () => {},
    clients: { claim: async () => {} },
    cookieStore: cookieLocale
      ? { get: async () => ({ value: cookieLocale }) }
      : undefined,
  }
  runInNewContext(SOURCE, { self, caches, fetch, Response, URL, Promise })

  /** Sends a message and waits for what the worker does with it. */
  const message = async (data: unknown) => {
    const pending: Promise<unknown>[] = []
    listeners.get("message")?.({
      data,
      waitUntil: (promise: Promise<unknown>) => pending.push(promise),
    })
    await Promise.all(pending)
  }

  /** A navigation to `path`, answered by the worker. */
  const navigate = async (path: string) => {
    let answer: Promise<Response | FakeResponse> | undefined
    const pending: Promise<unknown>[] = []
    listeners.get("fetch")?.({
      request: { method: "GET", url: `${ORIGIN}${path}`, mode: "navigate" },
      respondWith: (promise: Promise<Response | FakeResponse>) => {
        answer = promise
      },
      waitUntil: (promise: Promise<unknown>) => pending.push(promise),
    })
    const result = await answer
    await Promise.all(pending)
    return result
  }

  /** The paths kept in one of the worker's caches. */
  const cached = (kind: string) =>
    [...(stores.get(cacheName(kind))?.keys() ?? [])].map(
      (url) => new URL(url).pathname,
    )

  return { fetch, message, navigate, cached, open }
}

const page = (...files: string[]) =>
  response(
    `<html><head>${files
      .map((file) => `<script src="${file}" async=""></script>`)
      .join(
        "",
      )}</head><body><script>self.__next_f.push([1,"\\"/_next/static/chunks/flight.js\\""])</script><img src="https://cdn.example/_next/static/elsewhere.js"></body></html>`,
  )

describe("service worker: pages kept for offline play", () => {
  it("fetches only a language's home and solo page, on this site", async () => {
    const worker = loadWorker({
      network: { "/fr": page(), "/fr/solo": page(), "/it": page() },
    })
    await worker.message({
      type: "cache-pages",
      paths: [
        "/fr",
        "/fr/solo",
        `${ORIGIN}/it`,
        "/de",
        "/",
        "/fr/lobby",
        "/fr/solo/extra",
        "/fr/game/ABC234",
        "https://evil.example/fr",
        "//evil.example/en",
        42,
        null,
      ],
    })
    const fetched = worker.fetch.mock.calls.map(([input]) => input)
    expect(
      fetched.filter((path) => !String(path).startsWith("/_next/")),
    ).toEqual(["/fr", "/fr/solo", "/it"])
    expect(worker.cached("pages").sort()).toEqual(["/fr", "/fr/solo", "/it"])
  })

  it("ignores messages without a list of paths", async () => {
    const worker = loadWorker({ network: { "/fr": page() } })
    await worker.message({ type: "cache-pages", paths: "/fr" })
    await worker.message({ type: "cache-pages" })
    await worker.message(null)
    expect(worker.fetch).not.toHaveBeenCalled()
  })

  it("keeps the build files a kept page needs, from this site only", async () => {
    const worker = loadWorker({
      network: {
        "/fr/solo": page(
          "/_next/static/chunks/solo.js",
          "/_next/static/media/font.woff2",
        ),
        "/_next/static/chunks/solo.js": response("js"),
        "/_next/static/media/font.woff2": response("font"),
        "/_next/static/chunks/flight.js": response("js"),
      },
    })
    await worker.message({ type: "cache-pages", paths: ["/fr/solo"] })
    expect(worker.cached("static").sort()).toEqual([
      "/_next/static/chunks/flight.js",
      "/_next/static/chunks/solo.js",
      "/_next/static/media/font.woff2",
    ])
  })

  it("keeps nothing from a failed answer", async () => {
    const worker = loadWorker({ network: { "/fr": response("", false) } })
    await worker.message({ type: "cache-pages", paths: ["/fr"] })
    expect(worker.cached("pages")).toEqual([])
  })
})

describe("service worker: the site's root, offline", () => {
  it("sends to the home of the language cookie when it is kept", async () => {
    const worker = loadWorker({ cookieLocale: "en" })
    const pages = await worker.open(cacheName("pages"))
    await pages.put("/en", page())
    await pages.put("/fr", page())
    const answer = (await worker.navigate("/")) as Response
    expect(answer.status).toBe(302)
    expect(answer.headers.get("Location")).toBe(`${ORIGIN}/en`)
  })

  it("otherwise sends to the language home kept most recently", async () => {
    const worker = loadWorker({
      cookieLocale: "de",
      network: { "/es": page(), "/it": page(), "/it/solo": page() },
    })
    await worker.message({ type: "cache-pages", paths: ["/es"] })
    await worker.message({ type: "cache-pages", paths: ["/it", "/it/solo"] })
    worker.fetch.mockClear()
    const answer = (await worker.navigate("/")) as Response
    expect(answer.status).toBe(302)
    expect(answer.headers.get("Location")).toBe(`${ORIGIN}/it`)
  })

  it("shows the offline page when no language home is kept", async () => {
    const worker = loadWorker()
    const pages = await worker.open(cacheName("pages"))
    await pages.put("/fr/solo", page())
    const shell = await worker.open(cacheName("shell"))
    await shell.put("/offline.html", response("offline page"))
    const answer = (await worker.navigate("/")) as FakeResponse
    expect(answer.body).toBe("offline page")
  })
})
