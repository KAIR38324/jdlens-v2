import { defineConfig, devices } from "@playwright/test";

/**
 * M1 E2E / visual / a11y runs against the E2E production build (`next start`)
 * plus the fixture-driven mock server. Both are started by Playwright;
 * tests never hit a real backend or any external service.
 *
 * NEXT_PUBLIC_* 只在构建期内联，所以 E2E 必须用专用构建（注入 mock-server
 * 地址并允许 X-Mock-Scenario）：
 * Run: pnpm --filter @jdlens/web run build:e2e && pnpm --filter @jdlens/web run test:e2e
 * 发布/交付构建使用 `pnpm run build`（不含 mock 开关，默认同源反代）。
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
      reuseExistingServer: !process.env.CI,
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
      reuseExistingServer: !process.env.CI,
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
