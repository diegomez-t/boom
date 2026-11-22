/**
 * IndexNow key (https://www.indexnow.org): proves to Bing, Yandex and the
 * other IndexNow engines that `pnpm indexnow` may announce this site's pages.
 * The key is public by design; it is set at build time (`INDEXNOW_KEY`).
 */
const KEY = process.env.INDEXNOW_KEY?.trim() ?? ""

export const dynamic = "force-static"

export function GET() {
  if (!KEY) return new Response("Not found", { status: 404 })
  return new Response(KEY, {
    headers: { "Content-Type": "text/plain; charset=utf-8" },
  })
}
