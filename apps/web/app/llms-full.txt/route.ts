import { llmsFull } from "@/lib/llms"

/**
 * `/llms-full.txt`: the full rules, how to play and the FAQ in every language,
 * built from the site's messages so it never drifts from the pages.
 */
export const dynamic = "force-static"

export function GET() {
  return new Response(llmsFull(), {
    headers: { "Content-Type": "text/plain; charset=utf-8" },
  })
}
