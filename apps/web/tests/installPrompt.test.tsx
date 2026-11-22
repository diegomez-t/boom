// @vitest-environment happy-dom
import { act } from "react"
import { afterAll, afterEach, describe, expect, it, vi } from "vitest"
import { InstallPrompt } from "../components/pwa/InstallPrompt"
import fr from "../messages/fr.json"
import { button, click, mount } from "./dom"

/** The browser's install offer, its dialog answering as given. */
const offer = (prompt: () => Promise<void>, choice: Promise<unknown>) =>
  act(async () => {
    const event = Object.assign(new Event("beforeinstallprompt"), {
      prompt,
      userChoice: choice,
    })
    window.dispatchEvent(event)
  })

describe("InstallPrompt", () => {
  const rejections: unknown[] = []
  const onRejection = (reason: unknown) => rejections.push(reason)
  process.on("unhandledRejection", onRejection)
  afterAll(() => {
    process.off("unhandledRejection", onRejection)
  })

  afterEach(() => {
    rejections.length = 0
    localStorage.clear()
  })

  it("installs through the browser's dialog, then hides", async () => {
    const root = await mount(<InstallPrompt />)
    const prompt = vi.fn(async () => {})
    await offer(prompt, Promise.resolve({ outcome: "accepted" }))
    await click(button(fr.install.button, root))
    expect(prompt).toHaveBeenCalledOnce()
    expect(button(fr.install.button, root)).toBeUndefined()
  })

  it("hides without an unhandled error when the browser refuses", async () => {
    const root = await mount(<InstallPrompt />)
    const refused = Promise.reject(new Error("already shown"))
    refused.catch(() => {})
    await offer(async () => {
      throw new DOMException("not allowed", "NotAllowedError")
    }, refused)
    await click(button(fr.install.button, root))
    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 0))
    })
    expect(rejections).toEqual([])
    expect(button(fr.install.button, root)).toBeUndefined()
  })
})
