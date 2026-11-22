import type { ComponentPropsWithoutRef } from "react"
import styles from "./InkPanel.module.css"

type Props = ComponentPropsWithoutRef<"div"> & {
  level?: "flat" | "raised"
}

export function InkPanel({
  level = "flat",
  className,
  children,
  ...rest
}: Props) {
  return (
    <div
      data-level={level}
      className={[styles.panel, className].filter(Boolean).join(" ")}
      {...rest}
    >
      {children}
    </div>
  )
}
