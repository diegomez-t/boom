/**
 * Structured data (schema.org) for search engines and AI assistants. `<` is
 * escaped so no value can close the script tag; ld+json is a data block, so
 * React does not warn about it on client renders.
 */
export function JsonLd({ data }: { data: object }) {
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{
        __html: JSON.stringify(data).replace(/</g, "\\u003c"),
      }}
    />
  )
}
