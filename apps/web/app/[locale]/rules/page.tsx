import { setRequestLocale } from "next-intl/server"
import { ProsePage } from "@/components/site/Prose"
import { RuleCards } from "@/components/site/RuleCards"

type Props = { params: Promise<{ locale: string }> }

export default async function RulesPage({ params }: Props) {
  const { locale } = await params
  setRequestLocale(locale)
  return (
    <ProsePage
      namespace="rules"
      updated={false}
      slots={{ cards: <RuleCards /> }}
    />
  )
}
