import type { MetadataRoute } from "next"
import { SITE_URL } from "@/lib/site"

/**
 * Search engines, AI assistants and link-preview bots are all welcome: the
 * more of them read the site, the more people find the game. Game pages stay
 * crawlable so their link previews work; they carry `noindex` instead.
 */
const AI_CRAWLERS = [
  "GPTBot",
  "OAI-SearchBot",
  "ChatGPT-User",
  "ClaudeBot",
  "Claude-SearchBot",
  "Claude-User",
  "anthropic-ai",
  "PerplexityBot",
  "Perplexity-User",
  "Google-Extended",
  "Applebot-Extended",
  "Meta-ExternalAgent",
  "Amazonbot",
  "DuckAssistBot",
  "MistralAI-User",
  "cohere-ai",
  "CCBot",
  "Applebot",
  "Bingbot",
  "GoogleOther",
  "Google-CloudVertexBot",
  "Gemini-Deep-Research",
  "YouBot",
  "PhindBot",
  "Bytespider",
  "Diffbot",
  "ImagesiftBot",
  "Timpibot",
  "FacebookBot",
  "LinkedInBot",
  "Twitterbot",
  "Slackbot",
  "Discordbot",
  "WhatsApp",
  "TelegramBot",
]

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      { userAgent: "*", allow: "/" },
      { userAgent: AI_CRAWLERS, allow: "/" },
    ],
    sitemap: `${SITE_URL}/sitemap.xml`,
  }
}
