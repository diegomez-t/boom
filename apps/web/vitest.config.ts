import { fileURLToPath } from "node:url"
import { defineConfig } from "vitest/config"

const path = (relative: string) =>
  fileURLToPath(new URL(relative, import.meta.url))

// tsconfig keeps jsx "preserve" for Next: tests compile JSX themselves.
export default defineConfig({
  oxc: { jsx: { runtime: "automatic" } },
  resolve: {
    alias: {
      "@getpapillon/papicons": path("./tests/papicons.ts"),
      "@": path("."),
    },
  },
})
