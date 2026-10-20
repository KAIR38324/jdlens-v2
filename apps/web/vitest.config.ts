import { defineConfig } from "vitest/config";
import { configDefaults } from "vitest/config";

export default defineConfig({
  esbuild: {
    // Next.js keeps tsconfig at jsx: preserve; tests need the automatic runtime.
    jsx: "automatic",
  },
  test: {
    // Bound jsdom/Fastify worker pressure without changing assertions or timeouts.
    maxWorkers: 2,
    minWorkers: 1,
    // Playwright specs live in e2e/ and run via `pnpm run test:e2e` only.
    exclude: [...configDefaults.exclude, "e2e/**"],
    setupFiles: ["./app/__tests__/setup.ts"],
  },
});
