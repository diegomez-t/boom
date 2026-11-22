// @vitest-environment happy-dom
import { act, StrictMode } from "react"
import { describe, expect, it, vi } from "vitest"
import { InkDialog } from "../components/ink/InkDialog"
import { mount } from "./dom"

describe("InkDialog", () => {
  // React's development StrictMode unmounts and remounts every effect once:
  // the close that cleanup does must not reach onClose (a picker would shut
  // as soon as it opens under `next dev`). happy-dom does not replay the
  // browser's order (the dialog is not open yet at that cleanup), so these
  // guard the behaviour around the fix; the browser check covers the bug.
  it("stays open through StrictMode's remount, without calling onClose", async () => {
    const onClose = vi.fn()
    const root = await mount(
      <StrictMode>
        <InkDialog open onClose={onClose} title="Sur quel joueur ?">
          <p>choix</p>
        </InkDialog>
      </StrictMode>,
    )
    await act(() => new Promise((resolve) => setTimeout(resolve, 20)))
    expect(root.querySelector("dialog")?.open).toBe(true)
    expect(onClose).not.toHaveBeenCalled()
  })

  it("still reports a real close once", async () => {
    const onClose = vi.fn()
    const root = await mount(
      <StrictMode>
        <InkDialog open onClose={onClose} title="Sur quel joueur ?">
          <p>choix</p>
        </InkDialog>
      </StrictMode>,
    )
    await act(() => new Promise((resolve) => setTimeout(resolve, 20)))
    await act(async () => root.querySelector("dialog")?.close())
    await act(() => new Promise((resolve) => setTimeout(resolve, 20)))
    expect(onClose).toHaveBeenCalledTimes(1)
  })
})
