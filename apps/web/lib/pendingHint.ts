import type { GameView } from "@boom/engine"
import type { Translate } from "./logText"

/**
 * What the action bar says while an action is pending. The player who must
 * choose has a dialog; the others only learn who is choosing, never what.
 */
export function pendingHint(view: GameView, t: Translate): string {
  const { pending, viewerId: me } = view
  if (!pending) return ""
  const name = (id: string) =>
    view.players.find((p) => p.id === id)?.name ?? t("game.log.someone")
  switch (pending.type) {
    case "counter-window":
      return t("game.hint.pending")
    case "tribute":
      if (pending.from === me) return ""
      return pending.to === me
        ? t("game.tribute.waitingMe", { from: name(pending.from) })
        : t("game.tribute.waiting", {
            from: name(pending.from),
            to: name(pending.to),
          })
    case "defuse":
      return pending.playerId === me
        ? ""
        : t("game.defuse.waiting", { name: name(pending.playerId) })
    case "reorder":
      return pending.playerId === me
        ? ""
        : t("game.reorder.waiting", { name: name(pending.playerId) })
  }
}
