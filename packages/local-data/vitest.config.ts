import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    // Dexie captures indexedDB at module evaluation, so the fake must be
    // installed before any test file imports the gateway modules.
    setupFiles: ["./src/__tests__/setup.ts"],
  },
});
