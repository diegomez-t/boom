import type { ComponentPropsWithoutRef, ReactNode } from "react"
import styles from "./InkButton.module.css"

type Props = ComponentPropsWithoutRef<"button"> & {
  variant?: "primary" | "secondary" | "ghost" | "danger"
  icon?: ReactNode
}

export function InkButton({
  variant = "secondary",
  icon,
  type = "button",
  className,
  children,
  ...rest
}: Props) {
  return (
    <button
      type={type}
      data-variant={variant}
      className={[styles.button, className].filter(Boolean).join(" ")}
      {...rest}
    >
      {icon}
      {children}
    </button>
  )
}
