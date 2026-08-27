import { defineConfig } from "vitest/config";

export default defineConfig({
  esbuild: {
    // Next.js keeps tsconfig at jsx: preserve; tests need the automatic runtime.
    jsx: "automatic",
  },
});
