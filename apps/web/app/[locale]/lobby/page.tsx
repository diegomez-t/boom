import { setRequestLocale } from "next-intl/server"
import { PublicGames } from "@/components/lobby/PublicGames"

type Props = { params: Promise<{ locale: string }> }

export default async function LobbyPage({ params }: Props) {
  const { locale } = await params
  setRequestLocale(locale)
  return <PublicGames />
}
