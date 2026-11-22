import { Sparkles } from "@getpapillon/papicons"
import { AVATARS } from "@/lib/avatars"
import styles from "./Avatar.module.css"

type Props = {
  id: string
  name: string
  size: "sm" | "md" | "lg"
  isBot?: boolean
  /** Rings the avatar while it is this player's turn. */
  active?: boolean
  /** Text shown instead of the name's initial (e.g. a face number). */
  glyph?: string
  /** Hidden from assistive tech: a visible name already says it. */
  decorative?: boolean
}

/** The player's initial in ink inside a circle, or the drawn face when one exists. */
export function Avatar({
  id,
  name,
  size,
  isBot = false,
  active = false,
  glyph,
  decorative = false,
}: Props) {
  const file = AVATARS.find((avatar) => avatar.id === id)?.file
  return (
    <span
      className={styles.avatar}
      data-size={size}
      data-active={active || undefined}
    >
      {file ? (
        <img
          className={styles.image}
          src={`/avatars/${file}`}
          alt={decorative ? "" : name}
        />
      ) : (
        <span
          className={styles.initial}
          {...(decorative
            ? { "aria-hidden": true }
            : { role: "img", "aria-label": name })}
        >
          {glyph ?? name.trim().charAt(0).toUpperCase()}
        </span>
      )}
      {isBot && (
        <span className={styles.badge} aria-hidden="true">
          <Sparkles size={12} color="currentColor" />
        </span>
      )}
    </span>
  )
}
