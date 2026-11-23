import { renderToStaticMarkup } from "react-dom/server"
import { describe, expect, it } from "vitest"
import { Avatar } from "../components/avatar/Avatar"

describe("Avatar image", () => {
  it("draws the face as an img with an empty alt when decorative", () => {
    const html = renderToStaticMarkup(
      <Avatar id="face-03" name="Visage 3" size="md" decorative />,
    )
    expect(html).toContain("<img")
    expect(html).toContain('src="/avatars/face-03.svg"')
    expect(html).toContain('alt=""')
  })

  it("names the face when it is not decorative", () => {
    const html = renderToStaticMarkup(
      <Avatar id="face-03" name="Visage 3" size="md" />,
    )
    expect(html).toContain('alt="Visage 3"')
  })

  it("keeps the initial and the badge for the bot", () => {
    const html = renderToStaticMarkup(
      <Avatar id="bot" name="Zed" size="md" isBot />,
    )
    expect(html).not.toContain("<img")
    expect(html).toContain(">Z<")
  })
})
