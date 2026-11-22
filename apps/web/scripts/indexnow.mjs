// Announces every page of the sitemap to IndexNow (Bing, which also feeds
// ChatGPT Search, Copilot and DuckDuckGo; Yandex; Seznam; Naver…).
// Usage: INDEXNOW_KEY=… pnpm indexnow [https://boom.gomezdiego.dev]
const site = (
  process.argv[2] ??
  process.env.SITE_URL ??
  "https://boom.gomezdiego.dev"
).replace(/\/+$/, "")
const key = process.env.INDEXNOW_KEY?.trim()
if (!key) {
  console.error("INDEXNOW_KEY is missing")
  process.exit(1)
}

const served = await fetch(`${site}/indexnow.txt`).then((r) =>
  r.ok ? r.text() : "",
)
if (served.trim() !== key) {
  console.error(`${site}/indexnow.txt does not serve this key: deploy it first`)
  process.exit(1)
}

const sitemap = await fetch(`${site}/sitemap.xml`).then((r) => r.text())
const urlList = [
  ...new Set([...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1])),
]

const response = await fetch("https://api.indexnow.org/indexnow", {
  method: "POST",
  headers: { "Content-Type": "application/json; charset=utf-8" },
  body: JSON.stringify({
    host: new URL(site).host,
    key,
    keyLocation: `${site}/indexnow.txt`,
    urlList,
  }),
})
console.log(
  `IndexNow: ${response.status} ${response.statusText} for ${urlList.length} URLs`,
)
process.exit(response.ok ? 0 : 1)
