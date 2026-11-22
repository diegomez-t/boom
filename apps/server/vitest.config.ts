import { coverageConfigDefaults, defineConfig } from "vitest/config"

export default defineConfig({
  test: {
    coverage: {
      provider: "istanbul",
      reporter: ["text", "json-summary"],
      reportsDirectory: "tests/coverage",
      include: ["src/**"],
      exclude: [
        "src/index.ts",
        "src/__tests__/**",
        ...coverageConfigDefaults.exclude,
      ],
      thresholds: { lines: 90, branches: 90, functions: 90, statements: 90 },
    },
  },
})
