import { createServer } from "./app.js"

const port = Number(process.env.PORT ?? 3001)
const webOrigin = process.env.WEB_ORIGIN ?? "http://localhost:3000"

const server = await createServer({ port, webOrigin })
console.log(`Boom server listening on ${server.url}`)
