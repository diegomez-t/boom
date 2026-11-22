// Helpers for interaction tests run under happy-dom (see the per-file
// `// @vitest-environment happy-dom` comment).
import { NextIntlClientProvider } from "next-intl"
import { act, type ReactNode } from "react"
import { createRoot, type Root } from "react-dom/client"
import { afterEach } from "vitest"
import fr from "../messages/fr.json"

declare global {
  var IS_REACT_ACT_ENVIRONMENT: boolean
}
globalThis.IS_REACT_ACT_ENVIRONMENT = true

const mounted: { root: Root; element: HTMLElement }[] = []

/** Renders `node` in French into a fresh container and returns it. */
export async function mount(node: ReactNode): Promise<HTMLElement> {
  const element = document.createElement("div")
  document.body.append(element)
  const current = createRoot(element)
  mounted.push({ root: current, element })
  await act(async () =>
    current.render(
      <NextIntlClientProvider locale="fr" messages={fr} timeZone="UTC">
        {node}
      </NextIntlClientProvider>,
    ),
  )
  return element
}

/** Unmounts what `mount` rendered into `element`. */
export function unmount(element: HTMLElement) {
  const index = mounted.findIndex((m) => m.element === element)
  const [entry] = mounted.splice(index, 1)
  act(() => entry?.root.unmount())
  element.remove()
}

/** The button whose accessible label or text is exactly `name`. */
export function button(name: string, within: ParentNode = document) {
  return [...within.querySelectorAll("button")].find(
    (b) =>
      b.getAttribute("aria-label") === name || b.textContent?.trim() === name,
  ) as HTMLButtonElement | undefined
}

export const click = (element: Element | undefined) =>
  act(async () => {
    if (!element) throw new Error("nothing to click")
    element.dispatchEvent(new MouseEvent("click", { bubbles: true }))
  })

/** Sets an input's value the way React notices (native setter + event). */
export const input = (element: HTMLInputElement, value: string) =>
  act(async () => {
    const setter = Object.getOwnPropertyDescriptor(
      HTMLInputElement.prototype,
      "value",
    )?.set
    setter?.call(element, value)
    element.dispatchEvent(new Event("input", { bubbles: true }))
  })

afterEach(() => {
  for (const { root, element } of mounted.splice(0)) {
    act(() => root.unmount())
    element.remove()
  }
})
