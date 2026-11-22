import { readdirSync, readFileSync, statSync } from "node:fs"
import { extname, join, relative, resolve } from "node:path"
import { fileURLToPath } from "node:url"

const SKIPPED = new Set(["node_modules", ".next", ".turbo", "tests", "scripts"])
const CODE_EXTENSIONS = new Set([".tsx", ".ts", ".jsx"])
const RULES = [
  {
    pattern: /(?<![\w-])style\s*=/,
    message: "inline style attribute",
    codeOnly: true,
  },
  { pattern: /tailwind/i, message: "Tailwind reference", codeOnly: false },
]

function* walk(path) {
  if (statSync(path).isFile()) return yield path
  for (const entry of readdirSync(path)) {
    if (SKIPPED.has(entry)) continue
    yield* walk(join(path, entry))
  }
}

export function findStyleViolations(rootDir) {
  const violations = []
  for (const file of walk(rootDir)) {
    const isCode = CODE_EXTENSIONS.has(extname(file))
    const lines = readFileSync(file, "utf8").split("\n")
    lines.forEach((line, index) => {
      for (const rule of RULES) {
        if (rule.codeOnly && !isCode) continue
        if (rule.pattern.test(line)) {
          violations.push(
            `${relative(rootDir, file)}:${index + 1}: ${rule.message}`,
          )
        }
      }
    })
  }
  return violations
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const root = resolve(fileURLToPath(import.meta.url), "../..")
  const violations = findStyleViolations(root)
  for (const violation of violations) console.error(violation)
  process.exit(violations.length > 0 ? 1 : 0)
}
