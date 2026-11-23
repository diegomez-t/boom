import { renderToStaticMarkup } from "react-dom/server"
import { describe, expect, it } from "vitest"
import RootNotFound from "../app/not-found"

describe("root not-found page", () => {
  const html = renderToStaticMarkup(<RootNotFound />)

  it("has a title and the mobile viewport in its own head", () => {
    expect(html).toMatch(/<head>.*<title>404 — Boom<\/title>.*<\/head>/)
    expect(html).toContain(
      '<meta name="viewport" content="width=device-width, initial-scale=1"/>',
    )
  })

  it("still links home", () => {
    expect(html).toContain('<a href="/">Boom</a>')
  })
})
