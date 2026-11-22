import { setRequestLocale } from "next-intl/server"
import { FaqPage } from "@/components/site/FaqPage"

type Props = { params: Promise<{ locale: string }> }

export default async function FaqRoute({ params }: Props) {
  const { locale } = await params
  setRequestLocale(locale)
  return <FaqPage />
}
