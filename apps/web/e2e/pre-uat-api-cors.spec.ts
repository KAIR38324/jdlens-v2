import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { expect, test } from "@playwright/test";
import { ApiError } from "../../api/src/errors.js";
import { buildApp } from "../../api/src/app.js";
import type { Provider } from "../../api/src/provider.js";
import { defaultRuntimeConfig } from "../../api/src/runtime.js";
import { seedAiProvider } from "./helpers";

const allowedOrigin = "http://127.0.0.1:3100";
const deniedOrigin = "http://localhost:3100";
const request = JSON.parse(
  readFileSync(
    resolve(import.meta.dirname, "../../../packages/contracts/fixtures/v2/api-06/success.request.json"),
    "utf8",
  ),
) as Record<string, unknown>;

const provider: Provider = {
  generateJson: async () => {
    throw new ApiError("PROVIDER_UNAVAILABLE");
  },
};

test.describe("T15 real browser CORS and API-06 failure classification", () => {
  let apiBase: string;
  let app: ReturnType<typeof buildApp>;

  test.beforeAll(async () => {
    app = buildApp({
      provider,
      runtime: { ...defaultRuntimeConfig, corsOrigins: [allowedOrigin], rateLimitMax: 20 },
    });
    apiBase = await app.listen({ port: 0, host: "127.0.0.1" });
  });

  test.afterAll(async () => {
    await app.close();
  });

  test("allowed Web origin reads contract header and renders provider failure; denied origin cannot read SSE", async ({ page }) => {
    await page.addInitScript((baseUrl) => localStorage.setItem("jdlens.apiBaseOverride", baseUrl), apiBase);
    await page.goto("/app");
    await seedAiProvider(page);

    // Actual browser fetch checks the response header's JS visibility and SSE terminal.
    const allowed = await page.evaluate(async ({ baseUrl, body }) => {
      const response = await fetch(`${baseUrl}/api/v2/ai/jds:analyze`, {
        method: "POST",
        headers: {
          "content-type": "application/json",
          authorization: "Bearer synthetic-key",
          accept: "text/event-stream",
        },
        body: JSON.stringify(body),
      });
      return {
        status: response.status,
        contractVersion: response.headers.get("X-Contract-Version"),
        events: await response.text(),
      };
    }, { baseUrl: apiBase, body: request });
    expect(allowed.status).toBe(200);
    expect(allowed.contractVersion).toBe("2.0.0");
    expect(allowed.events).toContain('"code":"PROVIDER_UNAVAILABLE"');
    expect(allowed.events).toContain('"type":"failed"');

    // localhost is a distinct, non-allowlisted origin even though it reaches
    // the same local Web server. The browser must reject access to status,
    // body, and X-Contract-Version after the CORS preflight is denied.
    const deniedPage = await page.context().newPage();
    await deniedPage.goto(`${deniedOrigin}/app`);
    const denied = await deniedPage.evaluate(async ({ baseUrl, body }) => {
      try {
        const response = await fetch(`${baseUrl}/api/v2/ai/jds:analyze`, {
          method: "POST",
          headers: {
            "content-type": "application/json",
            authorization: "Bearer synthetic-key",
            accept: "text/event-stream",
          },
          body: JSON.stringify(body),
        });
        return { readable: true, status: response.status, header: response.headers.get("X-Contract-Version"), body: await response.text() };
      } catch (error) {
        return { readable: false, error: String(error) };
      }
    }, { baseUrl: apiBase, body: request });
    expect(denied.readable).toBe(false);
    expect(denied.error).toMatch(/TypeError/u);
    await deniedPage.close();

    // Exercise the actual JD detail action and verify the user-visible failure
    // remains a provider error rather than a transport or contract mismatch.
    await page.goto("/app/jds/new?tab=paste");
    await page.getByLabel(/岗位正文/).fill("合成岗位：要求 TypeScript 服务开发经验。");
    await page.getByLabel("岗位标题").fill("合成后端工程师");
    await page.getByRole("button", { name: "保存 JD" }).click();
    await page.waitForURL(/\/app\/jds\/(?!new)[^/?]+$/u);
    await page.getByRole("button", { name: "开始分析" }).click();
    await expect(page.getByText(/PROVIDER_UNAVAILABLE/u)).toBeVisible({ timeout: 20_000 });
    await expect(page.getByText(/NETWORK|CONTRACT_VERSION_MISMATCH/u)).toHaveCount(0);
  });
});
