import type { MetadataRoute } from "next"
import { SITE_NAME } from "@/lib/site"

const PAPER = "#fbfaf6"

/** Lets players add the game to their home screen like an app. */
export default function manifest(): MetadataRoute.Manifest {
  const icons = [{ src: "/icon", sizes: "512x512", type: "image/png" }]
  return {
    id: "/",
    name: SITE_NAME,
    short_name: SITE_NAME,
    description:
      "Jeu de cartes d'élimination en ligne, gratuit et sans compte : évite les Méga-Pétards, seul contre des bots ou entre amis.",
    start_url: "/",
    scope: "/",
    display: "standalone",
    orientation: "any",
    background_color: PAPER,
    theme_color: PAPER,
    lang: "fr",
    dir: "ltr",
    prefer_related_applications: false,
    categories: ["games", "entertainment"],
    shortcuts: [
      {
        name: "Jouer seul",
        short_name: "Solo",
        description: "Une partie contre des bots",
        url: "/fr/solo",
        icons,
      },
      {
        name: "Parties publiques",
        short_name: "En ligne",
        description: "Rejoindre des joueurs en ligne",
        url: "/fr/lobby",
        icons,
      },
      {
        name: "Règles du jeu",
        short_name: "Règles",
        url: "/fr/rules",
        icons,
      },
    ],
    icons: [
      ...icons,
      { src: "/apple-icon", sizes: "180x180", type: "image/png" },
    ],
  }
}
