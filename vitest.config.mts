import { defineConfig } from "vitest/config"

export default defineConfig({
  resolve: {
    tsconfigPaths: true,
  },
  test: {
    environment: "jsdom",
    setupFiles: ["./vitest.setup.ts"],
    include: ["src/**/*.test.{ts,tsx}"],
    coverage: {
      provider: "v8",
      reporter: ["text", "html"],
      reportsDirectory: "./coverage",
      include: [
        "src/lib/**/*.ts",
        "src/store/**/*.ts",
        "src/components/shared/status-badge.tsx",
        "src/components/shared/empty-state.tsx",
      ],
      exclude: ["src/**/*.test.{ts,tsx}", "src/types/**"],
    },
  },
})
