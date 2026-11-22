/**
 * An address outside the four languages (a dotted file name no route serves,
 * say): a bare page, since the language layout and its messages don't apply.
 */
export default function RootNotFound() {
  return (
    <html lang="fr">
      <head>
        <meta charSet="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <title>404 — Boom</title>
      </head>
      <body>
        <h1>404</h1>
        <p>Cette page n'existe pas. This page does not exist.</p>
        <p>
          <a href="/">Boom</a>
        </p>
      </body>
    </html>
  )
}
