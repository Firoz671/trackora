import { defineConfig } from "vitest/config"

export default defineConfig({
  resolve: {
    tsconfigPaths: true,
  },
  test: {
    environment: "jsdom",
    setupFiles: ["./vitest.setup.ts"],
    include: ["src/**/*.test.{ts,tsx}"],
    testTimeout: 15_000,
    coverage: {
      provider: "v8",
      reporter: ["text", "html"],
      reportsDirectory: "./coverage",
      include: [
        "src/lib/**/*.ts",
        "src/store/**/*.ts",
        "src/features/applications/**/*.tsx",
        "src/features/pipeline/**/*.tsx",
        "src/features/interviews/**/*.tsx",
        "src/features/analytics/**/*.tsx",
        "src/features/settings/**/*.tsx",
        "src/components/layout/add-application-dialog.tsx",
        "src/components/shared/status-badge.tsx",
        "src/components/shared/empty-state.tsx",
      ],
      exclude: ["src/**/*.test.{ts,tsx}", "src/types/**"],
    },
  },
})
