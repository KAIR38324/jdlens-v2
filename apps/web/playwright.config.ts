import { defineConfig, devices } from "@playwright/test";

/**
 * M1 E2E / visual / a11y runs against the production build (`next start`)
 * plus the fixture-driven mock server. Both are started by Playwright;
 * tests never hit a real backend or any external service.
 *
 * Run: pnpm --filter @jdlens/web run build && pnpm --filter @jdlens/web run test:e2e
 */
export default defineConfig({
  testDir: "./e2e",
  timeout: 60_000,
  fullyParallel: false,
  workers: 1,
  retries: 0,
  reporter: [["list"]],
  use: {
    baseURL: "http://127.0.0.1:3100",
    locale: "zh-CN",
    trace: "retain-on-failure",
  },
  webServer: [
    {
      command: "pnpm exec next start -p 3100",
      url: "http://127.0.0.1:3100",
      reuseExistingServer: false,
      timeout: 120_000,
      env: {
        NEXT_PUBLIC_JDLENS_API_BASE: "http://127.0.0.1:4010",
        // Shell HTTP_PROXY would hijack loopback readiness checks (502s).
        NO_PROXY: "127.0.0.1,localhost",
      },
    },
    {
      command: "pnpm --filter @jdlens/mock-server exec tsx src/cli.ts --port 4010",
      url: "http://127.0.0.1:4010/health/live",
      reuseExistingServer: false,
      timeout: 120_000,
    },
  ],
  projects: [
    {
      name: "chromium",
      use: { ...devices["Desktop Chrome"] },
    },
  ],
});
